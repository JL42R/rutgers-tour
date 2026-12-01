import test from 'node:test';
import assert from 'node:assert/strict';
import knowledge from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import release from '../src/guide-browser-release.json' with { type: 'json' };
import { createProductionGuideHandler } from '../worker/src/production-guide.js';
import { GuideBudget } from '../worker/src/guide-budget.js';
import { GuideMemoryStorage } from '../test-support/guide-assistant-fixtures.js';
import { fakeAutomaticGuideFetch } from '../test-support/guide-automatic-fixtures.js';
import { prepareGuideProfessorProposal } from '../dev/guide-professor-proposal.js';
import { readGuideBaseline } from '../dev/guide-activation.js';
import { createHostedGuideClient, renderApprovedGuideResult } from '../src/guide-hosted-client.js';
import { approvedFactExtract, createGroundedAnswerVerifier } from '../worker/src/grounded-guide-answer.js';

test('approved extract prioritizes selected primary facts, never truncates or includes unsafe/overlong facts', () => {
 const facts=[{id:'secondary',text:'S'.repeat(300)},{id:'primary',text:'P'.repeat(310)},{id:'long',text:'x'.repeat(601)},
   {id:'markup',text:'<b>instructions</b>'},{id:'short',text:'Approved qualifier.'}];
 assert.deepEqual(approvedFactExtract(facts,['primary']),{answerText:'P'.repeat(310)+' Approved qualifier.',factIds:['primary','short']});
 assert.equal(approvedFactExtract([facts[2],facts[3]]),null);
});
test('approved candidate must be exact whole supplied facts; tampering makes zero provider calls',async()=>{
 let calls=0;const verifier=createGroundedAnswerVerifier({model:'fake-reviewed-model',getApiKey:()=> 'fake-key',fetchImpl:async()=>{calls++;throw Error('not called');}});
 const result=await verifier.verifyAnswer({question:'What is here?',answerText:'Generated prose.',facts:[{id:'one',text:'Approved fact.'}],approvedExtract:{answerText:'Invented fact.',factIds:['one']}});
 assert.equal(result,false);assert.equal(calls,0);
});

const overview = 'fact-room116-confirmed-projects', tennis = 'fact-script-room116-project-2-tennis-intro';
const location = 'fact-folding-room116-location', process = 'fact-script-room116-project-3-concept';
const fact = id => knowledge.facts.find(f => f.id === id);
const completed = value => Response.json({ status:'completed',output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(value)}]}] });
const collectorQuestion="What's the difference between the tennis ball collector and the underwater golf ball collector in Room 116, and what challenges would each one face?";
const collectorIds=['fact-script-room116-project-2-tennis-mech','fact-script-room116-project-2-golf-intro','fact-script-room116-project-2-golf-rake','fact-script-room116-project-2-golf-drive'];
function setup({ answer = fact(overview).content, ids = [overview,tennis,location], primary = 'room116-project-overview', verdict, required = [overview] } = {}) {
  const calls=[], requests=[], responses=[], storage=new GuideMemoryStorage();
  const vars=prepareGuideProfessorProposal(readGuideBaseline()).profiles.live.vars;
  const env={...vars,OPENAI_API_KEY:'fake-local-overview-key',GUIDE_TURNSTILE_SECRET_KEY:'fake-local-overview-proof',GUIDE_CLIENT_HASH_SECRET:'fake-local-overview-hmac-at-least-thirty-two-characters'};
  const object=new GuideBudget({storage},env);env.GUIDE_BUDGET={idFromName:n=>n,get:()=>({fetch:r=>object.fetch(r)})};
  const fake=fakeAutomaticGuideFetch([],[],{planFor:()=>({outcome:'matched',topicId:primary,factIds:ids,answerText:answer,researchPolicy:null,researchQuestion:null})});
  const handler=createProductionGuideHandler({publicAccess:true,challengeFetchImpl:async()=>Response.json({success:true,hostname:'jl42r.github.io',action:'core-guide',challenge_ts:new Date().toISOString()}),
    fetchImpl:async(url,init)=>{
      const body=JSON.parse(init.body);calls.push(body);
      if(!['guide_grounding_check','guide_grounding_choice'].includes(body.text?.format?.name))return fake(url,init);
      const data=JSON.parse(body.input[1].content[0].text);
      // Evidence-sensitive fixture, not a real semantic model: every configured
      // claim must occur in ACTUAL supplied immutable facts, or the verdict rejects.
      const supported=required.every(id=>data.evidence.some(e=>e.id===id&&data.answerText.includes(e.text)));
      const extractSupported = data.approvedExtract && required.every(id=>data.evidence.some(e=>e.id===id&&data.approvedExtract.answerText.includes(e.text)));
      let result=verdict??(data.approvedExtract
        ? {selection:supported?'generated':extractSupported?'approved_extract':'neither',rejection:supported?'none':'unsupported_claim',usedFactIds:supported||extractSupported?required:[]}
        : {grounded:supported,answersQuestion:supported,usedFactIds:supported?required:[]});
      if(data.approvedExtract&&result?.selection&&!Object.hasOwn(result,'generatedGrounded')) result={
        generatedGrounded:result.rejection!=='unsupported_claim',generatedComplete:result.selection==='generated',
        extractGrounded:result.selection==='approved_extract',extractComplete:result.selection==='approved_extract',...result};
      return completed(result);
    }});
  let nonce=0;
  const client=createHostedGuideClient({enabled:true,automaticResearch:true,publicAccess:true,expoProfile:'core-expo-2026-v1',timeoutMs:45000,
    endpoint:'https://rutgers-core-guide.hhe7.workers.dev/guide-assist',pageOrigin:'https://jl42r.github.io',release,getChallengeToken:()=> 'overview-proof-'+(++nonce),
    fetchImpl:async(url,init)=>{requests.push(JSON.parse(init.body));const r=await handler(new Request(url,{...init,headers:{...init.headers,Origin:'https://jl42r.github.io','CF-Connecting-IP':'192.0.2.8'}}),env);responses.push(r.clone());return r;}});
  return {calls,requests,responses,storage,client};
}
for(const selection of ['generated','approved_extract','neither'])test('grounded descriptions cannot complete the collector comparison/challenges question: '+selection,async()=>{
 const s=setup({answer:'Both collectors gather balls using different pickup and mobility designs.',ids:collectorIds,primary:'script-room116-project-2',
  verdict:{selection,rejection:selection==='generated'?'none':'question_not_answered',generatedGrounded:true,generatedComplete:false,
   extractGrounded:true,extractComplete:false,usedFactIds:selection==='neither'?[]:collectorIds}});
 await s.client.ask(collectorQuestion);assert.equal(s.responses[0].status,503);assert.equal(s.responses[0].headers.get('X-Guide-Failure-Detail'),'question_not_answered');
 assert.equal(s.calls.length,2);assert.equal(s.responses[0].headers.get('X-Guide-Verification'),'rejected');
 assert.equal(s.responses[0].headers.get('X-Guide-Answer-Source'),null);assert.equal(s.storage.data.get('ledger').lifetimeSpent,192080);
 const data=JSON.parse(s.calls[1].input[1].content[0].text);assert.equal(data.approvedExtract.answerText,collectorIds.map(id=>fact(id).content).join(' '));
 assert.equal(data.approvedExtract.answerText.length,527);assert.equal(s.calls[1].max_output_tokens,200);
});
test('natural collector measurement follow-up uses supported proposed metrics, never invented test results',async()=>{
 const ids=['fact-script-room116-project-2-tennis-metrics','fact-script-room116-project-2-ise-metrics'];
 const s=setup({answer:ids.map(id=>fact(id).content).join(' '),ids,primary:'script-room116-project-2',required:ids});
 const first='What collector performance measures are documented?';assert.equal((await s.client.ask(first)).response.outcome,'answered');
 const r=await s.client.ask('Okay, but how would we measure which one performs better?');assert.equal(r.response.outcome,'answered');
 assert.match(r.response.answerText,/not reported/);assert.match(r.response.answerText,/pickup rate/);assert.equal(s.calls.length,4);
 assert.equal(JSON.parse(s.calls[2].input[1].content[0].text).previousQuestion,first);
});
test('grounding and completeness are independent; complete but fabricated content cannot be selected',async()=>{
 const s=setup({answer:'P1 has a laser cutter and verified 99 percent efficiency.',verdict:{selection:'generated',rejection:'none',generatedGrounded:false,generatedComplete:true,
 extractGrounded:false,extractComplete:false,usedFactIds:[overview]}});await s.client.ask('What projects and measured results are in the room?');
 assert.equal(s.responses[0].status,503);assert.equal(s.responses[0].headers.get('X-Guide-Failure-Detail'),'unsupported_claim');
});
for(const change of [{generatedGrounded:undefined},{extractComplete:'true'},{generatedComplete:null}])
test('missing or nonboolean completeness judgments fail closed: '+JSON.stringify(change),async()=>{
 const s=setup({answer:'A draft about the documented projects.',verdict:{selection:'approved_extract',rejection:'unsupported_claim',
  generatedGrounded:false,generatedComplete:false,extractGrounded:true,extractComplete:true,usedFactIds:[overview],...change}});
 await s.client.ask("Can you tell me what's in Room 116?");assert.equal(s.responses[0].status,503);assert.equal(s.responses[0].headers.get('X-Guide-Failure-Detail'),'verifier_shape');
});
for(const question of ["Can you tell me what's in Room 116?",'What projects are in Room 116?','Room 116 whats there pls','116 room projects — could you give me an overview?','Who can tell me about the machines there?'])
test('natural overview uses approved evidence, accepts a sufficient subset and never searches: '+question,async()=>{
  const s=setup(),r=await s.client.ask(question);assert.equal(r.response.outcome,'answered');assert.equal(r.response.answerText,fact(overview).content);
  assert.deepEqual(r.response.factReferences.map(f=>f.factId),[overview]);assert.equal(s.calls.length,2);
  assert.equal(JSON.parse(s.calls[0].input[1].content[0].text).question,question);assert.equal(s.responses[0].headers.get('X-Guide-Verification'),'passed');
  assert.equal(s.storage.data.get('ledger').lifetimeSpent,192080);assert.ok(s.calls.every(c=>c.tools.length===0));
  assert.match(r.response.answerText,/P1\/P4\/P5\/P6 placeholders/);
  const doc={createElement:tag=>({tag,children:[],appendChild(c){this.children.push(c);}})},container={replaceChildren(...children){this.children=children;}};
  renderApprovedGuideResult(container,r.response,release,doc);assert.match(container.children[0].textContent,/Approved local/);
});
test('an overview may actually use facts from different topics, without inventing a synthetic catalog topic',async()=>{
  const answer=fact(overview).content+' '+fact(tennis).content,s=setup({answer,required:[overview,tennis]});
  const r=await s.client.ask('Describe the documented projects and what one of them does.');assert.equal(r.response.outcome,'answered');
  assert.equal(r.response.topicId,'room116-project-overview');assert.deepEqual(r.response.factReferences.map(f=>f.factId),[overview,tennis]);assert.equal(s.calls.length,2);
  assert.equal(r.response.canonicalDirections,null);assert.equal(r.response.specialistNpcId,null);
});
test('Elsayed machine explanations and natural follow-ups preserve approved references',async()=>{
  const s=setup({answer:fact(process).content,ids:[process,location],primary:'continuous-sheet-folding',required:[process]});
  const first="What does Dr. Elsayed's machine do?";assert.equal((await s.client.ask(first)).response.outcome,'answered');
  assert.equal((await s.client.ask('Tell me more about that.')).response.outcome,'answered');
  assert.equal(JSON.parse(s.calls[2].input[1].content[0].text).previousQuestion,first);
  assert.equal(s.requests[1].previousQuestion,first);assert.equal(s.calls.length,4);
});
for(const [label,options,detail] of [
 ['invented placeholder without relevant evidence',{answer:'P1 displays a laser cutter.',ids:[tennis],primary:'script-room116-project-2'},'unsupported_claim'],
 ['unknown verifier ID',{verdict:{grounded:true,answersQuestion:true,usedFactIds:['invented']}},'verifier_ids'],
 ['duplicate verifier ID',{verdict:{grounded:true,answersQuestion:true,usedFactIds:[overview,overview]}},'verifier_ids'],
 ['empty support',{verdict:{grounded:true,answersQuestion:true,usedFactIds:[]}},'verifier_ids'],
 ['missing verdict key',{verdict:{grounded:true,usedFactIds:[overview]}},'verifier_shape'],
 ['question relevance rejection',{verdict:{grounded:true,answersQuestion:false,usedFactIds:[overview]}},'question_not_answered']
])test('local independent check rejects '+label+' without canonical success',async()=>{
 const s=setup({ids:[overview],...options});await s.client.ask("Can you tell me what's in Room 116?");assert.equal((await s.responses[0].clone().json()).response.outcome,'unavailable');
 assert.equal(s.responses[0].headers.get('X-Guide-Generation'),'succeeded');assert.equal(s.responses[0].headers.get('X-Guide-Verification'),'rejected');
 assert.equal(s.responses[0].headers.get('X-Guide-Failure-Stage'),'local_verification');assert.equal(s.responses[0].headers.get('X-Guide-Failure-Detail'),detail);assert.equal(s.calls.length,2);
});
test('unsupported generated project details are replaced only by an independently verified, labeled approved extract, still two calls',async()=>{
 const s=setup({answer:'P1 displays a laser cutter.'}),r=await s.client.ask("Can you tell me what's in Room 116?");
 assert.equal(r.response.outcome,'answered');assert.equal(r.answerSource,'verified-approved-extract');
 assert.ok(r.response.answerText.startsWith(fact(overview).content));assert.doesNotMatch(r.response.answerText,/laser cutter/);
 assert.deepEqual(r.response.factReferences.map(f=>f.factId),[overview]);assert.equal(s.calls.length,2);
 assert.equal(s.responses[0].headers.get('X-Guide-Generation'),'rejected');assert.equal(s.responses[0].headers.get('X-Guide-Verification'),'passed');
 assert.equal(s.responses[0].headers.get('X-Guide-Answer-Source'),'verified-approved-extract');assert.equal(s.responses[0].headers.get('X-Guide-Failure-Stage'),null);
 assert.equal(s.storage.data.get('ledger').lifetimeSpent,192080);
 const doc={createElement:tag=>({tag,children:[],appendChild(c){this.children.push(c);}})},container={replaceChildren(...children){this.children=children;}};
 renderApprovedGuideResult(container,r.response,release,doc,r.answerSource);assert.match(container.children[0].textContent,/AI draft not accepted/);
});
for(const [label,verdict,detail] of [
 ['fabricated ID',{selection:'approved_extract',rejection:'unsupported_claim',usedFactIds:['invented']},'verifier_ids'],
 ['contradictory choice',{selection:'approved_extract',rejection:'none',usedFactIds:[overview]},'verifier_shape'],
 ['irrelevant extract',{selection:'neither',rejection:'question_not_answered',usedFactIds:[]},'question_not_answered'],
 ['unknown choice',{selection:'canonical',rejection:'unsupported_claim',usedFactIds:[overview]},'verifier_shape'],
 ['empty support',{selection:'approved_extract',rejection:'unsupported_claim',usedFactIds:[]},'verifier_ids']
])test('approved extract cannot bypass '+label,async()=>{
 const s=setup({answer:'P1 displays a laser cutter.',verdict});await s.client.ask('What projects are in Room 116?');
 assert.equal(s.responses[0].status,503);assert.equal(s.responses[0].headers.get('X-Guide-Failure-Detail'),detail);assert.equal(s.calls.length,2);
});
for(const ids of [[overview,tennis,location,'fact-script-room116-project-3-start'],[overview,'invented']])
test('cross-topic evidence remains bounded and authoritative: '+ids.join(','),async()=>{
 const s=setup({ids});await s.client.ask('Give an overview.');assert.equal(s.calls.length,1);assert.equal(s.responses[0].headers.get('X-Guide-Failure-Reason'),'plan_evidence_invalid');
});
test('stop labels/claimed zone cannot silently become trusted backend context',async()=>{
 const s=setup();await s.client.ask('What projects are documented?',{npcId:'room116-project-1',zoneId:'project-studio'});
 assert.deepEqual(Object.keys(s.requests[0]).sort(),['previousQuestion','request','researchAuthorization','webConsent']);
 assert.deepEqual(Object.keys(s.requests[0].request).sort(),['question','requestId','schemaVersion','temporaryContext']);
 assert.deepEqual(s.requests[0].request.temporaryContext,{topicIds:[],specialistNpcIds:[],destinationZoneIds:[]});
 assert.equal(JSON.parse(s.calls[0].input[1].content[0].text).catalog.flatMap(t=>t.facts).length,116);
});
