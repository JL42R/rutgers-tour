import { prepareGuideActivation, ACTIVATION_CODE_SHA256, DISABLED_PRODUCTION_VERSION, setHostedGuideActivation } from './guide-activation.js';
import { GUIDE_EXPO_PROFILE, EXPO_LOCAL_MODEL, EXPO_SEARCH_MODEL } from '../worker/src/guide-deployment-policy.js';
import { requireGuideProductionRouteState } from './guide-production-route.js';

// A proposal, never an instruction to change the current deployment or ledger.
export function prepareGuideExpoProposal(baseline) {
  const { off } = prepareGuideActivation(baseline);
  const verification = structuredClone(off); verification.vars.GUIDE_VERIFICATION_ONLY = '1';
  const live = structuredClone(off);
  Object.assign(live.vars, {
    GUIDE_ENABLED: '1', GUIDE_ENABLE_WEB_SEARCH: '1', GUIDE_VERIFICATION_ONLY: '0',
    GUIDE_EXPO_PROFILE, GUIDE_OPENAI_MODEL: EXPO_LOCAL_MODEL, GUIDE_SEARCH_OPENAI_MODEL: EXPO_SEARCH_MODEL,
    GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '2500000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '15000000',
    GUIDE_SEARCH_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_SEARCH_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    GUIDE_DAILY_BUDGET_MICRO_USD: '90000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '90000000',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '600'
  });
  return { status: 'proposal_only_not_approved_or_applied', prepaidUsd: 100, reserveCapUsd: 90,
    safetyBufferUsd: 10, profiles: { off, verification, live } };
}

export function requireGuideExpoState(state, proposal, phase, codeSha256) {
  const profile = proposal.profiles[phase];
  if (!profile || !/^[a-f0-9]{64}$/.test(codeSha256)) throw new Error('Missing reviewed bundle.');
  const originalRollback = phase === 'off' && state.activeVersions?.[0]?.version_id === DISABLED_PRODUCTION_VERSION &&
    state.deployedCodeSha256 === ACTIVATION_CODE_SHA256;
  if (!originalRollback && state.deployedCodeSha256 !== codeSha256) throw new Error('Deployed code mismatch.');
  requireGuideProductionRouteState({ ...state,
    ...(originalRollback ? { latestVersion: DISABLED_PRODUCTION_VERSION } : {}),
    vars: { ...state.vars, GUIDE_ENABLED: '0', GUIDE_ENABLE_WEB_SEARCH: '0' } });
  if (Object.keys(state.vars).length !== Object.keys(profile.vars).length ||
      Object.entries(profile.vars).some(([key, value]) => state.vars[key] !== value)) throw new Error('Deployed profile mismatch.');
}

export function expoReservationProjection(localQuestions, searches, technicalSearches = 0) {
  if (![localQuestions, searches, technicalSearches].every(n => Number.isSafeInteger(n) && n >= 0) || technicalSearches > searches) throw new TypeError('Invalid question count.');
  const localRequestMicroUsd = Math.ceil((34816 * 2500000 + 600 * 15000000) / 1000000);
  const searchMicroUsd = 612700;
  const attempts = 2 * localQuestions + searches + technicalSearches;
  const reservedMicroUsd = 2 * localQuestions * localRequestMicroUsd + searches * searchMicroUsd + technicalSearches * localRequestMicroUsd;
  return { localQuestions, searches, maximumProviderAttempts: attempts, reservedMicroUsd,
    fitsProposedCaps: attempts <= 600 && reservedMicroUsd <= 90000000 };
}

export function setHostedGuideExpoActivation(source) {
  const enabled = setHostedGuideActivation(source, true);
  if (enabled.includes('expoProfile:')) {
    if (!enabled.includes("expoProfile: 'core-expo-2026-v1', timeoutMs: 45000,")) throw new Error('Unreviewed frontend profile.');
    return enabled;
  }
  return enabled.replace('chatEnabled: true, enabled: true,',
    "chatEnabled: true, enabled: true,\n  expoProfile: 'core-expo-2026-v1', timeoutMs: 45000,");
}
