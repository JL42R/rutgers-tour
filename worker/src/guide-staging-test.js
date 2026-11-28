import { SEARCH_MODEL, searchReservationCost } from './guide-search-profile.js';

export const STAGING_GUIDE_HOST = 'rutgers-core-guide-staging.hhe7.workers.dev';
export const STAGING_SEARCH_TEST = 'spring2027-one-request-v1';
export const STAGING_SECOND_SEARCH_TEST = 'spring2027-second-request-v1';
export const STAGING_SEARCH_QUESTION = 'Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?';

/** A trusted, expiring acceptance profile; never controlled by request flags. */
export function checkStagingSearchTest(env, now = Date.now()) {
  if (env.GUIDE_STAGING_TEST_MODE === undefined) return false;
  const cost = searchReservationCost(env, Number(env.GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION),
    Number(env.GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION));
  const expires = Date.parse(env.GUIDE_STAGING_TEST_EXPIRES_AT);
  const attempts = env.GUIDE_STAGING_TEST_MODE === STAGING_SECOND_SEARCH_TEST ? 2 : 1;
  if (![STAGING_SEARCH_TEST, STAGING_SECOND_SEARCH_TEST].includes(env.GUIDE_STAGING_TEST_MODE) || env.GUIDE_ENABLED !== '1' ||
      env.GUIDE_ENABLE_WEB_SEARCH !== '1' || env.GUIDE_OPENAI_MODEL !== SEARCH_MODEL ||
      env.GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS !== String(attempts) ||
      Number(env.GUIDE_DAILY_BUDGET_MICRO_USD) !== cost * attempts || Number(env.GUIDE_LIFETIME_BUDGET_MICRO_USD) !== cost * attempts ||
      !Number.isFinite(expires) || expires <= now || expires - now > 10 * 60000) {
    throw new Error('Staging search test is unavailable.');
  }
  return true;
}

export function matchesStagingSearchRequest(body) {
  const context = body?.request?.temporaryContext;
  return body?.webConsent === true && body.request?.schemaVersion === '1.1' &&
    body.request?.question === STAGING_SEARCH_QUESTION && context &&
    ['topicIds', 'specialistNpcIds', 'destinationZoneIds'].every(k => Array.isArray(context[k]) && context[k].length === 0);
}
