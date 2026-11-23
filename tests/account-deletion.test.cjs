const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const ts = require('typescript');

function harness(stored = new Map()) {
  let cursor = 0, dirty = true, rendered;
  const slots = [], effects = [], calls = [];
  const h = { stored, calls, failFinish: false };
  const hooks = { ...React,
    useState(initial) { const i = cursor++; slots[i] ??= { value: initial }; return [slots[i].value, value => { slots[i].value = typeof value === 'function' ? value(slots[i].value) : value; dirty = true; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
    useCallback(fn) { cursor++; return fn; },
    useEffect(fn, deps) { const i = cursor++; if (!slots[i] || deps.some((v, n) => !Object.is(v, slots[i].deps[n]))) { const old = slots[i]; slots[i] = { deps, cleanup: old?.cleanup }; effects.push(() => { old?.cleanup?.(); slots[i].cleanup = fn(); }); } },
  };
  // Keep callbacks stable, as React does, so the automatic first attempt runs once.
  hooks.useCallback = (fn, deps) => { const i = cursor++; if (!slots[i]) slots[i] = { fn, deps }; return slots[i].fn; };
  const storage = { getItem: async key => stored.get(key) ?? null,
    setItem: async (key, value) => { stored.set(key, value); }, removeItem: async key => { stored.delete(key); } };
  const mocks = {
    '@/lib/documents/lifetime':{clearPrivateAccount:async owner=>{calls.push('erase:'+owner);calls.push('pdfs');}},
    '@/lib/documents/privateCache':{blockPrivateCache:()=>{}},
    react: hooks, 'react-native': { ActivityIndicator: 'Spinner', View: 'View' },
    '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
    'expo-crypto': { randomUUID: () => '12345678-1234-4234-8234-123456789abc' },
    '@/components/layout/AppScreen': { AppScreen: 'AppScreen' }, '@/components/cv/Notice': { Notice: 'Notice' },
    '@/components/ui/button': { Button: 'Button' }, '@/components/ui/text': { Text: 'Text' },
    '@/lib/supabase': { supabase: { auth: { signOut: async () => { calls.push('signout'); return { error: null }; } } } },
    '@/lib/auth/AuthProvider': { useAuth: () => ({ session: { user: { id: 'owner-a' } } }) },
    './api': { submitDeletion: async (record, finish) => { assert.ok(stored.has('account-deletion-v1')); calls.push(finish ? 'finish' : 'begin'); if (finish && h.failFinish) throw Error('network lost'); } },
    './deviceData': { retireAccount: owner => calls.push('retire:' + owner), eraseAccountDeviceData: async owner => calls.push('erase:' + owner) },
    './pdfCache': { erasePrivatePdfCache: async () => calls.push('pdfs') },
  };
  const source = fs.readFileSync(path.join(__dirname, '../lib/account/AccountDeletionProvider.tsx'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', js)(name => mocks[name] ?? require(name), mod, mod.exports);
  function render() { cursor = 0; dirty = false; rendered = mod.exports.AccountDeletionProvider({ children: 'workspace' }); effects.splice(0).forEach(fn => fn()); return rendered; }
  h.pump = async () => { for (let i = 0; i < 12; i++) { await new Promise(setImmediate); if (dirty) render(); } };
  h.start = () => rendered.props.value.start();
  function nodes(v) { return Array.isArray(v) ? v.flatMap(nodes) : v?.props ? [v, ...nodes(v.props.children)] : []; }
  h.button = label => nodes(rendered).find(n => n.type === 'Button' && n.props.children?.props.children === label);
  h.text = () => JSON.stringify(rendered);
  render(); return h;
}

test('confirmed deletion persists its receipt before requests, removes the workspace and cleans only after backend confirmation', async () => {
  const h = harness(); await h.pump();
  h.failFinish = true;
  await h.start(); await h.pump();
  assert.deepEqual(h.calls.slice(0, 3), ['retire:owner-a', 'begin', 'finish']);
  assert.ok(h.button('Resume deletion'));
  assert.ok(!h.text().includes('workspace'));
  assert.ok(!h.calls.includes('erase:owner-a'));
  assert.equal(JSON.parse(h.stored.get('account-deletion-v1')).begun, true);
  h.failFinish = false;
  h.button('Resume deletion').props.onPress(); await h.pump();
  assert.deepEqual(h.calls.slice(-4), ['finish', 'signout', 'erase:owner-a', 'pdfs']);
  assert.equal(h.calls.filter(v => v === 'begin').length, 1);
  assert.ok(!h.stored.has('account-deletion-v1'));
  assert.match(h.text(), /Account deleted/);
});

test('a restarted app can complete a saved deletion without another authenticated begin request', async () => {
  const h = harness(new Map([['account-deletion-v1', JSON.stringify({ owner: 'owner-a', receipt: 'a'.repeat(64), begun: true })]]));
  await h.pump();
  assert.ok(h.button('Resume deletion'));
  h.button('Resume deletion').props.onPress(); await h.pump();
  assert.ok(!h.calls.includes('begin'));
  assert.ok(h.calls.includes('finish'));
  assert.match(h.text(), /Account deleted/);
});
