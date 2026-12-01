import {readFileSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';
import {prepareApprovedKnowledge} from '../worker/src/approved-knowledge.js';
import {createGuideRuntime} from '../worker/src/guide-runtime.js';
import {guideResearchPlan} from '../worker/src/guide-research-plan.js';
import {prepareGuideProfessorProposal} from '../dev/guide-professor-proposal.js';
import {readGuideBaseline} from '../dev/guide-activation.js';
import {fakeReleasedGuideFetch} from '../test-support/guide-production-fixtures.js';
const knowledge=JSON.parse(readFileSync('worker/knowledge/approved.v1.json'));
const profile=JSON.parse(readFileSync('worker/knowledge/approved.profile.v1.json'));
let source=readFileSync('src/guide-knowledge-retrieval.js','utf8').replace('const best = rankedTopics[0];',`globalThis.__trace={query,ranked:rankedTopics.slice(0,3).map(t=>({topicId:t.topicId,score:t.score,specificTerms:t.specificTerms,matchedSpecific:t.matchedSpecific,coverage:t.coverage,entries:t.entries.slice(0,3).map(e=>({factId:e.entry.factId,score:e.score,bm25:e.detail.contentScore}))}))};const best=rankedTopics[0];`).replace('const propertyGroundedTopic =',`globalThis.__trace.answerable=answerableEntries.map(e=>e.entry.factId);const propertyGroundedTopic =`);
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()+'/src',sourcefile:'trace-retriever.js'},bundle:true,format:'esm',platform:'node',write:false});
const {createApprovedKnowledgeRetriever}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const retriever=createApprovedKnowledgeRetriever(knowledge,{retrievalProfile:profile});
const prepared=prepareApprovedKnowledge(knowledge,{retrievalProfile:profile}),vars=prepareGuideProfessorProposal(readGuideBaseline()).profiles.live.vars;
const results=[];
for(const question of ['How does the folding machine in Room 116 operate?','How does the folding machine in Room 116 work?']){
 const raw=retriever.search(question), calls=[],diagnostics=[];
 const runtime=createGuideRuntime({knowledge,retrievalProfile:profile,model:vars.GUIDE_OPENAI_MODEL,searchModel:vars.GUIDE_SEARCH_OPENAI_MODEL,getApiKey:()=> 'fake-trace-key',fetchImpl:fakeReleasedGuideFetch(calls),answerMode:'grounded',allowedOrigins:['https://jl42r.github.io'],onProviderDiagnostic:x=>diagnostics.push(x),requestTimeoutMs:15000,maxOutputTokens:600,enableWebSearch:true});
 const input={schemaVersion:'1.1',requestId:'trace',question,temporaryContext:{topicIds:[],specialistNpcIds:[],destinationZoneIds:[]}};
 const response=await runtime.handleAssistantRequest(new Request('https://example.test/guide-assist',{method:'POST',headers:{Origin:'https://jl42r.github.io','Content-Type':'application/json'},body:JSON.stringify({request:input,webConsent:false})}));
 results.push({question,raw,scoring:globalThis.__trace,plan:guideResearchPlan(prepared,input),response:await response.json(),calls:calls.map(c=>({model:c.model,format:c.text?.format?.name})),diagnostics});
}
writeFileSync('tmp/guide-language-before.json',JSON.stringify(results,null,2));
for(const x of results) console.log(JSON.stringify(x));
