import assert from 'node:assert/strict';

// Accept the disabled preparation state or the explicitly selected reviewed expo
// UI. URL/runtime visitor values can never supply these trusted build constants.
export function assertHostedGuideDeployment(config) {
  assert.equal(config.chatEnabled, true);
  if (config.expoProfile === undefined) {
    assert.equal(config.enabled, false); assert.equal(config.timeoutMs, undefined);
  } else {
    assert.equal(config.expoProfile, 'core-expo-2026-v1');
    assert.equal(config.timeoutMs, 45000); assert.equal(typeof config.enabled, 'boolean');
  }
}
