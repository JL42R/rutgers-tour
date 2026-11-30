import { prepareGuideExpoProposal, requireGuideExpoState } from './guide-expo-proposal.js';
import { GUIDE_PROFESSOR_PROFILE } from '../worker/src/guide-deployment-policy.js';

// Temporary, independently selected proposal. No ledger initialization or remote I/O.
export function prepareGuideProfessorProposal(baseline) {
  const proposal = prepareGuideExpoProposal(baseline);
  Object.assign(proposal.profiles.live.vars, {
    GUIDE_EXPO_PROFILE: GUIDE_PROFESSOR_PROFILE,
    GUIDE_DAILY_BUDGET_MICRO_USD: '9000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '9000000',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '80'
  });
  return { ...proposal, prepaidUsd: null, intendedPrepaidUsd: 10, reserveCapUsd: 9,
    safetyBufferUsd: null, funding: 'owner_verification_required' };
}

export const requireGuideProfessorState = requireGuideExpoState;
export const PREVIOUS_VERIFICATION_VERSION = 'c3dec7ab-f201-4abf-bd62-32caed7c3ced';
export const PREVIOUS_VERIFICATION_HASH = '414400dc697a21b46da20697c6265e49831d50c0a5d06187f53e5a126e5ada83';

export function requirePreviousGuideVerificationState(state, baseline) {
  if (state.activeVersions?.[0]?.version_id !== PREVIOUS_VERIFICATION_VERSION) throw new Error('Unexpected verification version.');
  // Rollback may leave a newer, inactive upload. Only this exact old paid-off
  // version/hash may bypass latest==active; all flags/bindings/secrets still checked.
  requireGuideExpoState({ ...state, latestVersion: PREVIOUS_VERIFICATION_VERSION },
    prepareGuideExpoProposal(baseline), 'verification', PREVIOUS_VERIFICATION_HASH);
}

// Only actual durable reservation counters are inputs. Unknown history stays unknown.
export function professorCapacity(history) {
  if (history === undefined) return { known: false, reason: 'durable_history_not_read' };
  const { lifetimeSpent, lifetimeAttempts } = history;
  if (![lifetimeSpent, lifetimeAttempts].every(n => Number.isSafeInteger(n) && n >= 0)) throw new TypeError('Invalid durable history.');
  const remainingMicroUsd = Math.max(0, 9000000 - lifetimeSpent);
  const remainingAttempts = Math.max(0, 80 - lifetimeAttempts);
  const turns = (cost, calls) => Math.min(Math.floor(remainingMicroUsd / cost), Math.floor(remainingAttempts / calls));
  return { known: true, remainingMicroUsd, remainingAttempts,
    localTwoCallTurns: turns(192080, 2), officialTurns: turns(612700, 1), technicalTurns: turns(708740, 2) };
}
