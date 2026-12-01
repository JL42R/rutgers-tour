import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { reliabilityTransport } from '../test-support/guide-reliability-fixtures.js';
import { prepareGuideProfessorProposal } from './guide-professor-proposal.js';
import { readGuideBaseline } from './guide-activation.js';
import { GUIDE_RESEARCH_AUTHORIZATION } from '../src/guide-research-authorization.js';

// Isolated native workerd + SQLite. ALL outbound traffic is handled locally.
if (process.argv.length !== 2) throw new Error('No arguments; fake transports only.');
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const root = fileURLToPath(new URL('../', import.meta.url)), path = root + 'tmp/research-reliability-native-' + Date.now(); mkdirSync(path, { recursive: true });
// The extra route exists ONLY in this local fixture bundle, never production.
const bundle = await build({ stdin: { resolveDir: root, sourcefile: 'local-source-probe.js', contents: `
import worker, {GuideBudget} from './worker/src/public-guide.js';
import {fetchResearchEvidence} from './worker/src/guide-research-evidence.js';
export {GuideBudget};
export default {async fetch(request,env,ctx){
 if(new URL(request.url).pathname!=='/__local_source_probe')return worker.fetch(request,env,ctx);
 const url='https://registrar.rutgers.edu/fixture/calendar';
 const body=Uint8Array.from(Array.from('<main>Public calendar'+String.fromCharCode(160)+'<table><tr><td>Spring semester begins January 17, 2034.</td></tr></table><p>Dates remain subject to official updates.</p></main>',c=>c.charCodeAt(0)));
 const evidence=await fetchResearchEvidence([{url}],async()=>new Response(body,{headers:{'Content-Type':'text/html'}}),undefined,{policy:'rutgers-official-v1',question:'Spring 2034 semester'});
 let invalidRejected=false;try{await fetchResearchEvidence([{url}],async()=>new Response(body,{headers:{'Content-Type':'text/html; charset=UTF-8'}}),undefined,{policy:'rutgers-official-v1'});}catch(e){invalidRejected=e.detail==='source_encoding';}
 return Response.json({evidence,invalidRejected});
}};` }, bundle: true, platform: 'browser', format: 'esm', write: false });
const a = 'https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/', b = 'https://www.nist.gov/reference';
const claim = 'Gaussian elements represent a captured scene reconstructed from photographs.';
const scenario = { claims: [{text:claim,url:a}], extraCitations:[b], documents:[{url:a,html:'<main>'+claim+'</main>'},{url:b,html:'<main>Unrelated navigation only, without evidence for the proposed engineering mechanism.</main>'}] };
const calls=[],sources=[],checks=[], transport=reliabilityTransport(scenario,calls,sources,checks);
let reject = false;
const runtime = new Miniflare(convertV4MiniflareOptions({ workers:[{ name:'research-reliability-native',modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-11-24',
  durableObjects:{GUIDE_BUDGET:{className:'GuideBudget',useSQLite:true}}, bindings:{...prepareGuideProfessorProposal(readGuideBaseline()).profiles.live.vars,
    OPENAI_API_KEY:'fake-native-reliability-key',GUIDE_TURNSTILE_SECRET_KEY:'fake-native-turnstile',GUIDE_CLIENT_HASH_SECRET:'fake-native-reliability-secret-at-least-thirty-two-characters'},
  outboundService:async request=>{
    if(request.url==='https://challenges.cloudflare.com/turnstile/v0/siteverify')return Response.json({success:true,hostname:'jl42r.github.io',action:'core-guide',challenge_ts:new Date().toISOString()});
    if(reject&&request.method==='GET')return new Response('<main>Unrelated navigation only. The proposed claim does not appear in this document.</main>',{headers:{'Content-Type':'text/html'}});
    return transport(request.url,{method:request.method,redirect:'manual',credentials:'omit',headers:Object.fromEntries(request.headers),...(request.method==='POST'?{body:await request.text()}:{})});
  }}],resourcePersistencePath:path,telemetry:{enabled:false} }));
const ask=proof=>runtime.dispatchFetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist',{method:'POST',headers:{Origin:'https://jl42r.github.io','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.9','X-Guide-Turnstile':proof},
 body:JSON.stringify({request:{schemaVersion:'1.1',requestId:proof,question:'How does Gausian splating turn photos into a 3D view?',temporaryContext:{topicIds:[],specialistNpcIds:[],destinationZoneIds:[]}},webConsent:true,researchAuthorization:GUIDE_RESEARCH_AUTHORIZATION,previousQuestion:null})});
try{
 const probe=await runtime.dispatchFetch('https://local.fixture/__local_source_probe');const source=await probe.json();assert.equal(source.invalidRejected,true);assert.match(source.evidence[0].excerpt,/Spring semester begins January 17, 2034/);
 const accepted=await ask('native-reliability-accepted'), result=await accepted.json();assert.equal(result.status,'answered');assert.equal(result.researchVerification,'retrieved-evidence-v1');assert.equal(result.researchGeneration,'evidence-first-v1');assert.deepEqual(result.citations.map(c=>c.url),[a]);assert.equal(accepted.headers.get('X-Guide-Provider-Calls'),'4');assert.equal(checks[0].externalEvidence.length,2);
 reject=true;const rejected=await ask('native-reliability-rejected');assert.equal((await rejected.json()).status,'unavailable');assert.equal(rejected.headers.get('X-Guide-Failure-Detail'),'irrelevant_evidence');assert.equal(rejected.headers.get('X-Guide-Provider-Calls'),'4');assert.equal(calls.length,8);
 console.log(JSON.stringify({passed:true,mode:'native_conditional_evidence_verifier_fake_transports',legacyHtmlDecoded:true,explicitCorruptionRejected:true,acceptedSubset:true,rejectedUnsupported:true,fakeProviderCalls:calls.length,realOpenAICalls:0}));
}finally{await runtime.dispose();}
