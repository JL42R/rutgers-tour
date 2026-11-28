import { writeFile, open } from 'node:fs/promises';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createGuideCloudflareAdmin, requireDisabledGuideStaging, requireSecondSearchReady } from './guide-cloudflare-admin.js';
import { checkStagingSearchTest, STAGING_SEARCH_QUESTION, STAGING_SEARCH_TEST, STAGING_SECOND_SEARCH_TEST } from '../worker/src/guide-staging-test.js';
import { requestOneGuideCloudflareSearch, probeGuideCloudflareAccess, guideCloudflareSearchHtml, validateAccessCookie } from './guide-cloudflare-test-client.js';
import { GuideHostedCheckError, safeHostedDiagnostic } from './guide-hosted-diagnostics.js';
const journalFile = 'tmp/guide-cloudflare-attempt-' + Date.now() + '-' + randomUUID() + '.json';
const journal = { schemaVersion: '1.0', startedAt: new Date().toISOString(), status: 'started', localAttemptReserved: false,
  providerAllowance: 'unknown', diagnostic: safeHostedDiagnostic({ phase: 'preflight', category: 'started' }) };
const save = () => writeFileSync(journalFile, JSON.stringify({ ...journal, updatedAt: new Date().toISOString() }, null, 2) + '\n');
try {
  const mode = process.argv[2];
  if (process.argv.length !== 3 || !['--probe', '--allow-one-paid-request', '--allow-second-paid-request'].includes(mode)) throw new Error();
  const second = mode === '--allow-second-paid-request';
  mkdirSync('tmp', { recursive: true });
  journal.mode = mode === '--probe' ? 'access_probe' : second ? 'second_paid_attempt' : 'one_paid_attempt';
  if (mode === '--probe') journal.providerAllowance = 'not_requested';
  save();
  const admin = createGuideCloudflareAdmin(); const state = await admin.inspect();
  const expiry = Date.parse(state.vars.GUIDE_STAGING_TEST_EXPIRES_AT);
  journal.configuration = { guideEnabled: state.vars.GUIDE_ENABLED === '1', webSearchEnabled: state.vars.GUIDE_ENABLE_WEB_SEARCH === '1',
    testExpiresAt: Number.isFinite(expiry) ? new Date(expiry).toISOString() : null,
    approvedFactsMatch: state.deployedKnowledgeMatches === true && state.approvedFacts === 116,
    secretsPresent: ['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET'].every(s => state.secretNames.includes(s)) }; save();
  const cookie = process.env.GUIDE_STAGING_ACCESS_COOKIE;
  if (mode === '--probe') {
    requireDisabledGuideStaging(state);
    const result = await probeGuideCloudflareAccess({ cookie });
    const file = 'tmp/guide-cloudflare-access-probe-' + Date.now() + '-' + randomUUID() + '.json';
    await writeFile(file, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ ...result, artifact: file }));
  } else {
    validateAccessCookie(cookie); // Invalid local input must not create the one-shot marker.
    if (Number.isFinite(expiry) && expiry <= Date.now()) throw new GuideHostedCheckError({ phase: 'preflight', category: 'profile_expired' });
    try { if (checkStagingSearchTest(state.vars) !== true) throw new Error(); }
    catch { throw new GuideHostedCheckError({ phase: 'preflight', category: 'profile_invalid' }); }
    if (state.vars.GUIDE_STAGING_TEST_MODE !== (second ? STAGING_SECOND_SEARCH_TEST : STAGING_SEARCH_TEST) ||
        !state.hasOneShotGuard || !state.providerManualRedirects || !state.deployedKnowledgeMatches || state.approvedFacts !== 116 ||
        state.accountSubdomain !== 'hhe7' || !state.routeEnabled || state.previewsEnabled !== false ||
        state.activeVersions?.length !== 1 || state.activeVersions[0].percentage !== 100 ||
        state.latestVersion !== state.activeVersions[0].version_id || state.hasPlaintextCredentialBinding ||
        !['OPENAI_API_KEY', 'GUIDE_CLIENT_HASH_SECRET'].every(s => state.secretNames.includes(s))) {
      throw new GuideHostedCheckError({ phase: 'preflight', category: 'deployment_invalid' });
    }
    if (second) {
      try { requireSecondSearchReady(state); }
      catch { throw new GuideHostedCheckError({ phase: 'preflight', category: 'deployment_invalid' }); }
    }
    if (second && !existsSync('tmp/guide-cloudflare-search-attempt.lock')) {
      throw new GuideHostedCheckError({ phase: 'preflight', category: 'prior_attempt_missing' });
    }
    // Permanent local attempt marker + the server's durable lifetime cap. Never auto-remove it.
    let marker;
    try { marker = await open(second ? 'tmp/guide-cloudflare-search-second-attempt.lock' : 'tmp/guide-cloudflare-search-attempt.lock', 'wx'); }
    catch { throw new GuideHostedCheckError({ phase: 'reserved', category: 'attempt_already_reserved' }); }
    await marker.writeFile('One hosted search attempt reserved. Do not retry/reset without new review.\n'); await marker.close();
    journal.localAttemptReserved = true;
    journal.requiredPriorAttempts = second ? 1 : 0;
    journal.maximumCumulativeAttempts = second ? 2 : 1;
    journal.diagnostic = safeHostedDiagnostic({ phase: 'reserved', category: 'attempt_reserved' }); save();
    const result = await requestOneGuideCloudflareSearch({ cookie, onDiagnostic(record) { journal.diagnostic = record; save(); } });
    const report = { mode: 'real_cloudflare_worker', question: STAGING_SEARCH_QUESTION, maximumAdditionalProviderAttempts: 1,
      maximumCumulativeProviderAttempts: second ? 2 : 1, requiredPriorAttempts: second ? 1 : 0,
      deployedCodeSha256: state.deployedCodeSha256, humanSourceAccuracyReview: 'pending',
      retrievalValidation: 'Worker requires one completed web_search trace and citations bound to retrieved Rutgers URLs.', result };
    const file = 'tmp/guide-cloudflare-search-' + Date.now();
    journal.validatedPublicAnswer = true;
    journal.diagnostic = safeHostedDiagnostic({ ...journal.diagnostic, phase: 'artifact' }); save();
    await writeFile(file + '.json', JSON.stringify(report, null, 2) + '\n');
    await writeFile(file + '.html', guideCloudflareSearchHtml(result));
    console.log(JSON.stringify({ status: result.status, citations: result.citations.length, artifact: file, retryAllowed: false }));
  }
  journal.status = 'completed'; save();
} catch (error) {
  journal.status = 'failed';
  journal.diagnostic = error instanceof GuideHostedCheckError ? error.diagnostic : safeHostedDiagnostic({
    phase: journal.diagnostic.phase, category: journal.validatedPublicAnswer ? 'artifact_failed' : journal.localAttemptReserved ? 'client_failure' : 'preflight_failed',
    httpRequestInvoked: journal.diagnostic.httpRequestInvoked });
  try { save(); } catch { /* Do not print a filesystem error that might contain private data. */ }
  console.error(JSON.stringify({ message: 'Hosted check stopped; no retry.', diagnostic: journal.diagnostic, artifact: journalFile }));
  process.exitCode = 1;
}
