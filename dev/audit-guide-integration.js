import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { scanGuideSecretPatterns, isForbiddenGuidePath } from './guide-integration-audit-rules.js';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trimEnd();
const tree = ref => new Map(git('ls-tree', '-r', '--format=%(path)\t%(objectname)', ref).split('\n').filter(Boolean).map(line => line.split('\t')));
const mainRef = process.argv[2] ?? 'origin/main';
if (process.argv.length > 3) throw new Error('Use an optional main ref only.');
const main = tree(mainRef), ai = tree('codex/ai-live-development'), integrated = tree('HEAD');
const mismatches = [];
const preserve = path => path.startsWith('public/') || path.startsWith('.github/') ||
  /^(?:index\.html|package(?:-lock)?\.json|vite\.config\.js)$/.test(path) ||
  (path.startsWith('src/') && !path.startsWith('src/guide-') && !['src/main.js', 'src/dialogue.js'].includes(path)) ||
  path.startsWith('tests/') || path.startsWith('test/touch-') || path === 'test/npc-discoverability.test.js';
// Owner-requested privacy styling only: allow this exact before/after HTML pair.
// Any other HTML change, including a newer teammate version, still needs review.
const reviewedPrivacyStyles = (path, before, after) => path === 'index.html' &&
  before === 'e32ad3e6aca0d04b20b673c36fc9c5d6c79c76f9' && after === 'f8073867f91cc6e03adc38f85bd0cd53629ef6da';
// PR #96 accidentally compares the faculty guide to a pre-faculty snapshot.
// Exact test-only correction; runtime/assets and completion checks stay fixed.
const reviewedNpcBaselineTest = (path, before, after) => path === 'test/npc-discoverability.test.js' &&
  before === '285de282f4d6837eb61586465e41186e8135f30b' && after === 'dfb2307d0c9c7bd5a61afef92524d911c0721396';
// Exact PR #97 test-harness adapters only: retain faculty assertions and provide
// inert completion UI dependencies to the existing production-frame door tests.
const reviewedPr97TestAdapter = (path, before, after) =>
  (path === 'test/npc-discoverability.test.js' && before === '19b28387f0ad993153a0f57e250852c0e84fcd5f' && after === '5c366d0024a62e18f0a05f772a49e160545da91e') ||
  (path === 'tests/door-facing-transitions.test.js' && before === '7c5b6c1765921beb7ea927c2cf2d26d02ff840f7' && after === '8d8141e56b13ae7b147dee70c8556dabfc02a94f');
for (const [path, sha] of main) if (preserve(path) && integrated.get(path) !== sha &&
    !reviewedPrivacyStyles(path, sha, integrated.get(path)) &&
    !reviewedNpcBaselineTest(path, sha, integrated.get(path)) &&
    !reviewedPr97TestAdapter(path, sha, integrated.get(path))) mismatches.push({ category: 'teammate_preservation', path });
const expectedAiDifferences = new Set(['src/guide-hosted-config.js', 'test/guide-knowledge-release.test.js', 'test/guide-hallway-local.test.js',
  'test/dialogue-local.integration.test.js', 'src/guide-hosted-client.js', 'src/guide-hallway-hosted.js', 'test/guide-hosted-client.test.js',
  // Reviewed inactive expo support. Facts, profiles, defaults and deployment files stay fixed.
  'worker/src/guide-budget.js', 'worker/src/guide-runtime.js', 'worker/src/production-guide.js',
  // Reviewed source-aware research and citation transport; no knowledge/geometry exceptions.
  'worker/src/guide-web-search.js', 'worker/src/guide-assistant.js', 'src/guide-web-result.js',
  // Reviewed semantic evidence selection, verified route answers and active-version inspection.
  'worker/src/guide-handler.js', 'worker/src/openai-guide-model.js', 'dev/guide-cloudflare-admin.js',
  // Reviewed disclosed automatic research and follow-up-aware independent verification.
  'worker/src/grounded-guide-answer.js', 'src/guide-hallway-offline.js',
  // Reviewed planner/provider failure classification; exact files, no fact/asset exception.
  'worker/src/guide-provider-diagnostics.js', 'worker/src/openai-response-client.js', 'test/guide-provider-diagnostics.test.js',
  // Reviewed granular search-output rejection expectation; no frontend/knowledge exceptions.
  'test/guide-hosted-failure-diagnostics.test.js']);
const aiOwned = path => path.startsWith('worker/') || path.startsWith('knowledge/') || path.startsWith('dev/') ||
  path.startsWith('src/guide-') || path.startsWith('test/guide-') || path === 'test/openai-guide-model.test.js';
for (const [path, sha] of ai) if (aiOwned(path) && !expectedAiDifferences.has(path) && integrated.get(path) !== sha) {
  // Review-only tooling added during this audit is allowed to extend these exact files.
  if (path !== 'dev/check-guide-public-browser.js') mismatches.push({ category: 'ai_preservation', path });
}

const forbiddenPaths = [...integrated.keys()].filter(isForbiddenGuidePath);
const findings = [], reviewedFixtures = [], seenBlobs = new Set();
const revisions = [git('rev-parse', 'HEAD'), ...git('rev-list', `${mainRef}..HEAD`).split('\n').filter(Boolean)];
const scanText = /(?:\.(?:[cm]?js|jsonc?|html|md|txt|ya?ml|ps1|ts|css)|(?:^|\/)\.(?:gitignore|gitattributes))$/i;
for (const revision of [...new Set(revisions)]) {
  for (const [path, sha] of tree(revision)) {
    if (isForbiddenGuidePath(path) && !forbiddenPaths.includes(path)) forbiddenPaths.push(path);
    if (!scanText.test(path) || seenBlobs.has(sha)) continue;
    seenBlobs.add(sha);
    const text = execFileSync('git', ['cat-file', 'blob', sha], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    const scan = scanGuideSecretPatterns(path, text, revision);
    findings.push(...scan.findings); reviewedFixtures.push(...scan.reviewedFixtures);
  }
}
const candidateFiles = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);
for (const path of candidateFiles) if (isForbiddenGuidePath(path) && !forbiddenPaths.includes(path)) forbiddenPaths.push(path);
for (const path of candidateFiles) if (scanText.test(path) && existsSync(path)) {
  const scan = scanGuideSecretPatterns(path, readFileSync(path, 'utf8'), 'WORKTREE');
  findings.push(...scan.findings); reviewedFixtures.push(...scan.reviewedFixtures);
}
const changed = git('diff', '--name-status', mainRef).split('\n').filter(Boolean).map(line => line.split('\t'));
for (const path of candidateFiles) if (!main.has(path) && !changed.some(([, entry]) => entry === path)) changed.push(['A', path]);
const files = changed.sort((a,b) => a[1].localeCompare(b[1])).map(([status, path]) => {
  return { status, path, category: path.startsWith('worker/') ? 'server_and_hosting' : path.startsWith('knowledge/') ? 'knowledge_and_review' :
    path.startsWith('test') ? 'regression_tests' : path.startsWith('dev/') ? 'development_and_checks' : path.startsWith('docs/') ? 'documentation' :
    ['src/main.js', 'src/dialogue.js'].includes(path) ? 'shared_ui_hooks' : path.startsWith('src/') ? 'ai_browser' : 'repository_policy' };
});
const ignoreChecks = ['.env', '.env.local', '.dev.vars', '.wrangler/state/example', 'tmp/example-cookie.json', 'dist/index.html', 'node_modules/example']
  .map(path => { try { git('check-ignore', '--quiet', '--', path); return { path, ignored: true }; } catch { return { path, ignored: false }; } });
const protectedPaths = [...main.keys()].filter(preserve);
const report = { mainRef, mainSha: git('rev-parse', mainRef), aiSha: git('rev-parse', 'codex/ai-live-development'),
  integrationSha: git('rev-parse', 'HEAD'), mainIsAncestor: false, protectedFileCount: protectedPaths.length,
  approvedFacts: JSON.parse(git('show', 'HEAD:worker/knowledge/approved.v1.json')).facts.length,
  changes: files, mismatches, forbiddenPaths, secretPatternFindings: findings, reviewedFixtures, scannedUniqueTextBlobs: seenBlobs.size,
  scannedOutgoingCommits: revisions.length - 1, ignoreChecks, secretScanLimit: 'High-confidence patterns and Git path checks; not proof against every possible credential encoding.' };
try { git('merge-base', '--is-ancestor', mainRef, 'HEAD'); report.mainIsAncestor = true; } catch {}
report.passed = report.mainIsAncestor && report.approvedFacts === 116 && !mismatches.length && !forbiddenPaths.length && !findings.length && ignoreChecks.every(x => x.ignored);
mkdirSync('tmp', { recursive: true });
const artifact = 'tmp/guide-integration-audit-' + Date.now() + '.json';
writeFileSync(artifact, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: report.passed, mainSha: report.mainSha, aiSha: report.aiSha, integrationSha: report.integrationSha,
  changedFiles: files.length, protectedFiles: report.protectedFileCount, approvedFacts: report.approvedFacts, mismatches,
  forbiddenPaths, secretPatternFindings: findings, scannedUniqueTextBlobs: seenBlobs.size, artifact }));
if (!report.passed) process.exitCode = 1;
