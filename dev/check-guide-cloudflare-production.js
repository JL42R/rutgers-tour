import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createGuideCloudflareAdmin, GUIDE_CF_PRODUCTION_WORKER, requireDisabledGuideProduction, runGuideWrangler } from './guide-cloudflare-admin.js';
import { installGuideProductionSecret, requireDisabledProductionConfig } from './guide-production-secrets.js';
const privateInput = process.env.GUIDE_PRODUCTION_SECRET_INPUT;
delete process.env.GUIDE_PRODUCTION_SECRET_INPUT;
try {
  const mode = process.argv[2], name = process.argv[3];
  if (!((['--inspect', '--check-config'].includes(mode) && process.argv.length === 3) || (mode === '--install-secret' && process.argv.length === 4))) throw new Error();
  if (mode === '--install-secret' && execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim() !== 'codex/ai-guide-launch-integration') throw new Error();
  if (mode !== '--inspect') requireDisabledProductionConfig(JSON.parse(readFileSync('worker/wrangler.jsonc', 'utf8')));
  if (mode === '--check-config') {
    console.log('Production baseline verified: intended account/Worker, paid off, routing/previews off, no plaintext secrets. No remote requests.');
  } else {
    const admin = createGuideCloudflareAdmin(GUIDE_CF_PRODUCTION_WORKER);
    if (mode === '--install-secret') {
      const result = await installGuideProductionSecret({ name, input: privateInput, inspect: () => admin.inspect(),
        put: (secretName, value) => runGuideWrangler(['secret', 'put', secretName, '--config', 'worker/wrangler.jsonc', '--name', GUIDE_CF_PRODUCTION_WORKER], value + '\n') });
      console.log(JSON.stringify(result));
    }
    const state = await admin.inspect(); requireDisabledGuideProduction(state);
    mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/guide-production-current.json', JSON.stringify(state, null, 2) + '\n');
    console.log(JSON.stringify(state));
  }
} catch {
  console.error('Production operation stopped. Require an existing disabled/unrouted current/latest deployment, separate namespace and valid private input. No private input/output printed.');
  process.exitCode = 1;
}
