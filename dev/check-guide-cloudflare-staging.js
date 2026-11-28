import { createGuideCloudflareAdmin, requireDisabledGuideStaging, requireSecondSearchReady } from './guide-cloudflare-admin.js';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
try {
  const mode = process.argv[2];
  if (!['--inspect', '--inspect-second-ready', '--install-openai-secret', '--install-hash-secret'].includes(mode) || process.argv.length !== 3) throw new Error('Choose an explicit staging action.');
  const inspectOnly = mode === '--inspect' || mode === '--inspect-second-ready';
  if (!inspectOnly && execFileSync('git', ['branch', '--show-current'], { encoding: 'utf8' }).trim() !== 'codex/ai-live-development') throw new Error('Wrong branch.');
  const admin = createGuideCloudflareAdmin();
  let state = await admin.inspect(); requireDisabledGuideStaging(state);
  if (mode === '--inspect-second-ready') requireSecondSearchReady(state);
  if (!inspectOnly) {
    const key = mode === '--install-openai-secret' ? 'OPENAI_API_KEY' : 'GUIDE_CLIENT_HASH_SECRET';
    if (key === 'GUIDE_CLIENT_HASH_SECRET' && state.secretNames.includes(key)) {
      console.log('Existing client hash secret retained.');
    } else {
      const value = key === 'OPENAI_API_KEY' ? process.env.GUIDE_SECRET_UPLOAD_VALUE : randomBytes(32).toString('base64');
      if (typeof value !== 'string' || !/^[\x21-\x7e]{16,512}$/.test(value)) throw new Error('Missing private secret input.');
      const { runGuideWrangler } = await import('./guide-cloudflare-admin.js');
      runGuideWrangler(['secret', 'put', key, '--config', 'worker/wrangler.staging.jsonc', '--name', 'rutgers-core-guide-staging'], value + '\n');
      state = await admin.inspect(); requireDisabledGuideStaging(state);
      if (!state.secretNames.includes(key)) throw new Error('Secret name not confirmed.');
      console.log(key + ' installed; disabled staging reverified.');
    }
  }
  writeFileSync('tmp/guide-cloudflare-current.json', JSON.stringify(state, null, 2) + '\n');
  console.log(JSON.stringify({ ...state, vars: { GUIDE_ENABLED: state.vars.GUIDE_ENABLED,
    GUIDE_ENABLE_WEB_SEARCH: state.vars.GUIDE_ENABLE_WEB_SEARCH, GUIDE_RELEASE_KNOWLEDGE_VERSION: state.vars.GUIDE_RELEASE_KNOWLEDGE_VERSION } }));
} catch { console.error('Staging operation stopped. Verify the account, disabled current/latest version and requested secret input; no private data printed.'); process.exitCode = 1; }
