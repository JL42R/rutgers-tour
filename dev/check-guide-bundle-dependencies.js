import assert from 'node:assert/strict';
import { build as viteBuild } from 'vite';
import { build as esbuild } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

// Inspect actual emitted browser modules and the bundled Worker import graph.
// These findings concern code inclusion, not proof that every dependency is safe.
if (process.argv.length !== 2) throw new Error('No arguments allowed.');
const vulnerablePackage = path => /node_modules\/(?:vite|postcss|nanoid|source-map-js|launch-editor)\//.test(path.replaceAll('\\', '/'));
let browserModules = [];
await viteBuild({ build: { outDir: 'tmp/guide-expo-site-audit' }, plugins: [{ name: 'guide-advisory-module-audit',
  generateBundle(options, bundle) { browserModules = Object.values(bundle).filter(v => v.type === 'chunk').flatMap(v => Object.keys(v.modules)); }
}] });
const worker = await esbuild({ entryPoints: ['worker/src/public-guide.js'], bundle: true, format: 'esm',
  platform: 'browser', write: false, metafile: true });
const report = { browserModuleCount: browserModules.length, workerModuleCount: Object.keys(worker.metafile.inputs).length,
  advisoryPackagesInBrowser: browserModules.filter(vulnerablePackage),
  advisoryPackagesInWorker: Object.keys(worker.metafile.inputs).filter(vulnerablePackage),
  conclusion: 'Development-tool advisory paths are absent from both deployed runtime bundles; build/dev exposure remains separate.' };
mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/guide-expo-bundle-audit.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report)); assert.equal(report.advisoryPackagesInBrowser.length + report.advisoryPackagesInWorker.length, 0);
