import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import release from '../worker/knowledge/approved.v1.json' with { type: 'json' };

// Real Chromium CORS and actual NPC dialogue; ALL network/provider/challenge I/O mocked.
const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--disabled')) throw new Error('Use no argument or --disabled.');
const disabled = process.argv[2] === '--disabled';
const require = createRequire(new URL('../worker/package.json', import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const output = fileURLToPath(new URL('../tmp/public-browser-' + Date.now() + '/', import.meta.url));
await mkdir(output, { recursive: true });
const worker = await build({ entryPoints: [root + '/worker/src/public-guide.js'], bundle: true, format: 'esm', platform: 'browser', write: false });
const counts = { preflights: 0, posts: 0, provider: 0, siteverify: 0 };
console.log('Preparing local mock Worker.');
const runtime = new Miniflare(convertV4MiniflareOptions({ workers: [{ name: 'public-local-browser', modules: true,
  script: worker.outputFiles[0].text, compatibilityDate: '2026-11-24',
  durableObjects: { GUIDE_BUDGET: { className: 'GuideBudget', useSQLite: true } },
  bindings: { GUIDE_ENABLED: disabled ? '0' : '1', GUIDE_ENABLE_WEB_SEARCH: disabled ? '0' : '1', GUIDE_PUBLIC_MODE: 'turnstile-v1', GUIDE_ANSWER_MODE: 'grounded',
    GUIDE_RELEASE_KNOWLEDGE_VERSION: release.knowledgeVersion, GUIDE_OPENAI_MODEL: 'gpt-5.4-mini-2026-03-17',
    OPENAI_API_KEY: 'fake-browser-provider-key', GUIDE_CLIENT_HASH_SECRET: 'fake-browser-hmac-at-least-thirty-two-characters',
    GUIDE_TURNSTILE_SECRET_KEY: 'fake-browser-turnstile-secret', GUIDE_DAILY_BUDGET_MICRO_USD: '1000000', GUIDE_LIFETIME_BUDGET_MICRO_USD: '2000000',
    GUIDE_MAX_PROVIDER_LIFETIME_REQUESTS: '20', GUIDE_INPUT_RATE_MICRO_USD_PER_MILLION: '750000', GUIDE_OUTPUT_RATE_MICRO_USD_PER_MILLION: '4500000' },
  outboundService: async request => {
    if (request.url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      counts.siteverify++;
      return new Response(JSON.stringify({ success: true, hostname: 'jl42r.github.io', action: 'core-guide', challenge_ts: new Date().toISOString() }));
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
  document.querySelectorAll('body > *').forEach(el=>{if(!['dialogue','app'].includes(el.id)&&el.tagName!=='SCRIPT')el.remove();});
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
  window.turnstile={render(host,options){const b=document.createElement('button');b.type='button';b.textContent='Verify test visitor';
    if(options.sitekey!=='0x4AAAAAAGXS6jAv0DS_GRS-'||options.action!=='core-guide')throw new Error('Configured public widget mismatch');
    b.onclick=()=>options.callback('fake-browser-proof-'+(++n));host.appendChild(b);const frame=document.createElement('iframe');frame.title='Mock visitor check';host.appendChild(frame);widgets.set(n,b);return n;},remove(id){widgets.get(id)?.remove();}};
  const d=new Dialogue(); window.checkDialogue=d;
  d.registerQuestionProvider('hallway-guide',createHostedHallwayQuestionProvider({...HOSTED_GUIDE_CONFIG,enabled:true,release}));
  await d.start({id:'hallway-guide',name:'CORE Guide',dialogueFile:'/dialogue/hallway-guide.json'});
  async function ask(question,web){d.showAIQuestionForm();const form=d.choicesEl.firstElementChild;
    const input=form.querySelector('input[type=text]'),button=form.querySelector('button[type=submit]'),cancel=form.querySelector('button[type=button]');
    if(!button.disabled)throw new Error('Challenge did not gate Ask');
    await new Promise(r=>setTimeout(r,20));if(!d.getFocusableControls().includes(form.querySelector('iframe')))throw new Error('Challenge frame is unreachable by keyboard');
    [...form.querySelectorAll('button')].find(b=>b.textContent==='Verify test visitor').click();
    if(button.disabled)throw new Error('Challenge did not enable Ask');input.value=question;const consent=form.querySelector('input[type=checkbox]');consent.checked=web;
    await d.submitAIQuestion(input,button,cancel,consent);return {text:d.textEl.textContent,narration:d.currentText,
      links:[...d.textEl.querySelectorAll('a')].map(a=>({url:a.href,rel:a.rel})),topic:question};}
  const search=await ask('Where can I find the Rutgers Spring 2027 academic calendar, and when does the semester begin?',true);
  window.searchReady=true; await new Promise(resolve=>window.resumeChecks=resolve);
  const local=await ask('What is the folding machine?',false);const follow=await ask('Tell me more',false);
  const completed=d.completedNpcIds.has('hallway-guide');d.close();
  return {origin:location.origin,search,local,follow,completed,closed:!d.isOpen};
})();`;
const browserBundle = await build({ stdin: { contents: browserCode, resolveDir: root, sourcefile: 'public-browser-check.js' }, bundle: true, format: 'iife', platform: 'browser', write: false });
let html = await readFile(root + '/index.html', 'utf8');
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace('</body>', '<script src="/browser-check.js"></script></body>');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run',
  '--disable-background-networking', '--disable-extensions', '--remote-debugging-port=0', '--user-data-dir=' + output + '/profile',
  '--host-resolver-rules=MAP * ~NOTFOUND', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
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
        }else if(u.origin==='https://jl42r.github.io'){
          if(u.pathname==='/')response=new Response(html,{headers:{'Content-Type':'text/html'}});
          else if(u.pathname==='/browser-check.js')response=new Response(browserBundle.outputFiles[0].text,{headers:{'Content-Type':'text/javascript'}});
          else if(u.pathname==='/dialogue/hallway-guide.json')response=new Response(await readFile(root+'/public/dialogue/hallway-guide.json'),{headers:{'Content-Type':'application/json'}});
          else if(u.pathname.startsWith('/portraits/')&&!u.pathname.includes('..')){try{response=new Response(await readFile(root+'/public'+u.pathname),{headers:{'Content-Type':'image/png'}});}catch{response=new Response('',{status:404});}}
          else response=new Response('',{status:404});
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
  console.log('Loading mocked Pages document.');
  await send('Page.navigate',{url:'https://jl42r.github.io/'});
  for(let i=0;i<200;i++){const v=await send('Runtime.evaluate',{expression:'Boolean(window.searchReady)',returnByValue:true});if(v.result.value)break;if(i===199)throw new Error('Browser search did not finish.');await delay(100);}
  if(!disabled)await writeFile(output+'/calendar.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await send('Runtime.evaluate',{expression:'window.resumeChecks()'});
  const result=await send('Runtime.evaluate',{expression:'window.browserCheck',awaitPromise:true,returnByValue:true});
  if(result.exceptionDetails)throw new Error('Browser dialogue check failed.'); const report=result.result.value;
  assert.equal(report.origin,'https://jl42r.github.io');
  if(disabled){assert.deepEqual(report.statuses,[503,503,503]);assert.deepEqual(report.codes,['guide_disabled','guide_disabled','guide_disabled']);
    assert.equal(counts.provider,0);assert.equal(counts.siteverify,0);
  }else{
    assert.equal(report.search.links.length,1);assert.match(report.search.text,/Tuesday, January 19, 2027/);assert.doesNotMatch(report.search.text,/\*\*|\]\(/);
    assert.doesNotMatch(report.search.narration,/\*\*|\]\(/);assert.match(report.local.text,/flat sheet/);assert.match(report.follow.text,/flat sheet/);
    assert.equal(report.completed,false);assert.equal(report.closed,true);
  }
  assert.ok(counts.preflights>=1);assert.equal(counts.posts,3);
  denyCors=true;
  const denied=await send('Runtime.evaluate',{expression:`fetch('https://rutgers-core-guide.hhe7.workers.dev/guide-assist',{method:'POST',headers:{'Content-Type':'application/json','X-Guide-Turnstile':'fake-denied-proof'},body:'{}'}).then(()=>false,()=>true)`,awaitPromise:true,returnByValue:true});
  assert.equal(denied.result.value,true);
  await writeFile(output+'/report.json',JSON.stringify({mode:'real_chromium_pages_origin_all_transport_mocked',corsDenied:true,counts,...report},null,2));
  console.log(JSON.stringify({passed:true,mode:disabled?'real_chromium_disabled_all_transport_mocked':'real_chromium_all_transport_mocked',counts,artifact:output,paidCalls:0}));
}finally{if(socket){try{await Promise.race([send('Browser.close',{},null),delay(1000)]);}catch{}socket.close();}chrome.kill();await runtime.dispose();}
