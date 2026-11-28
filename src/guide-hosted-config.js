import release from './guide-browser-release.json' with { type: 'json' };
// Trusted release switch. Set the reviewed endpoint only after staging acceptance.
// URL parameters and browser environment values cannot activate hosted AI.
export const HOSTED_GUIDE_CONFIG = Object.freeze({ enabled: false,
  endpoint: 'https://rutgers-core-guide.hhe7.workers.dev/guide-assist',
  publicAccess: true, turnstileSiteKey: '0x4AAAAAAGXS6jAv0DS_GRS-', release });
