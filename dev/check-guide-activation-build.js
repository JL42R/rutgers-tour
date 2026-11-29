import { build } from 'vite';
import { setHostedGuideExpoActivation } from './guide-expo-proposal.js';

// Verify the future enabled Pages bundle without modifying the tracked switch.
if (process.argv.length !== 2) throw new Error('No arguments allowed.');
await build({ build: { outDir: 'tmp/guide-activation-site-on' }, plugins: [{
  name: 'local-activation-build-check', enforce: 'pre',
  transform(code, id) {
    if (id.replaceAll('\\', '/').endsWith('/src/guide-hosted-config.js')) return setHostedGuideExpoActivation(code);
  }
}] });
console.log('Enabled Pages bundle built locally; tracked frontend switch unchanged. No publication or network requests.');
