import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createGuideCloudflareAdmin, GUIDE_CF_PRODUCTION_WORKER } from './guide-cloudflare-admin.js';
import { prepareGuideActivation, requireGuideActivationState, setHostedGuideActivation, readGuideBaseline } from './guide-activation.js';
import { probeDisabledGuideRoute } from './guide-production-route.js';

// No deploy, push, paid transport, secret write, or ledger mutation exists here.
try {
  const mode = process.argv[2];
  if (process.argv.length !== 3) throw new Error();
  const baseline = readGuideBaseline();
  if (mode === '--prepare') {
    const profiles = prepareGuideActivation(baseline);
    mkdirSync('worker/tmp', { recursive: true });
    for (const [name, config] of Object.entries(profiles)) {
      writeFileSync(`worker/tmp/guide-production-${name}.jsonc`, JSON.stringify(config, null, 2) + '\n');
    }
    console.log('Prepared live and routed-off local profiles. Existing $1/day, $2 lifetime and 20 attempts retained. Nothing deployed.');
  } else if (mode === '--frontend-on' || mode === '--frontend-off') {
    const path = 'src/guide-hosted-config.js';
    writeFileSync(path, setHostedGuideActivation(readFileSync(path, 'utf8'), mode === '--frontend-on'));
    console.log('Changed only the local hosted request switch. Chat remains available. No push or publication.');
  } else if (mode === '--inspect-off' || mode === '--inspect-live' || mode === '--probe-off') {
    const admin = createGuideCloudflareAdmin(GUIDE_CF_PRODUCTION_WORKER);
    const state = await admin.inspect();
    requireGuideActivationState(state, baseline, mode === '--inspect-live');
    if (mode === '--probe-off') {
      const result = await probeDisabledGuideRoute();
      const after = await admin.inspect(); requireGuideActivationState(after, baseline, false);
      if (after.latestVersion !== state.latestVersion || after.activeVersions[0].version_id !== state.activeVersions[0].version_id) throw new Error();
      console.log(JSON.stringify(result));
    }
    mkdirSync('tmp', { recursive: true });
    writeFileSync('tmp/guide-activation-current.json', JSON.stringify(state, null, 2) + '\n');
    console.log(JSON.stringify(state));
  } else throw new Error();
} catch {
  console.error('Stopped: use --prepare, --frontend-on, --frontend-off, --inspect-off, --inspect-live or --probe-off. Check pinned production settings; private output withheld.');
  process.exitCode = 1;
}
