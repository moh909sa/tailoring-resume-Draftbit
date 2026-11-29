const assert = require("node:assert/strict");
const test = require("node:test");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const load = require("./helpers/ts-module.cjs");

function socialHarness({ platform = "ios", enabled = true, result = { type: "success", url: "resume-tailoring://auth/callback?code=one-time-code" } } = {}) {
  const calls = [];
  const source = ts.transpileModule(readFileSync("lib/auth/socialSignIn.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  const mocks = {
    "react-native": { Platform: { OS: platform } },
    "expo-web-browser": { openAuthSessionAsync: async (...args) => { calls.push(["browser", ...args]); return result; } },
    "@/lib/auth/linkCrypto": { ensureLinkCrypto: () => calls.push(["crypto"]) },
    "@/lib/supabase": { supabase: { auth: {
      signInWithOAuth: async value => { calls.push(["oauth", value]); return { data: { url: "https://provider.example.test/authorize" }, error: null }; },
      exchangeCodeForSession: async code => { calls.push(["exchange", code]); return { data: { session: { user: { id: "owner" } } }, error: null }; },
    } } },
  };
  new Function("require", "module", "exports", "fetch", "globalThis", "process", source)(
    name => mocks[name], module, module.exports,
    async (url, options) => { calls.push(["settings", url, options]); return Response.json({ external: { apple: enabled, google: enabled } }); },
    { window: { location: { origin: "https://app.example.test", assign: value => calls.push(["redirect", value]) } } },
    { env: { EXPO_PUBLIC_SUPABASE_URL: "https://auth.example.test", EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture" } },
  );
  return { ...module.exports, calls };
}

test("entry waits for restored auth and sends signed-out users to the welcome screen", () => {
  let auth = { session: null, loading: true };
  const { default: Index } = load("app/index.tsx", {
    "expo-router": { Redirect: "Redirect" },
    "@/lib/auth/AuthProvider": { useAuth: () => auth },
  });
  assert.equal(Index(), null);
  auth = { session: null, loading: false };
  assert.equal(Index().props.href, "/auth");
  auth = { session: { user: { id: "owner" } }, loading: false };
  assert.equal(Index().props.href, "/(tabs)/home");
});

test("disabled social providers keep users in the existing email flow", async () => {
  for (const provider of ["apple", "google"]) {
    const h = socialHarness({ enabled: false });
    await assert.rejects(h.beginSocialSignIn(provider), error => {
      assert.match(h.socialSignInMessage(error, provider), /not available yet.*Continue with email/);
      return true;
    });
    assert.deepEqual(h.calls.map(call => call[0]), ["settings"]);
  }
});

test("native social sign-in exchanges a callback once across browser and Router delivery", async () => {
  const h = socialHarness();
  await h.beginSocialSignIn("google");
  assert.deepEqual(h.calls.find(call => call[0] === "oauth")[1], {
    provider: "google", options: { redirectTo: "resume-tailoring://auth/callback", skipBrowserRedirect: true },
  });
  assert.deepEqual(h.calls.find(call => call[0] === "browser").slice(1), ["https://provider.example.test/authorize", "resume-tailoring://auth/callback"]);
  await Promise.all([
    h.completeSocialSignIn("resume-tailoring://auth/callback?code=one-time-code"),
    h.completeSocialSignIn("resume-tailoring://auth/callback?code=one-time-code"),
  ]);
  assert.equal(h.calls.filter(call => call[0] === "exchange").length, 1);
});

test("dismissing native sign-in makes no session change", async () => {
  const h = socialHarness({ result: { type: "cancel" } });
  await h.beginSocialSignIn("apple");
  assert.equal(h.calls.some(call => call[0] === "exchange"), false);
});

test("web OAuth returns to its exact origin and rejects foreign or token-fragment callbacks", async () => {
  const h = socialHarness({ platform: "web" });
  await h.beginSocialSignIn("apple");
  assert.equal(h.calls.find(call => call[0] === "oauth")[1].options.redirectTo, "https://app.example.test/auth/callback");
  assert.deepEqual(h.calls.at(-1), ["redirect", "https://provider.example.test/authorize"]);
  for (const url of [
    "https://foreign.example.test/auth/callback?code=foreign",
    "https://app.example.test/auth/callback/extra?code=wrong-path",
    "https://app.example.test/auth/callback#access_token=token&refresh_token=refresh",
    "https://app.example.test/auth/callback?error=access_denied",
  ]) await assert.rejects(h.completeSocialSignIn(url));
  assert.equal(h.calls.some(call => call[0] === "exchange"), false);
  await h.completeSocialSignIn("https://app.example.test/auth/callback?code=valid");
  assert.deepEqual(h.calls.at(-1), ["exchange", "valid"]);
});
