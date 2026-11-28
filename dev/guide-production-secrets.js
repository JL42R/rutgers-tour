import { randomBytes } from 'node:crypto';
import { requireDisabledGuideProduction } from './guide-cloudflare-admin.js';
const names = new Set(['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET', 'GUIDE_TURNSTILE_SECRET_KEY']);
const publicSiteKey = '0x4AAAAAAGXS6jAv0DS_GRS-';

export function requireDisabledProductionConfig(config) {
  if (config.name !== 'rutgers-core-guide' || config.account_id !== 'e098ee5f6ce13cd7dc6ad6630c286a82' ||
      config.main !== 'src/public-guide.js' || config.workers_dev !== false || config.preview_urls !== false ||
      config.routes !== undefined || config.route !== undefined || config.env !== undefined ||
      config.vars?.GUIDE_ENABLED !== '0' || config.vars?.GUIDE_ENABLE_WEB_SEARCH !== '0' || config.vars?.GUIDE_PUBLIC_MODE !== 'turnstile-v1' ||
      Object.keys(config.vars ?? {}).some(k => /SECRET|KEY|TOKEN|PASSWORD/i.test(k)) ||
      JSON.stringify(config.durable_objects) !== JSON.stringify({ bindings: [{ name: 'GUIDE_BUDGET', class_name: 'GuideBudget' }] }) ||
      JSON.stringify(config.migrations) !== JSON.stringify([{ tag: 'guide-budget-v1', new_sqlite_classes: ['GuideBudget'] }])) {
    throw new Error('Unsafe production rollback baseline.');
  }
}

/** All remote reads/writes are injectable; returned metadata contains names only. */
export async function installGuideProductionSecret({ name, input, inspect, put, generate = () => randomBytes(32).toString('base64') }) {
  if (!names.has(name)) throw new Error('Unsupported production secret name.');
  const before = await inspect(); requireDisabledGuideProduction(before);
  if (name === 'GUIDE_CLIENT_HASH_SECRET' && before.secretNames.includes(name)) return { name, retained: true, installed: false };
  const value = name === 'GUIDE_CLIENT_HASH_SECRET' ? generate() : input;
  if (typeof value !== 'string' || value.trim() !== value || !/^[\x21-\x7e]{16,512}$/.test(value) || value === publicSiteKey ||
      (name === 'GUIDE_CLIENT_HASH_SECRET' && value.length < 32)) throw new Error('Missing or invalid private input.');
  await put(name, value);
  const after = await inspect(); requireDisabledGuideProduction(after);
  if (!after.secretNames.includes(name) || after.durableBinding[0].namespaceId !== before.durableBinding[0].namespaceId) throw new Error('Post-write verification failed.');
  return { name, installed: true, retained: false };
}
