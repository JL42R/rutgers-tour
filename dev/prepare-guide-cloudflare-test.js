import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { searchReservationCost } from '../worker/src/guide-search-profile.js';
import { checkStagingSearchTest, STAGING_SEARCH_TEST, STAGING_SECOND_SEARCH_TEST } from '../worker/src/guide-staging-test.js';

const root = new URL('../', import.meta.url);
if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--second')) throw new Error('Use no argument or --second.');
const second = process.argv[2] === '--second';
const originalMarker = existsSync(new URL('tmp/guide-cloudflare-search-attempt.lock', root));
if (second ? !originalMarker : originalMarker) throw new Error('Original attempt history does not match this reviewed stage; do not reset it.');
if (second && existsSync(new URL('tmp/guide-cloudflare-search-second-attempt.lock', root))) throw new Error('Second attempt already reserved; do not retry.');
if (execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim() !== 'codex/ai-live-development') throw new Error('Wrong branch.');
const config = JSON.parse(await readFile(new URL('worker/wrangler.staging.jsonc', root), 'utf8'));
if (config.name !== 'rutgers-core-guide-staging' || config.workers_dev !== true || config.preview_urls !== false ||
    config.vars.GUIDE_ENABLED !== '0' || config.vars.GUIDE_ENABLE_WEB_SEARCH !== '0' || config.routes ||
    JSON.stringify(config.durable_objects) !== JSON.stringify({ bindings: [{ name: 'GUIDE_BUDGET', class_name: 'GuideBudget' }] }) ||
    JSON.stringify(config.migrations) !== JSON.stringify([{ tag: 'guide-budget-v1', new_sqlite_classes: ['GuideBudget'] }])) throw new Error('Unsafe staging baseline.');
config.account_id = 'e098ee5f6ce13cd7dc6ad6630c286a82';
config.main = '../src/production-guide.js'; // Output is under worker/tmp, not worker/.
config.vars.GUIDE_ENABLED = '1'; config.vars.GUIDE_ENABLE_WEB_SEARCH = '1';
const cost = searchReservationCost(config.vars, Number(config.vars.GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION),
  Number(config.vars.GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION));
const attempts = second ? 2 : 1;
Object.assign(config.vars, { GUIDE_DAILY_BUDGET_MICRO_USD: String(cost * attempts), GUIDE_LIFETIME_BUDGET_MICRO_USD: String(cost * attempts),
  GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: String(attempts), GUIDE_STAGING_TEST_MODE: second ? STAGING_SECOND_SEARCH_TEST : STAGING_SEARCH_TEST,
  GUIDE_STAGING_TEST_EXPIRES_AT: new Date(Date.now() + 10 * 60000).toISOString() });
checkStagingSearchTest(config.vars);
await mkdir(new URL('worker/tmp/', root), { recursive: true });
const file = second ? 'worker/tmp/guide-second-search.jsonc' : 'worker/tmp/guide-one-search.jsonc';
await writeFile(new URL(file, root), JSON.stringify(config, null, 2) + '\n');
console.log(JSON.stringify({ config: file, worker: config.name,
  expiresAt: config.vars.GUIDE_STAGING_TEST_EXPIRES_AT, maximumLifetimeProviderAttempts: attempts,
  additionalProviderAttempts: 1, requiredPriorAttempts: attempts - 1,
  maximumCumulativeReservedMicroUSD: cost * attempts, additionalReservedMicroUSD: cost, deployed: false }));
