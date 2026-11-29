import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { isGuideOfflineEnabled, createOfflineHallwayQuestionProvider } from '../src/guide-hallway-offline.js';
import { createHostedHallwayQuestionProvider } from '../src/guide-hallway-hosted.js';
import { HOSTED_GUIDE_CONFIG } from '../src/guide-hosted-config.js';

test('offline preview is denied outside explicit unambiguous loopback development', async t => {
  let network = 0;
  t.mock.method(globalThis, 'fetch', () => { network++; throw new Error('Offline preview must not fetch'); });
  const base = { isDevelopment: true, hostname: '127.0.0.1', search: '?guideOffline=1' };
  for (const patch of [{ isDevelopment: false }, { hostname: 'jl42r.github.io' }, { hostname: 'remote.test' },
    { search: '' }, { search: '?guideOffline=0' }, { search: '?guideOffline=1&guideOffline=1' },
    { search: '?guideOffline=1&guideLive=1' }, { search: '?guideOffline=1&guideBackend=local' }]) {
    assert.equal(isGuideOfflineEnabled({ ...base, ...patch }), false);
    assert.throws(() => createOfflineHallwayQuestionProvider({ ...base, ...patch }));
  }
  for (const hostname of ['127.0.0.1', 'localhost', '[::1]']) assert.equal(isGuideOfflineEnabled({ ...base, hostname }), true);
  const p = createOfflineHallwayQuestionProvider(base);
  assert.equal(p.supportsWebSearch, false);
  const reply = await p.ask('What is the folding machine?'); assert.match(reply.response, /flat sheet/);
  const search = await p.ask('Rutgers Spring 2027 academic calendar');
  assert.notEqual(search.result?.status, 'answered'); assert.match(search.response, /No OpenAI/);
  assert.equal(network, 0);
});

test('actual main imports offline module only under its guarded dev opt-in and leaves hosted activation off', async () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const guard = main.slice(main.indexOf('if (import.meta.env.DEV)'), main.indexOf('let initialWelcomeStarted'))
    .replace('import.meta.env.DEV', 'IS_DEV').replace("import('./guide-hallway-offline.js')", 'loadOffline()');
  for (const [IS_DEV, hostname, search, expected] of [[true, 'localhost', '?guideOffline=1', 1],
    [true, '127.0.0.1', '?guideOffline=1', 1], [false, 'localhost', '?guideOffline=1', 0],
    [true, 'jl42r.github.io', '?guideOffline=1', 0], [true, 'localhost', '?guideOffline=1&guideLive=1', 0],
    [true, 'localhost', '', 0]]) {
    let imports = 0, registrations = 0;
    vm.runInNewContext(guard, { IS_DEV, HOSTED_GUIDE_CONFIG, URLSearchParams, console,
      window: { location: { hostname, search } }, dialogue: { registerQuestionProvider() { registrations++; } },
      loadOffline() { imports++; return Promise.resolve({ createOfflineHallwayQuestionProvider }); } });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(imports, expected); assert.equal(registrations, expected);
  }
  assert.equal(HOSTED_GUIDE_CONFIG.enabled, false);
});

test('localhost visitor-check restriction is distinct from disabled backend and makes no network calls', async () => {
  let calls = 0;
  const p = createHostedHallwayQuestionProvider({ ...HOSTED_GUIDE_CONFIG, enabled: true, pageOrigin: 'http://localhost:5173',
    fetchImpl() { calls++; throw new Error('Forbidden'); }, challenge: { clear() {}, mount() { assert.fail('No localhost public challenge'); } } });
  assert.match(p.disclosure, /restricted to jl42r.github.io/);
  assert.equal(p.mountQuestionForm, undefined);
  assert.equal((await p.ask('Rutgers')).result.code, 'visitor_hostname_unavailable');
  assert.equal(calls, 0);
});
