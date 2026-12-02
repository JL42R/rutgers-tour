import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { resolve, sep } from 'node:path';
import release from '../worker/knowledge/approved.v1.json' with { type: 'json' };
import { fakeTechnicalGuideFetch } from '../test-support/guide-technical-fixtures.js';
import { fakeAutomaticGuideFetch } from '../test-support/guide-automatic-fixtures.js';
import { prepareGuideProfessorProposal } from './guide-professor-proposal.js';
import { readGuideBaseline, setHostedGuideActivation } from './guide-activation.js';

// Real Chromium CORS and actual NPC dialogue; ALL network/provider/challenge I/O mocked.
const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv.length > 3 || (process.argv[2] && !['--disabled', '--tour', '--offline', '--offline-touch', '--technical', '--automatic'].includes(process.argv[2]))) throw new Error('Unknown browser regression mode.');
const automatic = process.argv[2] === '--automatic';
const technical = process.argv[2] === '--technical' || automatic;
const technicalTransport = automatic ? fakeAutomaticGuideFetch([], [], { planFor: data => {
  // Deliberately unsupported draft: exercise the independently checked extract
  // and its visible/narrated classification in actual Chromium, never live AI.
  if (data.question !== 'What is the folding machine?') return null;
  return { outcome: 'matched', topicId: 'continuous-sheet-folding', factIds: ['fact-script-room116-project-3-process'],
    answerText: 'This exhibit includes a laser cutter.', researchPolicy: null, researchQuestion: null };
} }) : fakeTechnicalGuideFetch();
const disabled = process.argv[2] === '--disabled';
const offline = ['--offline', '--offline-touch'].includes(process.argv[2]);
const touch = process.argv[2] === '--offline-touch';
const tour = process.argv[2] === '--tour' || offline;
// Offline preview intentionally requires the hosted switch off. Supply that
// development fixture only to these in-memory bundles; never edit tracked config.
const fixturePlugins = [{ name: 'hosted-config-test-fixture', setup(builder) {
  builder.onLoad({ filter: /[\\/]guide-hosted-config\.js$/ }, async args => {
    let contents = await readFile(args.path, 'utf8');
    if (!automatic) contents = contents.replace('automaticResearch: true', 'automaticResearch: false');
    if (offline) contents = setHostedGuideActivation(contents, false);
    return { contents, loader: 'js' };
  });
} }];
const browserOrigin = offline ? 'http://127.0.0.1:5173' : 'https://jl42r.github.io';
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const output = fileURLToPath(new URL('../tmp/public-browser-' + Date.now() + '/', import.meta.url));
await mkdir(output, { recursive: true });
const worker = await build({ entryPoints: [root + '/worker/src/public-guide.js'], bundle: true, format: 'esm', platform: 'browser', write: false });
const counts = { preflights: 0, posts: 0, provider: 0, siteverify: 0, source: 0 };
console.log('Preparing local mock Worker.');
const runtime = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'public-local-browser', modules: true,
  script: worker.outputFiles[0].text, compatibilityDate: '2026-11-24',
  durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } },
  bindings: { GUIDE_ENABLED: disabled ? '0' : '1', GUIDE_ENABLE_WEB_SEARCH: disabled ? '0' : '1', GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_ANSWER_MODE: 'grounded',
    GUIDE_RELEASE_KNOWLEDGE_VERSION: release.knowledgeVersion, GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17',
    OPENAI_API_KEY: 'fake-browser-provider-key', GUIDE_CLIENT_HASH_SECRET: 'fake-browser-hmac-at-least-thirty-two-characters',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-browser-turnstile-secret', GUIDE_DAILY_BUDGET_MICRO_USD: '1000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '20', GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000',
    ...(technical ? prepareGuideProfessorProposal(readGuideBaseline()).profiles.live.vars : {}) },
  outboundService: async request => {
    if (request.url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      counts.siteverify++;
      return new Response(JSON.stringify({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }));
    }
    if (technical) {
      request.url === 'https://api.openai.com/v1/responses' ? counts.provider++ : counts.source++;
      const text = request.method === 'POST' ? await request.text() : null;
      if (automatic && text && JSON.parse(text).text?.format?.name === 'guide_grounding_choice') {
        const data = JSON.parse(JSON.parse(text).input[1].content[0].text);
        return Response.json({ status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text',
          text: JSON.stringify({ selection: 'approved_extract', rejection: 'unsupported_claim', generatedGrounded: false, generatedComplete: false,
            extractGrounded: true, extractComplete: true, usedFactIds: data.approvedExtract.factIds }) }] }] });
      }
      return technicalTransport(request.url, { method: request.method, redirect: 'manual', credentials: 'omit',
        headers: Object.fromEntries(request.headers), ...(text !== null ? { body: text } : {}) });
    }
    assert.equal(request.url, 'https://api.openai.com/v1/responses'); counts.provider++;
    const body = await request.json(); let output;
    if (body.tools) {
      const url = 'https://scheduling.rutgers.edu/academic-calendar/?utm_source=openai';
      const text = 'Mocked browser regression: semester begins **Tuesday, January 19, 2027**. ([calendar](' + url + '))';
      const citation = { type: 'url_citation', title: 'Rutgers academic calendar', url, start_index: 0, end_index: text.length };
      output = [{ type: 'web_search_call', status: 'completed', action: { type: 'search', sources: [{ type: 'url', url }] } },
        { type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [citation, citation] }] }];
    } else {
      const verify = body.text.format.name === 'guide_grounding_check';
      const text = body.input[1].content[0].text;
      const data = JSON.parse(verify ? text : text.slice('Use this JSON data only:\n'.length));
      const answer = verify ? { grounded: true, answersQuestion: true, usedFactIds: data.evidence.map(f => f.id) }
        : { supported: true, topicId: data.topicId, usedFactIds: data.allowedFactIds, answerText: data.approvedFacts.map(f => f.text).join(' ') };
      output = [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(answer) }] }];
    }
    return new Response(JSON.stringify({ status: 'completed', output }));
  }
}], telemetry: { enabled: false } }));
const browserCode = `
import {Dialogue} from './src/dialogue.js';
import {createHostedHallwayQuestionProvider} from './src/guide-hallway-hosted.js';
import release from './src/guide-browser-release.json';
import {HOSTED_GUIDE_CONFIG} from './src/guide-hosted-config.js';
window.browserCheck = (async () => {
  if (!${tour}) document.querySelectorAll('body > *').forEach(el=>{if(!['dialogue','app'].includes(el.id)&&el.tagName!=='SCRIPT')el.remove();});
  if (${disabled}) {
    const statuses=[],codes=[];
    for(const proof of [null,'invalid-browser-disabled-proof','invalid-browser-disabled-proof']) {
      const response=await fetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist',{method:'POST',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json',...(proof?{'X-Guide-Turnstile':proof}:{})},body:'{}'});
      const value=await response.json();statuses.push(response.status);codes.push(value.error?.code);
    }
    window.searchReady=true;await new Promise(resolve=>window.resumeChecks=resolve);
    return {origin:location.origin,statuses,codes,turnstileValidation:'not_reached_while_disabled'};
  }
  let n=0; const widgets=new Map();
  if (!${offline}) window.turnstile={render(host,options){const b=document.createElement('button');b.type='button';b.textContent='Verify test visitor';
    if(options.sitekey!=='0x4AAAAAAGXS6jAv0DS_GRS-'||options.action!=='core-guide')throw new Error('Configured public widget mismatch');
    b.onclick=()=>options.callback('fake-browser-proof-'+(++n));host.appendChild(b);const frame=document.createElement('iframe');frame.title='Mock visitor check';host.appendChild(frame);widgets.set(n,b);return n;},remove(id){widgets.get(id)?.remove();}};
  let tourResult=null;
  if (${tour}) {
    for(let i=0;i<500;i++){const t=window.__tourIntegrationCheck;if(t?.zones.current&&t.dialogue.isOpen)break;
      if(i===499)throw new Error('Combined tour did not load');await new Promise(r=>setTimeout(r,100));}
    const t=window.__tourIntegrationCheck;
    if(!t.dialogue.tourQuestionProvider||(${offline}&&HOSTED_GUIDE_CONFIG.enabled!==false))throw new Error('Guide registration or offline fixture changed');
    if(t.zones.current.id!=='hallway')throw new Error('Wrong initial zone');
    await new Promise(r=>setTimeout(r,800));
    const renderCalls=t.renderer.info.render.calls;t.renderer.setAnimationLoop(null);
    if(!renderCalls||!t.hasSplatMesh())throw new Error('Real splat/WebGL rendering unavailable');
    let welcomeNodes=0;
    while(t.dialogue.isOpen){
      if(welcomeNodes++>15)throw new Error('Welcome did not reach a scripted ending');
      const node=t.dialogue.data.nodes[t.dialogue.currentNodeId],buttons=[...t.dialogue.choicesEl.children];
      if(node.next)buttons.find(b=>b.textContent==='Continue').click();
      else if(node.choices?.length){const choice=node.choices.find(c=>c.next==='goodbye')??node.choices[0];const button=buttons.find(b=>b.textContent.endsWith(choice.label));if(!button)throw new Error('Scripted welcome choice missing');button.click();}
      else buttons.find(b=>/close/i.test(b.textContent)).click();
    }
    await new Promise(r=>setTimeout(r,20));
    if(t.roomNavigation.isOpen||t.roomNavigation.route?.destination?.id!=='printing-room')throw new Error('Welcome lost approved automatic room guidance');
    document.getElementById('room-select-open').click();
    if(!t.roomNavigation.isOpen)throw new Error('Room selector did not open on request');document.getElementById('room-explore').click();
    const loadedZones=['hallway'];
    for(const zone of (${offline}?[]:['printing-room','hallway','project-studio','hallway'])){
      await t.switchZone(zone);if(t.zones.current.id!==zone||!t.hasSplatMesh())throw new Error('Real zone asset load failed');
      t.renderer.render(t.scene,t.camera);loadedZones.push(zone);
    }
    // Spark sorts asynchronously. Let the final zone settle before the screenshot;
    // one render immediately after switching only shows the non-splat scene objects.
    for(let i=0;i<8;i++){await t.spark.update({scene:t.scene,camera:t.camera});t.renderer.render(t.scene,t.camera);await new Promise(r=>setTimeout(r,100));}
    if(!(t.spark.activeSplats>0))throw new Error('Asynchronous splat rendering did not settle');
    const scripts=[];let nodes=0;
    for(const zone of t.zones.config.zones)for(const npc of zone.npcs??[]){
      await t.dialogue.start(npc);if(t.controls.enabled)throw new Error('Movement must pause during dialogue');
      if(!t.dialogue.activeQuestionProvider||!t.dialogue.choicesEl.textContent.includes('Ask the CORE Guide'))throw new Error('Configured NPC is missing the Guide option');
      for(const [id,node]of Object.entries(t.dialogue.data.nodes)){t.dialogue.showNode(id);nodes++;
        const text=node.touchText&&document.body.hasAttribute('data-touch-navigation')?node.touchText:node.text;
        if(t.dialogue.textEl.textContent!==text)throw new Error('Scripted text changed');}
      scripts.push(npc.id);t.dialogue.close();if(!t.controls.enabled)throw new Error('Movement did not resume');
    }
    if(scripts.length!==12)throw new Error('Active NPC inventory changed');
    tourResult={webglDrawCalls:renderCalls,activeSplats:t.spark.activeSplats,zone:t.zones.current.id,loadedZones,realSplatLoaded:true,npcIds:scripts,scriptedNodes:nodes,welcomeNodes,
      publishedAiSwitchEnabled:HOSTED_GUIDE_CONFIG.enabled,roomSelectorPassed:true,softwareWebgl:true};
    window.searchReady=true;window.tourScreenshotReady=true;await new Promise(resolve=>window.resumeTourChecks=resolve);
    // All enabled requests/challenges remain intercepted by the fake transports.
    t.dialogue.completedNpcIds.delete('hallway-guide');
    // Enter through the real NPCManager, not a manually registered provider.
    const npc=t.zones.current.npcs.find(n=>n.id==='hallway-guide');
    t.camera.position.set(npc.position[0],1.65,npc.position[2]+1);
    t.controls.yaw=0;t.controls.pitch=Math.atan2((npc.position[1]??1.6)-1.65,1);
    t.npcs.update(t.camera.position,t.controls.yaw,t.controls.pitch);
    if(t.npcs.interactionTarget?.data.id!=='hallway-guide')throw new Error('Guide cannot be targeted');
    if(${touch}) document.getElementById('touch-talk').click();
    else document.dispatchEvent(new KeyboardEvent('keydown',{key:'e',code:'KeyE',bubbles:true}));
    for(let i=0;!t.dialogue.isOpen;i++){if(i>100)throw new Error('NPC interaction did not open');await new Promise(r=>setTimeout(r,20));}
    const entry=[...t.dialogue.choicesEl.children].find(b=>b.textContent.includes('Ask the CORE Guide'));
    if(!entry)throw new Error('Actual registered Guide has no immediate Ask button');
    entry.click();
    if(!t.dialogue.aiMode||!document.getElementById('dlg-ai-question'))throw new Error('Chat form did not open');
    if(${offline}) {
      if(window.turnstile)throw new Error('Offline mode loaded a visitor SDK');
      const results=[];
      for(const [i,question]of ['What is the folding machine?','Tell me more','What is industrial and systems engineering?'].entries()){
        if(i)t.dialogue.choicesEl.firstElementChild.click();
        const input=document.getElementById('dlg-ai-question');
        if(!input||input.disabled)throw new Error('Offline input unavailable');input.focus();
        window.chatInputPhase=i+1;
        for(let j=0;t.dialogue.aiMode&&t.dialogue.choicesEl.querySelector('form');j++){
          if(j>200)throw new Error('Typed question not submitted');await new Promise(r=>setTimeout(r,20));}
        for(let j=0;t.dialogue.aiSubmitting;j++){if(j>200)throw new Error('Offline answer did not finish');await new Promise(r=>setTimeout(r,20));}
        const text=t.dialogue.textEl.textContent,links=[...t.dialogue.textEl.querySelectorAll('a')].map(a=>({url:a.href,rel:a.rel}));
        if(!text.includes('LOCAL OFFLINE PREVIEW'))throw new Error('Offline answer has no mode label');
        if(i<2&&!text.includes('flat sheet'))throw new Error('Offline follow-up lost approved context');
        if(i===2&&!links.length)throw new Error('Approved official source not clickable');
        results.push({question,text,links});
      }
      window.searchReady=true;await new Promise(resolve=>window.resumeChecks=resolve);
      if(${touch})document.getElementById('dlg-touch-close').click();
      else document.dispatchEvent(new KeyboardEvent('keydown',{key:'3',code:'Digit3',bubbles:true}));
      if(t.dialogue.isOpen||!t.controls.enabled)throw new Error('Navigation did not resume');
      const before=t.camera.position.clone();t.controls.keys.add('KeyW');t.controls.update(.1,t.zones.getCollisionBoxes(),t.zones.current);t.controls.keys.delete('KeyW');
      if(before.distanceTo(t.camera.position)===0)throw new Error('Movement did not resume after chat');
      return {origin:location.origin,offline:true,touch:${touch},results,closed:true,navigationResumed:true,tour:tourResult};
    }
    const form=t.dialogue.choicesEl.firstElementChild;
    if(HOSTED_GUIDE_CONFIG.enabled){
      const ask=form.querySelector('button[type=submit]');
      if(!ask.disabled)throw new Error('Actual public entry skipped challenge');
      await new Promise(r=>setTimeout(r,20));
      [...form.querySelectorAll('button')].find(b=>b.textContent==='Verify test visitor').click();
      if(ask.disabled)throw new Error('Actual public entry failed fresh challenge');
      tourResult.registeredChatChallengeStatePassed=true;
    }else{
      form.querySelector('input').value='What is the folding machine?';form.requestSubmit();
      for(let i=0;t.dialogue.aiSubmitting;i++){if(i>100)throw new Error('Disabled message missing');await new Promise(r=>setTimeout(r,20));}
      if(!t.dialogue.textEl.textContent.includes('intentionally disabled'))throw new Error('Paid-off chat did not explain state');
      tourResult.registeredChatDisabledStatePassed=true;
    }
    t.dialogue.close();
  }
  const d=${tour}?window.__tourIntegrationCheck.dialogue:new Dialogue(); window.checkDialogue=d;
  d.registerQuestionProvider('hallway-guide',createHostedHallwayQuestionProvider({...HOSTED_GUIDE_CONFIG,enabled:true,release}));
  await d.start({id:'hallway-guide',name:'CORE Guide',dialogueFile:'/dialogue/hallway-guide.json'});
  async function ask(question,web){d.showAIQuestionForm();const form=d.choicesEl.firstElementChild;
    const input=form.querySelector('input[type=text]'),button=form.querySelector('button[type=submit]'),cancel=form.querySelector('button[type=button]');
    if(!button.disabled)throw new Error('Challenge did not gate Ask');
    await new Promise(r=>setTimeout(r,20));if(!d.getFocusableControls().includes(form.querySelector('iframe')))throw new Error('Challenge frame is unreachable by keyboard');
    [...form.querySelectorAll('button')].find(b=>b.textContent==='Verify test visitor').click();
    if(button.disabled)throw new Error('Challenge did not enable Ask');const consent=form.querySelector('input[type=checkbox]');
    if(${automatic}){
      const privacy=form.querySelector('details.dlg-ai-privacy'),summary=privacy?.querySelector('summary');
      if(consent||!privacy||privacy.open||d.textEl.textContent.includes('By asking, you send your question')||
        !privacy.textContent.includes('By asking, you send your question'))throw new Error('Automatic research privacy disclosure failed');
      if(summary.textContent!=='Privacy & AI information'||!d.getFocusableControls().includes(summary))throw new Error('Privacy disclosure is unreachable by keyboard');
      summary.click();if(!privacy.open||!privacy.querySelector('p').getClientRects().length)throw new Error('Privacy explanation did not expand');
      summary.click();if(privacy.open)throw new Error('Privacy explanation did not collapse');
    }
    else consent.checked=web;
    // Native HTML constraint validation: reject whitespace, then exercise PR #93
    // through an input event and requestSubmit, with the SAME form/proof/consent.
    input.value='   ';form.requestSubmit();
    if(!input.validity.customError||d.aiSubmitting)throw new Error('Whitespace was not rejected before transport');
    if(consent&&consent.checked!==web)throw new Error('Rejected input consumed consent');
    input.value=question;input.dispatchEvent(new Event('input',{bubbles:true}));
    if(!input.checkValidity())throw new Error('PR #93 failed to clear native stale validation');
    if(consent&&consent.checked!==web)throw new Error('Editing input changed research consent');
    form.requestSubmit();
    for(let i=0;d.aiSubmitting;i++){if(i>200)throw new Error('Corrected question did not finish');await new Promise(r=>setTimeout(r,20));}
    if(consent?.checked)throw new Error('Submission did not consume per-question consent');
    return {validationCorrected:true,automaticDisclosure:${automatic},webConsent:web,text:d.textEl.textContent,narration:d.currentText,
      links:[...d.textEl.querySelectorAll('a')].map(a=>({url:a.href,rel:a.rel})),topic:question};}
  const search=await ask('Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?',true);
  window.searchReady=true; await new Promise(resolve=>window.resumeChecks=resolve);
  const local=await ask('What is the folding machine?',false);const follow=await ask('Tell me more',false);
  let technicalAnswers=null;
  if (${technical}) technicalAnswers=[await ask('Explain how the Room 116 folding machine works using external sources.',true),await ask('Gaussian splatting algorithims, how work? Primary sources please.',true)];
  const completed=d.completedNpcIds.has('hallway-guide');d.close();
  return {origin:location.origin,search,local,follow,technicalAnswers,completed,closed:!d.isOpen,tour:tourResult};
})();
window.browserCheck.catch(error=>{window.browserCheckFailed=true;window.browserCheckFailure=String(error?.message).slice(0,200);});`;
const browserBundle = await build({ stdin: { contents: browserCode, resolveDir: root, sourcefile: 'public-browser-check.js' }, bundle: true, format: 'iife', platform: 'browser', write: false, plugins: fixturePlugins });
const tourBundle = tour ? await build({ stdin: { contents: (await readFile(root+'/src/main.js','utf8')) +
  '\nimport {SplatMesh as IntegrationSplatMesh} from "@sparkjsdev/spark";\nwindow.__tourIntegrationCheck={dialogue,controls,zones,tracker,npcs,roomNavigation,camera,renderer,spark,scene,switchZone,hasSplatMesh:()=>zones.currentGroup.children.some(o=>o instanceof IntegrationSplatMesh)};',
  resolveDir: root+'/src', sourcefile:'main.js' },bundle:true,format:'iife',platform:'browser',write:false,plugins:fixturePlugins,define:{'import.meta.env.DEV':offline?'true':'false'} }) : null;
let html = await readFile(root + '/index.html', 'utf8');
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace('</body>', (tour?'<script src="/tour-main.js"></script>':'')+'<script src="/browser-check.js"></script></body>');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run',
  '--disable-background-networking', '--disable-extensions', '--remote-debugging-port=0', '--user-data-dir=' + output + '/profile',
  '--host-resolver-rules=MAP * ~NOTFOUND', ...(tour?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]), 'about:blank'], { windowsHide: true, stdio: 'ignore' });
console.log('Starting isolated headless browser.');
let socket, id=0; const pending=new Map(); let session, denyCors=false; const networkTasks=new Set();
function send(method, params={}, sessionId=session) { const requestId=++id;
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(requestId);reject(new Error('Browser command timed out: '+method));},10000);
    pending.set(requestId,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});
    socket.send(JSON.stringify({id:requestId,method,params,...(sessionId?{sessionId}:{})}));}); }
const delay = ms => new Promise(r=>setTimeout(r,ms));
try {
  let portData;
  for(let i=0;i<100;i++){try{portData=await readFile(output+'/profile/DevToolsActivePort','utf8');break;}catch{await delay(100);}}
  if(!portData)throw new Error('Headless browser did not initialize.');
  const [port,path]=portData.trim().split(/\r?\n/); socket=new WebSocket('ws://127.0.0.1:'+port+path);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Browser debugger connection timed out.')),5000);
    socket.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Browser debugger unavailable.'));},{once:true});});
  console.log('Connected to isolated browser debugger.');
  socket.addEventListener('message',event=>{const value=JSON.parse(event.data);
    if(value.id){const item=pending.get(value.id);pending.delete(value.id);value.error?item?.reject(new Error('Browser command failed.')):item?.resolve(value.result);}
    if(value.method==='Fetch.requestPaused'){
      const task=(async()=>{const {requestId,request}=value.params;const u=new URL(request.url);let response;
        if(u.origin==='https://rutgers-core-guide.hhe7.workers.dev'){
          const incoming=new Headers(request.headers);
          assert.equal(incoming.get('Origin'), 'https://jl42r.github.io');assert.equal(incoming.get('Cookie'),null);assert.equal(incoming.get('Authorization'),null);
          request.method==='OPTIONS'?counts.preflights++:counts.posts++;
          response=await runtime.dispatchFetch(request.url,{method:request.method,headers:{...request.headers,'CF-Connecting-IP':'192.0.2.1'},...(request.postData?{body:request.postData}:{})});
          if(denyCors){const h=new Headers(response.headers);h.delete('Access-Control-Allow-Origin');response=new Response(response.status===204?null:await response.arrayBuffer(),{status:response.status,headers:h});}
        }else if(u.origin===browserOrigin){
          if(u.pathname==='/')response=new Response(html,{headers:{'Content-Type':'text/html'}});
          else if(u.pathname==='/browser-check.js')response=new Response(browserBundle.outputFiles[0].text,{headers:{'Content-Type':'text/javascript'}});
          else if(u.pathname==='/tour-main.js'&&tourBundle)response=new Response(tourBundle.outputFiles[0].text,{headers:{'Content-Type':'text/javascript'}});
          else if(u.pathname==='/dialogue/hallway-guide.json')response=new Response(await readFile(root+'/public/dialogue/hallway-guide.json'),{headers:{'Content-Type':'application/json'}});
          else if(u.pathname.startsWith('/portraits/')&&!u.pathname.includes('..')){try{response=new Response(await readFile(root+'/public'+u.pathname),{headers:{'Content-Type':'image/png'}});}catch{response=new Response('',{status:404});}}
          else if(tour){const publicRoot=resolve(root,'public'),file=resolve(publicRoot,'.'+decodeURIComponent(u.pathname));
            if(!file.startsWith(publicRoot+sep))response=new Response('',{status:403});else try{
              let bytes=await readFile(file);const headers={'Content-Type':u.pathname.endsWith('.json')?'application/json':u.pathname.endsWith('.png')?'image/png':'application/octet-stream','Accept-Ranges':'bytes'};
              const range=new Headers(request.headers).get('range')?.match(/^bytes=(\d+)-(\d*)$/);
              if(range){const total=bytes.length,start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),total-1):total-1;bytes=bytes.subarray(start,end+1);headers['Content-Range']='bytes '+start+'-'+end+'/'+total;response=new Response(bytes,{status:206,headers});}
              else response=new Response(bytes,{headers});
            }catch{response=new Response('',{status:404});}
          }else response=new Response('',{status:404});
        }else response=new Response('',{status:403});
        await send('Fetch.fulfillRequest',{requestId,responseCode:response.status,responseHeaders:[...response.headers].map(([name,value])=>({name,value})),body:Buffer.from(await response.arrayBuffer()).toString('base64')},value.sessionId);
      })();networkTasks.add(task);task.finally(()=>networkTasks.delete(task)).catch(async()=>{
        const incoming=new Headers(value.params.request.headers);
        console.error(JSON.stringify({mockTransportFailed:true,method:value.params.request.method,originMatches:incoming.get('Origin')==='https://jl42r.github.io',
          originPresent:incoming.has('Origin'),cookiePresent:incoming.has('Cookie'),authorizationPresent:incoming.has('Authorization')}));
        try{await send('Fetch.fulfillRequest',{requestId:value.params.requestId,responseCode:500,body:''},value.sessionId);}catch{}
      });
    }
  });
  const target=await send('Target.createTarget',{url:'about:blank'},null);
  session=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true},null)).sessionId;
  await send('Page.enable');await send('Runtime.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
  if(touch){await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});}
  console.log('Loading isolated tour document.');
  await send('Page.navigate',{url:browserOrigin+'/' + (offline?'?guideOffline=1':'')});
  const polls=tour?600:200;
  for(let i=0;i<polls;i++){const v=await send('Runtime.evaluate',{expression:'({ready:Boolean(window.searchReady),failed:Boolean(window.browserCheckFailed),error:window.browserCheckFailure})',returnByValue:true});
    if(v.result.value.failed)throw new Error('Browser fixture failed: '+String(v.result.value.error??'no diagnostic').slice(0,200));if(v.result.value.ready)break;if(i===polls-1)throw new Error('Browser search did not finish.');await delay(100);}
  if(tour){await writeFile(output+'/combined-tour.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    await send('Runtime.evaluate',{expression:'window.searchReady=false;window.resumeTourChecks()'});
    if(offline){for(const [i,question]of ['What is the folding machine?','Tell me more','What is industrial and systems engineering?'].entries()){
      for(let j=0;j<200;j++){const v=await send('Runtime.evaluate',{expression:'({phase:window.chatInputPhase,error:window.browserCheckFailure})',returnByValue:true});if(v.result.value.error)throw new Error('Offline browser: '+v.result.value.error);if(v.result.value.phase===i+1)break;if(j===199)throw new Error('Real chat input phase missing');await delay(100);}
      await send('Input.insertText',{text:question});
      if(touch){const r=await send('Runtime.evaluate',{expression:'(()=>{const r=document.querySelector("#dlg-choices button[type=submit]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()',returnByValue:true});
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[r.result.value]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:String.fromCharCode(13)});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter'});}
    }}
    for(let i=0;i<200;i++){const v=await send('Runtime.evaluate',{expression:'Boolean(window.searchReady)',returnByValue:true});if(v.result.value)break;if(i===199)throw new Error('AI scenario did not finish.');await delay(100);}}
  if(!disabled)await writeFile(output+(offline?'/offline-answer.png':'/calendar.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await send('Runtime.evaluate',{expression:'window.resumeChecks()'});
  const result=await send('Runtime.evaluate',{expression:'window.browserCheck',awaitPromise:true,returnByValue:true});
  if(result.exceptionDetails)throw new Error('Browser dialogue check failed.'); const report=result.result.value;
  assert.equal(report.origin,browserOrigin);
  await writeFile(output+'/scenario.json',JSON.stringify(report,null,2));
  if(offline){assert.equal(report.results.length,3);assert.equal(report.navigationResumed,true);assert.equal(counts.provider,0);assert.equal(counts.siteverify,0);assert.equal(counts.posts,0);}
  else if(disabled){assert.deepEqual(report.statuses,[503,503,503]);assert.deepEqual(report.codes,['guide_disabled','guide_disabled','guide_disabled']);
    assert.equal(counts.provider,0);assert.equal(counts.siteverify,0);
  }else{
    assert.equal(report.search.links.length,1);assert.match(report.search.text,automatic?/Official Rutgers academic calendar/:technical?/linked Rutgers calendar/:/Tuesday, January 19, 2027/);assert.doesNotMatch(report.search.text,/\*\*|\]\(/);
    assert.doesNotMatch(report.search.narration,/\*\*|\]\(/);assert.match(report.local.text,automatic?/feeds a sheet/:/flat sheet/);assert.match(report.follow.text,automatic?/feeds a sheet/:/flat sheet/);
    if(automatic){assert.match(report.local.text,/Verified approved source extract \(AI draft not accepted\)/);assert.match(report.local.narration,/AI draft not accepted/);assert.doesNotMatch(report.local.text,/laser cutter/);}
    assert.equal(report.completed,false);assert.equal(report.closed,true);if(tour)assert.equal(report.tour.npcIds.length,12);
  }
  if(technical) {
    assert.equal(report.technicalAnswers.length,2); assert.equal(counts.source,automatic?3:2);
    assert.match(report.technicalAnswers[0].text,/Approved local tour knowledge/);
    assert.match(report.technicalAnswers[0].text,/Room 116/);
    for(const answer of report.technicalAnswers) {
      assert.match(answer.text,/Externally researched general engineering/);
      assert.ok(answer.links.some(link=>link.url.includes('nist.gov')||link.url.includes('inria.fr')));
      assert.match(answer.narration,/general engineering/);
    }
  }
  if(!offline){assert.ok(counts.preflights>=1);assert.equal(counts.posts,technical?5:3);
  denyCors=true;
  const denied=await send('Runtime.evaluate',{expression:`fetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist',{method:'POST',headers:{'Content-Type':'application/json','X-Guide-Turnstile':'fake-denied-proof'},body:'{}'}).then(()=>false,()=>true)`,awaitPromise:true,returnByValue:true});
  assert.equal(denied.result.value,true);}
  const mode=automatic?'real_chromium_automatic_research_all_transport_mocked':offline?(touch?'real_chromium_offline_touch_actual_registration':'real_chromium_offline_actual_registration'):disabled?'real_chromium_disabled_all_transport_mocked':tour?'real_chromium_combined_tour_all_transport_mocked':technical?'real_chromium_technical_all_transport_mocked':'real_chromium_all_transport_mocked';
  await writeFile(output+'/report.json',JSON.stringify({passed:true,mode,corsDenied:offline?'not_applicable_offline':true,paidCalls:0,counts,...report},null,2));
  console.log(JSON.stringify({passed:true,mode,counts,artifact:output,paidCalls:0}));
}finally{if(socket){try{await Promise.race([send('Browser.close',{},null),delay(1000)]);}catch{}socket.close();}chrome.kill();await runtime.dispose();}
