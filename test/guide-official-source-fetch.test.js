import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchResearchEvidence, GuideEvidenceFetchError } from '../worker/src/guide-research-evidence.js';
import { researchDocumentText, researchExcerpt } from '../worker/src/guide-evidence-text.js';
import { createProviderDiagnosticReporter } from '../worker/src/guide-provider-diagnostics.js';

const a='https://registrar.rutgers.edu/fixture/calendar',b='https://scheduling.rutgers.edu/fixture/policy';
const options={policy:'rutgers-official-v1',question:'When does the Spring 2034 semester begin?'};
const text='FIRST DAY OF CLASSES (Add/Drop period begins) January 17, 2034';
const html='<html><head><title>Calendar</title></head><body><h2>Spring 2034 calendar</h2><table>'+
 Array.from({length:35},(_,i)=>'<tr><td>Other registration event '+i+'</td><td>January 2034</td></tr>').slice(0,16).join('')+
 '<tr><td>'+text.split(' January')[0]+'</td><td>January 17, 2034</td></tr></table><p>Public policy information.</p></body></html>';
const legacy=value=>Uint8Array.from(Buffer.from(value.replace('Calendar','Calendar\u00a0'), 'latin1'));
const read=(fetchImpl,settings={})=>fetchResearchEvidence([{url:a}],fetchImpl,undefined,{...options,...settings});
const failure=detail=>error=>error instanceof GuideEvidenceFetchError&&error.detail===detail&&!error.message.includes('private');

test('undeclared legacy HTML and whole table rows yield the actual event/date inside the unchanged byte budget',async()=>{
 const result=await read(async()=>new Response(legacy(html),{headers:{'Content-Type':'text/html'}}));
 assert.equal(result[0].url,a);assert.ok(result[0].excerpt.includes(text));assert.ok(Buffer.byteLength(result[0].excerpt)<=2000);
 assert.ok(!result[0].excerpt.includes('\ufffd'));assert.match(researchDocumentText(html,{paragraphs:true}),/\nFIRST DAY OF CLASSES/);
});
for(const [type,head] of [
 ['text/html; charset=windows-1252',''],['text/html; charset=iso-8859-1',''],
 ['text/html','<meta charset="windows-1252">'],['text/html','<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">']
])test('explicit supported legacy encoding: '+type+' '+head,async()=>{
 const body=legacy('<head>'+head+'</head><main>'+text+' A public registration calendar.</main>');
 assert.ok((await read(async()=>new Response(body,{headers:{'Content-Type':type}})))[0].excerpt.includes(text));
});
for(const [type,head] of [['text/html; charset=UTF-8',''],['text/html','<meta charset="utf-8">'],
 ['text/plain',''],['text/html; charset=utf-8','<meta charset="windows-1252">'],['text/html; charset=utf-16','']])
test('explicit invalid UTF-8, plain text and unsupported encodings fail closed: '+type+' '+head,async()=>{
 await assert.rejects(read(async()=>new Response(legacy('<head>'+head+'</head><main>'+text+' Calendar\u00a0text.</main>'),{headers:{'Content-Type':type}})),failure('source_encoding'));
});
test('valid undeclared UTF-8 stays UTF-8; comments/scripts cannot supply a fake encoding declaration',async()=>{
 const body='<!-- <meta charset="utf-16"> --><script>"<meta charset=windows-1252>"</script><main>Universit\u00e9 policy: '+text+'</main>';
 const e=await read(async()=>new Response(body,{headers:{'Content-Type':'text/html'}}));assert.match(e[0].excerpt,/Universit\u00e9/);assert.doesNotMatch(e[0].excerpt,/meta|script/);
});
test('different official policy rows are retrieved without calendar-specific answer rules',async()=>{
 const body='<main><table>'+Array.from({length:40},(_,i)=>'<tr><td>Policy topic '+i+'</td><td>Consult the current published requirements.</td></tr>').join('')+
 '<tr><td>Application eligibility</td><td>Applicants must submit the official form before review.</td></tr></table></main>';
 const e=await read(async()=>new Response(body,{headers:{'Content-Type':'text/html'}}),{question:'What is the application eligibility requirement?'});
 assert.match(e[0].excerpt,/Application eligibility Applicants must submit the official form before review/);assert.ok(Buffer.byteLength(e[0].excerpt)<=2000);
});
for(const status of [301,302,303,307,308,403,404,429,503])test('HTTP '+status+' remains rejected without following Location',async()=>{
 let calls=0;await assert.rejects(read(async(url,init)=>{calls++;assert.equal(url,a);assert.equal(init.redirect,'manual');assert.equal(init.credentials,'omit');
 assert.equal(init.headers.Authorization,undefined);return new Response('private source output',{status,headers:{Location:'https://127.0.0.1/secret'}});}),failure(status<400?'source_redirect':'source_http_status'));assert.equal(calls,1);
});
for(const type of ['application/pdf','application/json','image/png',''])test('non-readable MIME remains rejected: '+type,async()=>{
 await assert.rejects(read(async()=>new Response('private binary source',{headers:{'Content-Type':type}})),failure('source_content_type'));
});
test('unknown/non-HTTPS/lookalike/private URLs make zero requests',async()=>{
 let calls=0;for(const url of ['http://rutgers.edu/calendar','https://rutgers.edu.attacker.test/','https://127.0.0.1/','https://rutgers.edu@attacker.test/'])
 await assert.rejects(fetchResearchEvidence([{url}],async()=>{calls++;},undefined,options),failure('source_url'));assert.equal(calls,0);
});
test('empty and short sources are classified without disclosing source contents',async()=>{
 for(const body of [null,'short'])await assert.rejects(read(async()=>new Response(body,{headers:{'Content-Type':'text/html'}})),failure('source_text_short'));
 await assert.rejects(read(async()=>{throw Error('private source hostname and credentials');}),failure('source_network'));
});
test('cancellation prevents source I/O; a noncooperative source cannot defeat the five-second deadline',async()=>{
 const abort=new AbortController();abort.abort();let calls=0;
 await assert.rejects(fetchResearchEvidence([{url:a}],async()=>{calls++;},abort.signal,options),failure('source_cancelled'));assert.equal(calls,0);
 await assert.rejects(read(()=>new Promise(()=>{})),failure('source_timeout'));
});
test('partial source failure preserves exact IDs/URLs; all-failed details are bounded enums',async()=>{
 const fetchImpl=async url=>url===a?new Response('blocked',{status:403}):new Response('<main>'+text+' Official calendar content.</main>',{headers:{'Content-Type':'text/html'}});
 const e=await fetchResearchEvidence([{url:a},{url:b}],fetchImpl,undefined,{...options,allowPartial:true});assert.deepEqual(e.map(({id,url})=>({id,url})),[{id:'external-1',url:b}]);
 await assert.rejects(fetchResearchEvidence([{url:a},{url:b}],async url=>url===a?new Response('',{status:403}):new Response('',{status:302}),undefined,{...options,allowPartial:true}),failure('source_all_failed'));
 const logs=[];const report=createProviderDiagnosticReporter(r=>logs.push(r));report({operation:'source_fetch',category:'source_unavailable',detail:'source_encoding'});
 report({operation:'source_fetch',category:'source_unavailable',detail:'private-source-output'});assert.equal(logs[0].detail,'source_encoding');assert.equal(logs[1].detail,undefined);
});
