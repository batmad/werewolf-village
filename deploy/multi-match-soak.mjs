// Isolated five-player repeated match acceptance on one server and session set.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createSseParser} from '../public/sse-parser.js';
import {createMatchStreamEvidence} from './match-stream-evidence.js';
import {analyzeHeapSamples} from './soak-metrics.js';
import {writeSoakCheckpoint,writeSoakFinal} from './soak-checkpoint.js';
const releaseVersion=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const opts=new Map(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const matches=Number(opts.get('matches')??2),backend=opts.get('backend')??'sqlite';
if(!Number.isSafeInteger(matches)||matches<2||matches>240)throw Error('matches must be 2–240');
if(!['sqlite','json'].includes(backend))throw Error('invalid backend');
const dir=await mkdtemp(path.join(tmpdir(),'wv-cycle-'));
const child=spawn(process.execPath,['--expose-gc','server.js'],{env:{...process.env,NODE_ENV:'test',ENABLE_RUNTIME_DIAGNOSTICS:'true',PORT:'0',HOST:'127.0.0.1',STATE_BACKEND:backend,STATE_FILE:path.join(dir,backend==='sqlite'?'state.sqlite':'state.json')},stdio:['ignore','pipe','inherit']});
const closed=once(child,'close');const started=performance.now();
const controller=new AbortController(), pumps=[], heapSamples=[], packets=new Map();
let streamError;
function checkStreams(){if(streamError)throw streamError;}
try{
 const base=await new Promise((resolve,reject)=>{let out='';const timer=setTimeout(()=>reject(Error('startup timeout')),10000);child.stdout.on('data',c=>{out+=c;const m=out.match(/Werewolf listening (\d+)/);if(m){clearTimeout(timer);resolve('http://127.0.0.1:'+m[1]);}});child.once('error',e=>{clearTimeout(timer);reject(e);});child.once('exit',()=>{clearTimeout(timer);reject(Error('server exited'));});});
 async function call(action,data={},c){const r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',...(c?{Authorization:`Bearer ${c.token}`}:{})},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(5000)});return [r.status,await r.json()];}
 async function ok(action,data={},c){const [status,s]=await call(action,data,c);assert.equal(status,200,`${action}: ${JSON.stringify(s)}`);return s;}
 const h=await ok('create',{name:'Soak Host',config:{villager:3,wolf:1,seer:0,doctor:1,night:10,day:10,vote:10}});const cs=[h];for(let i=1;i<5;i++)cs.push(await ok('join',{name:`Player ${i}`,code:h.code}));
 const streamEvidence=createMatchStreamEvidence(cs.map(c=>c.id));
 async function sample(){
  const response=await fetch(base+'/__profile?phase=sample&gc=1',{signal:AbortSignal.timeout(5000)});assert.ok(response.ok);const item=await response.json();assert.equal(item.gcExecuted,true);heapSamples.push({elapsedMs:performance.now()-started,heapAfterGcMiB:item.after.heapUsed/1048576,rssMiB:item.after.rss/1048576});
 }
 await Promise.all(cs.map(async c=>{
  const timer=setTimeout(()=>controller.abort(Error('SSE admission timeout')),5000);
  let response;try{response=await fetch(base+'/api/events',{headers:{Authorization:`Bearer ${c.token}`},signal:controller.signal});}finally{clearTimeout(timer);}
  assert.ok(response.ok);assert.match(response.headers.get('content-type')??'',/text\/event-stream/);
  const reader=response.body.getReader(),decoder=new TextDecoder();
  const parser=createSseParser(({event,data})=>{assert.equal(event,'message');const state=JSON.parse(data);assert.equal(state.code,h.code);assert.equal(state.me,c.id);assert.ok(state.players.every(p=>state.phase==='end'?Object.hasOwn(p,'role'):!Object.hasOwn(p,'role')));streamEvidence.observe(c.id,state);packets.set(c.id,(packets.get(c.id)??0)+1);});
  pumps.push((async()=>{try{while(true){const chunk=await reader.read();if(chunk.done)throw Error('SSE ended');parser.push(decoder.decode(chunk.value,{stream:true}));}}catch(e){if(!controller.signal.aborted)streamError??=e;}finally{reader.releaseLock();}})());
 }));
 await sample();
 async function wait(phase){const end=performance.now()+16000;while(performance.now()<end){checkStreams();const s=await ok('state',{},h);if(s.phase===phase)return s;await new Promise(r=>setTimeout(r,350));}throw Error('phase timeout '+phase);}
 const ids=new Set(), matchEvidence=[];
 const snapshot=status=>({status,releaseVersion,matchEvidence,backend,requestedMatches:matches,completedMatches:ids.size,players:cs.length,sameServer:true,sameSessions:true,elapsedMs:Math.round(performance.now()-started),ssePackets:cs.map(c=>packets.get(c.id)??0),heapSamples,heapTrend:analyzeHeapSamples(heapSamples)});
 for(let i=0;i<matches;i++){
  checkStreams();const before=new Map(packets);
  for(const c of cs)await ok('ready',{ready:true},c);await ok('start',{},h);
  const states=await Promise.all(cs.map(c=>ok('state',{},c)));const id=states[0].matchId;assert.ok(id&&!ids.has(id));assert.ok(states.every(s=>s.phase==='night'&&s.matchId===id&&s.players.every(p=>!Object.hasOwn(p,'role'))));
  const w=cs[states.findIndex(s=>s.role==='wolf')],v=cs[states.findIndex(s=>s.role==='villager')];assert.ok(w&&v);const stamp=phase=>({expectedMatchId:id,expectedPhase:phase,expectedRound:1});
  await ok('act',{target:v.id,...stamp('night')},w);await wait('day');assert.equal((await ok('state',{},v)).alive,false);await ok('chat',{text:`Match ${i+1}`},w);
  await wait('vote');for(const c of cs.filter(c=>c!==w&&c!==v))await ok('act',{target:w.id,...stamp('vote')},c);assert.equal((await wait('end')).winner,'Warga');
  const ends=await Promise.all(cs.map(c=>ok('state',{},c)));assert.ok(ends.every(s=>s.matchId===id&&s.winner==='Warga'));
  const terminalDeadline=performance.now()+5000;while(!streamEvidence.terminal(id)&&performance.now()<terminalDeadline){checkStreams();await new Promise(r=>setTimeout(r,50));}assert.ok(streamEvidence.terminal(id),'Missing terminal SSE frame');
  await ok('rematch',{},h);const reset=await Promise.all(cs.map(c=>ok('state',{},c)));assert.ok(reset.every(s=>s.phase==='lobby'&&s.matchId===null&&s.privateInfo===''));assert.equal((await call('act',{target:w.id,...stamp('vote')},w))[0],409);const streamDeadline=performance.now()+5000;while(!streamEvidence.complete(id)&&performance.now()<streamDeadline){checkStreams();await new Promise(r=>setTimeout(r,50));}assert.ok(streamEvidence.complete(id),'Missing terminal or reset SSE frame');streamEvidence.release(id);checkStreams();assert.ok(cs.every(c=>(packets.get(c.id)??0)>(before.get(c.id)??0)),'Missing per-match SSE frames');await sample();ids.add(id);matchEvidence.push({matchId:id,packets:cs.map(c=>(packets.get(c.id)??0)-(before.get(c.id)??0))});if(opts.has('report'))await writeSoakCheckpoint(path.resolve(opts.get('report')),snapshot('partial'));console.error(`Match ${i+1}/${matches} passed`);
 }
 const report=snapshot('passed');
 if(opts.has('report'))await writeSoakFinal(path.resolve(opts.get('report')),report);console.log(JSON.stringify(report,null,2));
}finally{controller.abort();await Promise.allSettled(pumps);if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await closed;await rm(dir,{recursive:true,force:true});}
