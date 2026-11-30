import { fetchResearchEvidence } from '../worker/src/guide-research-evidence.js';

// Public document GETs only, no OpenAI endpoint, API key, Worker or paid transport.
if (process.argv.length !== 3 || process.argv[2] !== '--public-http') throw new Error('Use --public-http for the three bounded public source probes.');
const results = [];
for (const url of ['https://www.nist.gov/additive-manufacturing',
  'https://help.prusa3d.com/category/material-guide_220',
  'https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/']) {
  try {
    const [source] = await fetchResearchEvidence([{ url }], fetch);
    results.push({ url, readable: true, evidenceBytes: new TextEncoder().encode(source.excerpt).length });
  } catch { results.push({ url, readable: false, reason: 'timeout_redirect_or_unreadable_bounded_evidence' }); }
}
console.log(JSON.stringify({ mode: 'unpaid_public_document_probe', results, openAICalls: 0 }));
if (results.some(r => !r.readable)) process.exitCode = 1;
