// Inactive unless a later reviewed deployment explicitly selects this profile.
// Checked-in configs continue to select the existing development safeguards.
export const GUIDE_EXPO_PROFILE = 'core-expo-2026-v1';
export const GUIDE_PROFESSOR_PROFILE = 'core-professor-2026-v1';
export const EXPO_LOCAL_MODEL = 'gpt-5.4-2026-03-05';
export const EXPO_SEARCH_MODEL = 'gpt-5.4-mini-2026-03-17';

export function guideDeploymentPolicy(env) {
  if (env.GUIDE_EXPO_PROFILE === undefined) return {
    expo: false, maximumDailyBudget: 5000000, maximumLifetimeBudget: 10000000,
    clientCalls: 4, clientAdmissions: 8, dailyCalls: 100, dailyAdmissions: 500,
    concurrent: 2, leaseMs: 35000, requestTimeoutMs: 10000,
    searchModel: env.GUIDE_OPENAI_MODEL,
    searchInputRate: env.GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION,
    searchOutputRate: env.GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION
  };
  const professor = env.GUIDE_EXPO_PROFILE === GUIDE_PROFESSOR_PROFILE;
  const cap = professor ? '9000000' : '90000000';
  const attempts = professor ? '80' : '600';
  const expected = {
    GUIDE_EXPO_PROFILE: professor ? GUIDE_PROFESSOR_PROFILE : GUIDE_EXPO_PROFILE, GUIDE_OPENAI_MODEL: EXPO_LOCAL_MODEL,
    GUIDE_SEARCH_OPENAI_MODEL: EXPO_SEARCH_MODEL, GUIDE_ANSWER_MODE: 'grounded',
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '2500000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '15000000',
    GUIDE_SEARCH_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_SEARCH_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    GUIDE_DAILY_BUDGET_MICRO_USD: cap, GUIDE_LIFETIME_BUDGET_MICRO_USD: cap,
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: attempts
  };
  if (Object.entries(expected).some(([key, value]) => env[key] !== value) ||
      env.GUIDE_STAGING_TEST_MODE !== undefined) throw new TypeError('Unreviewed expo policy.');
  return { expo: true, maximumDailyBudget: Number(cap), maximumLifetimeBudget: Number(cap),
    clientCalls: 20, clientAdmissions: 30, dailyCalls: Number(attempts), dailyAdmissions: 2000,
    globalCallsPerMinute: 120, concurrent: 6, leaseMs: 45000, requestTimeoutMs: 15000,
    searchModel: EXPO_SEARCH_MODEL, searchInputRate: '750000', searchOutputRate: '4500000' };
}
