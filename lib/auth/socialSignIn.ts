import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "@/lib/supabase";
import { ensureLinkCrypto } from "@/lib/auth/linkCrypto";

export type SocialProvider = "apple" | "google";

class SocialSignInError extends Error {
  constructor(readonly reason: "disabled" | "unavailable" | "invalid" | "cancelled") {
    super(reason);
  }
}

export function socialRedirectUrl() {
  return Platform.OS === "web"
    ? globalThis.window.location.origin + "/auth/callback"
    : "resume-tailoring://auth/callback";
}

async function checkProvider(provider: SocialProvider) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabase || !url || !key) throw new SocialSignInError("unavailable");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key }, signal: controller.signal,
    });
    if (!response.ok) throw new SocialSignInError("unavailable");
    const settings = await response.json() as { external?: Partial<Record<SocialProvider, boolean>> };
    if (!settings.external?.[provider]) throw new SocialSignInError("disabled");
  } finally {
    clearTimeout(timeout);
  }
}

// Native browser completion and Router deep linking can deliver the same code.
// Exchange it once, including when the callback component remounts.
let completion: { code: string; promise: Promise<void> } | null = null;

export function completeSocialSignIn(callbackUrl: string): Promise<void> {
  const url = new URL(callbackUrl);
  const expected = new URL(socialRedirectUrl());
  if (url.protocol !== expected.protocol || url.host !== expected.host || url.pathname !== expected.pathname) {
    return Promise.reject(new SocialSignInError("invalid"));
  }
  if (url.searchParams.get("error") === "access_denied") return Promise.reject(new SocialSignInError("cancelled"));
  const code = url.searchParams.get("code");
  if (!code || url.searchParams.has("error")) return Promise.reject(new SocialSignInError("invalid"));
  if (completion?.code === code) return completion.promise;
  const promise = (async () => {
    if (!supabase) throw new SocialSignInError("unavailable");
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (!data.session) throw new SocialSignInError("invalid");
  })();
  completion = { code, promise };
  return promise;
}

export async function beginSocialSignIn(provider: SocialProvider) {
  await checkProvider(provider);
  if (!supabase) throw new SocialSignInError("unavailable");
  ensureLinkCrypto();
  const redirectTo = socialRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider, options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new SocialSignInError("unavailable");
  if (Platform.OS === "web") {
    globalThis.window.location.assign(data.url);
    return;
  }
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === "success") await completeSocialSignIn(result.url);
  // Cancel/dismiss leaves the welcome screen and existing email flow intact.
}

export function socialSignInMessage(error: unknown, provider?: SocialProvider) {
  const name = provider === "apple" ? "Apple" : provider === "google" ? "Google" : "Social";
  if (error instanceof SocialSignInError && error.reason === "disabled") {
    return name + " sign-in is not available yet. Continue with email to access your account.";
  }
  if (error instanceof SocialSignInError && error.reason === "cancelled") {
    return "Sign-in was cancelled. Choose a sign-in option to try again.";
  }
  return "Couldn’t complete sign-in. Check your connection and try again, or continue with email.";
}
