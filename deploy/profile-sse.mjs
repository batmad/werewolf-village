import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';

const args = new Map(process.argv.slice(2).map(x => {
  const [k,v] = x.replace(/^--/,'').split('=');
  return [k, v];
}));
const rooms = Math.max(1, Math.min(20, Number(args.get('rooms') || 6)));
const playersPerRoom = Math.max(5, Math.min(15, Number(args.get('players') || 5)));
const durationMs = Math.max(5000, Math.min(120000, Number(args.get('duration') || 15000)));
const child = spawn(process.execPath, ['server.js'], {
  env:{...process.env,PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',ENABLE_RUNTIME_DIAGNOSTICS:'true'},
  stdio:['ignore','pipe','inherit']
});
const readers=[];
try {
  let output='';
  const base=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Server startup timed out: '+output)),10000);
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
    if(!response.ok)throw new Error(`${name} failed (${response.status}): ${JSON.stringify(body)}`);
    return body;
  }
  console.log('profile server ready');
  const clients=[];
  for(let ri=0;ri<rooms;ri++){
    const counts=playersPerRoom===5
      ?{villager:2,wolf:1,seer:1,doctor:1}
      :{villager:playersPerRoom-3,wolf:1,seer:1,doctor:1};
    const host=await action('create',{name:`Host${ri}`,config:counts});
    const group=[host];
    for(let pi=1;pi<playersPerRoom;pi++)group.push(await action('join',{name:`P${ri}-${pi}`,code:host.code}));
    for(const client of group)await action('ready',{ready:true},client.token);
    await action('start',{},host.token);
    clients.push(...group);
  }
  console.log('rooms prepared',clients.length);
  const connectStart=performance.now();
  await Promise.all(clients.map(async client=>{
    const response=await fetch(`${base}/api/events`,{headers:{Authorization:`Bearer ${client.token}`}});
    if(!response.ok)throw new Error(`SSE admission failed: ${response.status}`);
    const reader=response.body.getReader();readers.push(reader);
    const decoder=new TextDecoder();let buffer='';
    while(!buffer.includes('data: ')){
      const chunk=await reader.read();
      if(chunk.done)throw new Error('SSE ended before initial snapshot');
      buffer+=decoder.decode(chunk.value,{stream:true});
    }
  }));
  const connectMs=performance.now()-connectStart;
  console.log('streams connected',Math.round(connectMs),'ms');
  await new Promise(resolve=>setTimeout(resolve,1000));
  const profileStart=await fetch(`${base}/__profile?phase=start`);
  if(!profileStart.ok)throw new Error('Server profiling start failed');
  console.log('profile measurement started');
  const wallStart=performance.now();
  await new Promise(resolve=>setTimeout(resolve,durationMs));
  const wallMs=performance.now()-wallStart;
  const profileResponse=await fetch(`${base}/__profile?phase=end`);
  if(!profileResponse.ok)throw new Error('Server profiling result failed');
  const profileResult=await profileResponse.json();
  console.log('profile measurement complete');
  const cpuMs=(profileResult.cpu.user+profileResult.cpu.system)/1000;
  const memory=profileResult.memoryEnd||profileResult.memory;
  console.log(JSON.stringify({
    runtime:process.version,rooms,playersPerRoom,totalStreams:clients.length,
    connectMs:Math.round(connectMs),sampleMs:Math.round(wallMs),
    serverCpuMs:Math.round(cpuMs),serverCpuPercent:Number((cpuMs/wallMs*100).toFixed(2)),
    serverHeapUsedMiB:Number((memory.heapUsed/1048576).toFixed(2)),
    serverHeapTotalMiB:Number((memory.heapTotal/1048576).toFixed(2)),
    serverRssMiB:Number((memory.rss/1048576).toFixed(2)),
    serverExternalMiB:Number((memory.external/1048576).toFixed(2))
  },null,2));
} finally {
  if(child.exitCode===null){
    const exited=once(child,'exit');
    child.kill('SIGTERM');
    await exited;
  }
  await Promise.allSettled(readers.map(reader=>reader.cancel()));
}
