import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';

const args=new Map(process.argv.slice(2).map(x=>{const [k,v]=x.replace(/^--/,'').split('=');return [k,v];}));
const durationMs=Math.max(5000,Math.min(120000,Number(args.get('duration')||15000)));
const child=spawn(process.execPath,['server.js'],{
  env:{...process.env,PORT:'0',HOST:'127.0.0.1',STATE_BACKEND:'json',STATE_FILE:'',ENABLE_RUNTIME_DIAGNOSTICS:'true'},
  stdio:['ignore','pipe','inherit']
});
const readers=[];
const pumps=[];
let stopping=false;
const fail=(message)=>{throw new Error(message);};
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
      body:JSON.stringify({action:name,...data})
    });
    const body=await response.json();
    if(!response.ok)fail(`${name} failed (${response.status}): ${JSON.stringify(body)}`);
    return body;
  }
  const host=await action('create',{name:'StressHost',config:{
    villager:11,wolf:2,seer:1,doctor:1,night:10,day:300,vote:60
  }});
  const clients=[host];
  for(let i=1;i<15;i++)clients.push(await action('join',{name:`Player${i+1}`,code:host.code}));
  for(const client of clients)await action('ready',{ready:true},client.token);
  await action('start',{},host.token);

  let packets=0;
  await Promise.all(clients.map(async client=>{
    const response=await fetch(`${base}/api/events`,{headers:{Authorization:`Bearer ${client.token}`}});
    if(!response.ok)fail(`SSE admission failed: ${response.status}`);
    const reader=response.body.getReader();readers.push(reader);
    const decoder=new TextDecoder();
    let buffer='',gotInitial=false;
    const pump=(async()=>{
      while(!stopping){
        const chunk=await reader.read();
        if(chunk.done)break;
        buffer+=decoder.decode(chunk.value,{stream:true});
        let split;
        while((split=buffer.indexOf('\n\n'))>=0){
          const frame=buffer.slice(0,split);buffer=buffer.slice(split+2);
          for(const line of frame.split('\n')){
            if(line.startsWith('data: ')){
              const snapshot=JSON.parse(line.slice(6));
              if(snapshot.code!==host.code)fail('SSE snapshot crossed room boundary');
              if(snapshot.me!==client.id)fail('SSE snapshot crossed player identity');
              if(snapshot.players.some(p=>Object.hasOwn(p,'role')))fail('SSE exposed another player role');
              packets++;
              gotInitial=true;
            }
          }
        }
      }
    })();
    pumps.push(pump);
    const deadline=Date.now()+8000;
    while(!gotInitial&&Date.now()<deadline)await new Promise(r=>setTimeout(r,10));
    if(!gotInitial)fail(`Initial SSE snapshot timeout for ${client.name}`);
  }));

  const dayDeadline=Date.now()+16000;
  let phase='night';
  while(Date.now()<dayDeadline&&phase!=='day'){
    const state=await action('state',{},host.token);
    phase=state.phase;
    if(phase!=='day')await new Promise(r=>setTimeout(r,100));
  }
  if(phase!=='day')fail('Match did not advance to daytime within expected window');

  const start=await fetch(`${base}/__profile?phase=start`);
  if(!start.ok)fail('Could not start CPU profiling');
  const wallStart=performance.now();
  const endAt=wallStart+durationMs;
  const movementLatencies=[];
  let moved=0,rounds=0;
  while(performance.now()<endAt){
    rounds++;
    for(let i=0;i<clients.length&&performance.now()<endAt;i++){
      const client=clients[i];
      const before=await action('state',{},client.token);
      const t=performance.now();
      const result=await action('move',{dx:rounds%2===1?1:-1,dy:0},client.token);
      movementLatencies.push(performance.now()-t);
      if(!Array.isArray(result.players))fail('Room left daytime during active-load window; increase day timer or shorten duration');
      const after=result.players.find(p=>p.id===client.id);
      const prior=before.players.find(p=>p.id===client.id);
      if(after&&(after.x!==prior.x||after.y!==prior.y))moved++;
      await new Promise(r=>setTimeout(r,80));
    }
  }
  await action('chat',{text:'Active gameplay stress message'},host.token);
  const wallMs=performance.now()-wallStart;
  const end=await fetch(`${base}/__profile?phase=end`);
  if(!end.ok)fail('Could not end CPU profiling');
  const profile=await end.json();
  const cpuMs=(profile.cpu.user+profile.cpu.system)/1000;
  const memory=profile.memoryEnd||profile.memory;
  const memoryStart=profile.memoryStart||memory;
  movementLatencies.sort((a,b)=>a-b);
  const p95=movementLatencies[Math.ceil(movementLatencies.length*.95)-1];
  console.log(JSON.stringify({
    runtime:process.version,
    roomPlayers:clients.length,
    sseStreams:readers.length,
    phaseAtLoad:'day',
    movementRounds:rounds,
    movementRequests:movementLatencies.length,
    movementsWithCoordinateChange:moved,
    movementLatencyP95Ms:Number(p95.toFixed(2)),
    activeWindowMs:Math.round(wallMs),
    serverCpuMs:Math.round(cpuMs),
    serverCpuPercent:Number((cpuMs/wallMs*100).toFixed(2)),
    serverHeapStartMiB:Number((memoryStart.heapUsed/1048576).toFixed(2)),
    serverHeapUsedMiB:Number((memory.heapUsed/1048576).toFixed(2)),
    serverHeapDeltaMiB:Number(((memory.heapUsed-memoryStart.heapUsed)/1048576).toFixed(2)),
    serverRssMiB:Number((memory.rss/1048576).toFixed(2)),
    sseDataPackets:packets,
    allSessionsConnected:packets>=clients.length
  },null,2));
  if(moved<clients.length)fail(`Too few players moved successfully: ${moved}/${clients.length}`);
  if(packets<clients.length)fail('Not all clients received SSE snapshots');
}finally{
  stopping=true;
  await Promise.allSettled(readers.map(reader=>reader.cancel()));
  if(child.exitCode===null){
    const exited=once(child,'exit');
    child.kill('SIGTERM');
    await Promise.race([exited,new Promise(resolve=>setTimeout(resolve,7000))]);
    if(child.exitCode===null)child.kill('SIGKILL');
  }
  await Promise.allSettled(pumps);
}
