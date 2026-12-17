import {spawn} from 'node:child_process';
import {assertRoomLoadWithinLimit} from './load-guard.js';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';
import {writeFile} from 'node:fs/promises';
import {analyzeHeapSamples,validateSoakDuration} from './soak-metrics.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const options=new Map(process.argv.slice(2).map(v=>{const [k,x]=v.replace(/^--/,'').split('=');return [k,x];}));
const roomsCount=Math.max(2,Math.min(8,Number(options.get('rooms')||3)));
const playersPerRoom=Math.max(5,Math.min(15,Number(options.get('players')||10)));
assertRoomLoadWithinLimit(roomsCount,playersPerRoom);
const durationMs=validateSoakDuration(options.get('duration')??60000);
const backend=options.get('backend')==='sqlite'?'sqlite':'json';
const reportPath=options.get('report')||null;
const stateDir=backend==='sqlite'?await mkdtemp(path.join(tmpdir(),'werewolf-multirun-')):null;
const stateFile=stateDir?path.join(stateDir,'sessions.sqlite'):'';
const child=spawn(process.execPath,['--expose-gc','server.js'],{
  env:{...process.env,PORT:'0',HOST:'127.0.0.1',STATE_BACKEND:backend,STATE_FILE:stateFile,ENABLE_RUNTIME_DIAGNOSTICS:'true'},
  stdio:['ignore','pipe','inherit']
});
const readers=[],pumps=[],heapSamples=[];
let stopping=false;
let streamFailure=null;
const assertStreams=()=>{if(streamFailure)throw streamFailure;};
const fail=message=>{throw new Error(message);};
try{
  let output='';
  const base=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error(`Server startup timeout: ${output}`)),10000);
    child.stdout.on('data',chunk=>{
      output+=chunk.toString();
      const match=output.match(/Werewolf listening (\d+)/);
      if(match){clearTimeout(timeout);resolve(`http://127.0.0.1:${match[1]}`);}
    });
    child.once('exit',code=>{clearTimeout(timeout);reject(new Error(`Server exited ${code}: ${output}`));});
  });
  async function action(name,data={},token=''){
    const response=await fetch(`${base}/api/action`,{
      method:'POST',
      headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
      body:JSON.stringify({action:name,...data}),
      signal:AbortSignal.timeout(5000)
    });
    const body=await response.json();
    if(!response.ok)fail(`${name} failed (${response.status}): ${JSON.stringify(body)}`);
    return body;
  }
  const groups=[];
  for(let roomIndex=0;roomIndex<roomsCount;roomIndex++){
    const host=await action('create',{name:`Room${roomIndex+1}Host`,config:{
      villager:playersPerRoom-3,wolf:1,seer:1,doctor:1,night:10,day:300,vote:60
    }});
    const clients=[host];
    for(let i=1;i<playersPerRoom;i++){
      clients.push(await action('join',{name:`R${roomIndex+1}Player${i+1}`,code:host.code}));
    }
    for(const client of clients)await action('ready',{ready:true},client.token);
    await action('start',{},host.token);
    groups.push({code:host.code,clients});
  }
  let packets=0,packetsByRoom=new Map(),initialByPlayer=new Set();
  await Promise.all(groups.flatMap(group=>group.clients.map(async client=>{
    const response=await fetch(`${base}/api/events`,{headers:{Authorization:`Bearer ${client.token}`}});
    if(!response.ok)fail(`SSE admission failed (${response.status})`);
    const reader=response.body.getReader();readers.push(reader);
    const decoder=new TextDecoder();let buffer='';
    const pump=(async()=>{
      while(!stopping){
        const chunk=await reader.read();
        if(chunk.done){if(!stopping)fail('SSE stream ended during soak');break;}
        buffer+=decoder.decode(chunk.value,{stream:true});
        let split;
        while((split=buffer.indexOf('\n\n'))>=0){
          const frame=buffer.slice(0,split);buffer=buffer.slice(split+2);
          for(const line of frame.split('\n')){
            if(!line.startsWith('data: '))continue;
            const snapshot=JSON.parse(line.slice(6));
            if(snapshot.code!==group.code)fail('SSE crossed room boundary');
            if(snapshot.me!==client.id)fail('SSE crossed player identity');
            if(snapshot.players.some(p=>Object.hasOwn(p,'role')))fail('SSE exposed another player role');
            packets++;
            packetsByRoom.set(group.code,(packetsByRoom.get(group.code)||0)+1);
            initialByPlayer.add(client.id);
          }
        }
      }
    })();
    pumps.push(pump.catch(error=>{if(!stopping)streamFailure??=error;}));
  })));
  const dayDeadline=Date.now()+18000;
  while(Date.now()<dayDeadline){
    const states=await Promise.all(groups.map(g=>action('state',{},g.clients[0].token)));
    if(states.every(s=>s.phase==='day'))break;
    await new Promise(r=>setTimeout(r,100));
  }
  const states=await Promise.all(groups.map(g=>action('state',{},g.clients[0].token)));
  if(!states.every(s=>s.phase==='day'))fail('Not every room reached daytime');
  const profileStart=await fetch(`${base}/__profile?phase=start`);
  if(!profileStart.ok)fail('Could not start profiling');
  const started=performance.now(),endAt=started+durationMs;
  const sampleIntervalMs=Math.max(3000,Math.min(30000,Number(options.get('sample-interval')||10000)));
  let nextSample=started;
  async function sampleHeap(){
    const response=await fetch(`${base}/__profile?phase=sample&gc=1`);
    if(!response.ok)fail('Could not collect post-GC heap sample');
    const item=await response.json();
    heapSamples.push({
      elapsedMs:Math.round(performance.now()-started),
      heapBeforeGcMiB:Number((item.before.heapUsed/1048576).toFixed(2)),
      heapAfterGcMiB:Number((item.after.heapUsed/1048576).toFixed(2)),
      rssMiB:Number((item.after.rss/1048576).toFixed(2)),
      gcExecuted:item.gcExecuted
    });
    if(!item.gcExecuted)fail('Forced GC was not available in soak process');
  }
  const latencies=[];let movementRequests=0,changed=0,rounds=0;
  while(performance.now()<endAt){
    assertStreams();
    if(performance.now()>=nextSample){await sampleHeap();nextSample+=sampleIntervalMs;}
    rounds++;
    const results=await Promise.all(groups.flatMap((group,roomIndex)=>group.clients.map(async(client,playerIndex)=>{
      const before=await action('state',{},client.token);
      const t=performance.now();
      const after=await action('move',{dx:(rounds+playerIndex+roomIndex)%2?1:-1,dy:0},client.token);
      latencies.push(performance.now()-t);movementRequests++;
      if(after.phase!=='day'||!Array.isArray(after.players))fail(`Room ${roomIndex+1} left daytime before load finished`);
      const prior=before.players.find(p=>p.id===client.id);
      const current=after.players.find(p=>p.id===client.id);
      if(current&&(current.x!==prior.x||current.y!==prior.y))changed++;
    })));
    await new Promise(r=>setTimeout(r,150));
  }
  await sampleHeap();
  for(const group of groups)await action('chat',{text:'Long-session soak heartbeat'},group.clients[0].token);
  const wallMs=performance.now()-started;
  const profileResponse=await fetch(`${base}/__profile?phase=end`);
  if(!profileResponse.ok)fail('Could not stop profiling');
  const profile=await profileResponse.json();
  const memoryStart=profile.memoryStart||profile.memoryEnd;
  const memoryEnd=profile.memoryEnd||profile.memory;
  const cpuMs=(profile.cpu.user+profile.cpu.system)/1000;
  latencies.sort((a,b)=>a-b);
  const p95=latencies[Math.ceil(latencies.length*.95)-1];
  const allConnected=initialByPlayer.size===roomsCount*playersPerRoom;
  const heapTrend=analyzeHeapSamples(heapSamples);
  const report={
    runtime:process.version,backend,heapSamples,rooms:roomsCount,playersPerRoom,totalPlayers:roomsCount*playersPerRoom,
    sseStreams:readers.length,activeWindowMs:Math.round(wallMs),movementRounds:rounds,
    movementRequests,movementsWithCoordinateChange:changed,
    movementLatencyP95Ms:Number(p95.toFixed(2)),
    serverCpuMs:Math.round(cpuMs),serverCpuPercent:Number((cpuMs/wallMs*100).toFixed(2)),
    serverHeapStartMiB:Number((memoryStart.heapUsed/1048576).toFixed(2)),
    serverHeapEndMiB:Number((memoryEnd.heapUsed/1048576).toFixed(2)),
    serverHeapDeltaMiB:Number(((memoryEnd.heapUsed-memoryStart.heapUsed)/1048576).toFixed(2)),
    serverRssMiB:Number((memoryEnd.rss/1048576).toFixed(2)),
    sseDataPackets:packets,uniquePlayersWithSseSnapshot:initialByPlayer.size,
    roomIsolation:'passed',rolePrivacy:'passed',allPlayersConnected:allConnected,
    ...heapTrend
  };
  if(changed!==movementRequests)fail(`Movement coordinate changes ${changed}/${movementRequests}`);
  if(!allConnected)fail(`Only ${initialByPlayer.size}/${roomsCount*playersPerRoom} players received snapshots`);
  if(groups.some(g=>(packetsByRoom.get(g.code)||0)===0))fail('A room received no SSE snapshots');
  assertStreams();
  if(reportPath)await writeFile(path.resolve(reportPath),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log(JSON.stringify(report,null,2));
}finally{
  stopping=true;
  // This server is an isolated disposable load-test child. Kill it before
  // awaiting readers so a blocked SSE stream cannot keep the runner alive.
  if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');
  const bounded=promise=>Promise.race([promise,new Promise(r=>setTimeout(r,750))]);
  await Promise.allSettled(readers.map(r=>bounded(r.cancel())));
  await bounded(Promise.allSettled(pumps));
  if(stateDir)await rm(stateDir,{recursive:true,force:true});
}
