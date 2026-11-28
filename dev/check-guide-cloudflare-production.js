import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createGuideCloudflareAdmin, GUIDE_CF_PRODUCTION_WORKER, requireDisabledGuideProduction, runGuideWrangler } from './guide-cloudflare-admin.js';
import { installGuideProductionSecret, requireDisabledProductionConfig } from './guide-production-secrets.js';
import { prepareGuideProductionRoute, requireGuideProductionRouteConfig, requireGuideProductionRouteState, probeDisabledGuideRoute, GUIDE_ROUTE_CONFIG } from './guide-production-route.js';
import { GuideHostedCheckError } from './guide-hosted-diagnostics.js';
const privateInput = process.env.GUIDE_PRODUCTION_SECRET_INPUT;
delete process.env.GUIDE_PRODUCTION_SECRET_INPUT;
try {
  const mode = process.argv[2], name = process.argv[3];
  const localModes = ['--check-config', '--prepare-route', '--check-route-config'];
  if (!((['--inspect', '--inspect-route', '--inspect-route-ready', '--probe-disabled-route', ...localModes].includes(mode) && process.argv.length === 3) || (mode === '--install-secret' && process.argv.length === 4))) throw new Error();
  if (['--install-secret', '--prepare-route'].includes(mode) && execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim() !== 'codex/ai-guide-launch-integration') throw new Error();
  const baseline = JSON.parse(readFileSync('worker/wrangler.jsonc', 'utf8'));
  if (mode !== '--inspect' && mode !== '--inspect-route' && mode !== '--probe-disabled-route') requireDisabledProductionConfig(baseline);
  if (mode === '--check-config') {
    console.log('Production baseline verified: intended account/Worker, paid off, routing/previews off, no plaintext secrets. No remote requests.');
  } else if (mode === '--prepare-route' || mode === '--check-route-config') {
    if (mode === '--prepare-route') {
      mkdirSync('worker/tmp', { recursive: true }); writeFileSync(GUIDE_ROUTE_CONFIG, JSON.stringify(prepareGuideProductionRoute(baseline), null, 2) + '\n');
    }
    requireGuideProductionRouteConfig(JSON.parse(readFileSync(GUIDE_ROUTE_CONFIG, 'utf8')), baseline);
    console.log(JSON.stringify({ routeConfig: GUIDE_ROUTE_CONFIG, routeEnabled: true, guideEnabled: false, webSearchEnabled: false, previewsEnabled: false, deployed: false }));
  } else {
    const admin = createGuideCloudflareAdmin(GUIDE_CF_PRODUCTION_WORKER);
    if (mode === '--install-secret') {
      const result = await installGuideProductionSecret({ name, input: privateInput, inspect: () => admin.inspect(),
        put: (secretName, value) => runGuideWrangler(['secret', 'put', secretName, '--config', 'worker/wrangler.jsonc', '--name', GUIDE_CF_PRODUCTION_WORKER], value + '\n') });
      console.log(JSON.stringify(result));
    }
    const state = await admin.inspect();
    if (['--inspect-route', '--inspect-route-ready', '--probe-disabled-route'].includes(mode)) requireGuideProductionRouteState(state, mode !== '--inspect-route-ready');
    else requireDisabledGuideProduction(state);
    if (mode === '--probe-disabled-route') {
      const result = await probeDisabledGuideRoute();
      const after = await admin.inspect(); requireGuideProductionRouteState(after);
      if (after.deployedCodeSha256 !== state.deployedCodeSha256 || after.latestVersion !== state.latestVersion) throw new Error();
      mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/guide-production-connectivity-' + Date.now() + '.json', JSON.stringify(result, null, 2) + '\n');
      console.log(JSON.stringify(result));
    }
    mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/guide-production-current.json', JSON.stringify(state, null, 2) + '\n');
    console.log(JSON.stringify(state));
  }
} catch (error) {
  if (error instanceof GuideHostedCheckError) {
    const record = { status: 'failed', mode: 'disabled_public_http_probe', diagnostic: error.diagnostic };
    try { mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/guide-production-connectivity-failed-' + Date.now() + '.json', JSON.stringify(record, null, 2)); } catch {}
    console.error(JSON.stringify(record));
  }
  console.error('Production operation stopped. Verify the requested route state, paid flags off, current/latest deployment, secrets and original namespace. No private input/output printed.');
  process.exitCode = 1;
}
