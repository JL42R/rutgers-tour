import { readBoundedJson } from './http-bounds.js';

export const PUBLIC_GUIDE_HOST = 'rutgers-core-guide.hhe7.workers.dev';
export const PUBLIC_CHALLENGE_HEADER = 'x-guide-turnstile';
export const PUBLIC_CHALLENGE_ACTION = 'core-guide';

/** No identity login: a fresh bot challenge plus durable replay/rate/money limits. */
export async function verifyGuideChallenge(token, env, ip, fetchImpl = globalThis.fetch) {
  if (typeof token !== 'string' || !/^[\x21-\x7e]{1,2048}$/.test(token) ||
      typeof env.GUIDE_TURNSTILE_SECRET_KEY !== 'string' || !env.GUIDE_TURNSTILE_SECRET_KEY ||
      env.GUIDE_PUBLIC_MODE !== 'turnstile-v1') return false;
  try {
    const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.GUIDE_TURNSTILE_SECRET_KEY, response: token, remoteip: ip })
    });
    if (response.status !== 200) { void response.body?.cancel().catch(() => {}); return false; }
    const result = await readBoundedJson(response, 8192);
    const age = Date.now() - Date.parse(result.challenge_ts);
    return result.success === true && result.hostname === 'jl42r.github.io' &&
      result.action === PUBLIC_CHALLENGE_ACTION && Number.isFinite(age) && age >= -60000 && age <= 300000;
  } catch { return false; }
}

export async function guideChallengeHash(token) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(bytes)].map(v => v.toString(16).padStart(2, '0')).join('');
}
