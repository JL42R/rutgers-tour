import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { prepareGuideRelease } from '../worker/src/guide-release.js';

export async function writeGuideRelease(inputPath, outputPath) {
  const root = resolve(import.meta.dirname, '..');
  const output = resolve(outputPath);
  const within = relative(resolve(root, 'tmp'), output);
  if (!within || within.startsWith('..') || isAbsolute(within)) throw new TypeError('Release output must be a new folder under workspace tmp.');
  const raw = JSON.parse(await readFile(inputPath, 'utf8'));
  const release = prepareGuideRelease(raw);
  await mkdir(output, { recursive: false });
  const manifest = {};
  for (const [name, value] of [['approved.v1.json', release.knowledge], ['browser.v1.json', release.browser]]) {
    const text = JSON.stringify(value, null, 2) + '\n';
    await writeFile(resolve(output, name), text, { flag: 'wx' });
    manifest[name] = createHash('sha256').update(text).digest('hex');
  }
  await writeFile(resolve(output, 'release-summary.json'), JSON.stringify({ ...release.summary, sha256: manifest }, null, 2) + '\n', { flag: 'wx' });
  return release.summary;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 4) throw new Error();
    console.log(JSON.stringify(await writeGuideRelease(process.argv[2], process.argv[3])));
  } catch {
    console.error('Release not written. Supply a schema-valid, human-approved production corpus and a new workspace tmp output folder.');
    process.exitCode = 1;
  }
}
