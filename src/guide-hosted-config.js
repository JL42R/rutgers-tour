import release from './guide-browser-release.json' with { type: 'json' };
// Chat availability is independent of the trusted hosted-request activation switch.
// URL parameters and browser environment values cannot activate hosted AI.
export const HOSTED_GUIDE_CONFIG = Object.freeze({ chatEnabled: true, enabled: true,
  // Temporary private acceptance: Access still requires the existing owner.
  ownerAccess: true,
  expoProfile: 'core-expo-2026-v1', timeoutMs: 115000,
  automaticResearch: true,
  endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist',
  publicAccess: true, turnstileSiteKey: '0x4AAAAAAGXS6jAv0DS_GRS-', release });
