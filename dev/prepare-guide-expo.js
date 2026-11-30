import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { prepareGuideExpoProposal, requireGuideExpoState, expoReservationProjection, setHostedGuideExpoActivation } from './guide-expo-proposal.js';
import { readGuideBaseline } from './guide-activation.js';
import { createGuideCloudflareAdmin, GUIDE_CF_PRODUCTION_WORKER } from './guide-cloudflare-admin.js';
import { probeDisabledGuideRoute } from './guide-production-route.js';

// Local profile generation / read-only inspection only; no deploy, push or paid I/O.
const digest = value => createHash('sha256').update(value).digest('hex');
const sourcePaths = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--',
  'worker/src', 'worker/knowledge', 'src/guide-*.js', 'src/guide-*.json'],
  { encoding: 'utf8' }).trim().split(/\r?\n/).filter(p => p && p !== 'src/guide-hosted-config.js').sort();
const sourceHash = () => digest(sourcePaths().map(p => p + '\n' + digest(readFileSync(p))).join('\n'));
try {
  const mode = process.argv[2]; if (process.argv.length !== 3) throw new Error();
  const proposal = prepareGuideExpoProposal(readGuideBaseline());
  mkdirSync('tmp', { recursive: true });
  if (mode === '--prepare-proposal') {
    mkdirSync('worker/tmp', { recursive: true });
    for (const [phase, config] of Object.entries(proposal.profiles)) writeFileSync(`worker/tmp/guide-expo-${phase}.jsonc`, JSON.stringify(config, null, 2) + '\n');
    writeFileSync('tmp/guide-expo-proposal.json', JSON.stringify({ ...proposal, sourceHash: sourceHash(),
      capacity: [expoReservationProjection(120, 30), expoReservationProjection(160, 40), expoReservationProjection(160, 40, 40), expoReservationProjection(200, 0)] }, null, 2) + '\n');
    console.log('Draft profiles prepared only. Current production/source config and all active spending settings unchanged.');
  } else if (mode === '--seal-bundle') {
    const recorded = JSON.parse(readFileSync('tmp/guide-expo-proposal.json', 'utf8'));
    if (recorded.sourceHash !== sourceHash()) throw new Error();
    if (statSync('tmp/guide-expo-worker/public-guide.js').mtimeMs < statSync('tmp/guide-expo-proposal.json').mtimeMs) throw new Error();
    // Run the documented Wrangler dry-run to this exact path immediately first.
    const codeSha256 = digest(readFileSync('tmp/guide-expo-worker/public-guide.js'));
    writeFileSync('tmp/guide-expo-bundle.json', JSON.stringify({ sourceHash: sourceHash(), codeSha256,
      preparedOnly: true, approval: 'still_required' }, null, 2) + '\n');
    console.log(JSON.stringify({ codeSha256, preparedOnly: true }));
  } else if (mode === '--frontend-expo-on') {
    const path = 'src/guide-hosted-config.js';
    writeFileSync(path, setHostedGuideExpoActivation(readFileSync(path, 'utf8')));
    console.log('Local frontend request UI selected for expo. Nothing published; Worker unchanged.');
  } else if (/^--inspect-(off|verification|live)$/.test(mode) || mode === '--probe-off') {
    const phase = mode === '--probe-off' ? 'off' : mode.slice('--inspect-'.length);
    const seal = JSON.parse(readFileSync('tmp/guide-expo-bundle.json', 'utf8'));
    if (seal.sourceHash !== sourceHash()) throw new Error();
    for (const [name, profile] of Object.entries(proposal.profiles)) {
      if (JSON.stringify(JSON.parse(readFileSync(`worker/tmp/guide-expo-${name}.jsonc`, 'utf8'))) !== JSON.stringify(profile)) throw new Error();
    }
    const admin = createGuideCloudflareAdmin(GUIDE_CF_PRODUCTION_WORKER), state = await admin.inspect();
    requireGuideExpoState(state, proposal, phase, seal.codeSha256);
    if (mode === '--probe-off') {
      console.log(JSON.stringify(await probeDisabledGuideRoute()));
      const after = await admin.inspect(); requireGuideExpoState(after, proposal, phase, seal.codeSha256);
      if (state.activeVersions[0].version_id !== after.activeVersions[0].version_id || state.latestVersion !== after.latestVersion) throw new Error();
    }
    writeFileSync('tmp/guide-expo-current.json', JSON.stringify(state, null, 2) + '\n'); console.log(JSON.stringify(state));
  } else throw new Error();
} catch { console.error('Expo preparation/inspection stopped. Check proposal, current source seal, phase and account. Private output withheld.'); process.exitCode = 1; }
