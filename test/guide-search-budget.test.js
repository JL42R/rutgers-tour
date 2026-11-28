import test from 'node:test';
import assert from 'node:assert/strict';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { searchReservationCost, SEARCH_MODEL } from '../worker/src/guide-search-profile.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';

const env = { GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_OPENAI_MODEL: SEARCH_MODEL,
  GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
  GUIDE_DAILY_BUDGET_MICRO_USD: '1000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000' };
const request = data => new Request('https://internal/reserve', { method: 'POST',
  body: JSON.stringify({ client: 'a'.repeat(64), operation: 'web_search', ...data }) });
test('search reservations include full context, output and tool fee rather than only request bytes', () => {
  assert.equal(searchReservationCost(env, 750000, 4500000), 612700);
  for (const change of [{ GUIDE_OPENAI_MODEL: 'unreviewed-model' }, { GUIDE_ENABLE_WEB_SEARCH: '0' }]) assert.throws(() => searchReservationCost({ ...env, ...change }, 750000, 4500000));
  assert.throws(() => searchReservationCost(env, 749999, 4500000)); assert.throws(() => searchReservationCost(env, 750000, 4499999));
});
test('concurrent production searches share a durable monetary cap, including after object recreation', async () => {
  const storage = new GuideMemoryStorage(); const object = new GuideBudget({ storage }, env);
  const responses = await Promise.all([object.fetch(request()), object.fetch(request())]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 429]);
  assert.equal(storage.data.get('ledger').lifetimeSpent, 612700);
  const second = new GuideBudget({ storage }, env); assert.equal((await second.fetch(request())).status, 429);
});
test('search fails closed for missing pricing, tool disablement, unknown model or unknown operation', async () => {
  for (const change of [{ GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: undefined }, { GUIDE_ENABLE_WEB_SEARCH: '0' },
    { GUIDE_OPENAI_MODEL: 'other' }, { GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '1' }]) {
    const object = new GuideBudget({ storage: new GuideMemoryStorage() }, { ...env, ...change });
    assert.equal((await object.fetch(request())).status, 503);
  }
  const object = new GuideBudget({ storage: new GuideMemoryStorage() }, env);
  assert.equal((await object.fetch(request({ operation: 'free_search' }))).status, 400);
});
