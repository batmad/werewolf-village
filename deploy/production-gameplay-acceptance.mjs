#!/usr/bin/env node
import assert from 'node:assert/strict';
import {presetCounts} from '../public/presets.js';
import {createSseParser} from '../public/sse-parser.js';

const base=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,'');
const request=async(action,data={},token='')=>{
  const response=await fetch(base+'/api/action',{
    method:'POST',
    headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
    body:JSON.stringify({action,...data}),
    signal:AbortSignal.timeout(7000)
  });
  let body={};
  try{body=await response.json();}catch{}
  return {status:response.status,body};
};
const checks=[];
const pass=(name)=>{checks.push({name,ok:true});console.log(`PASS ${name}`);};
const size=process.argv[3]==='15'?15:5;
const counts=presetCounts(size===15?'complete15':'classic5');
const hostConfig={...counts,night:60,day:120,vote:30};

try{
  const created=await request('create',{name:'Production Host',config:hostConfig});
  assert.equal(created.status,200,`create failed: ${JSON.stringify(created.body)}`);
  const players=[created.body];
  for(let i=1;i<size;i++){
    const joined=await request('join',{name:`Production Player ${i}`,code:created.body.code});
    assert.equal(joined.status,200,`join ${i} failed: ${JSON.stringify(joined.body)}`);
    players.push(joined.body);
  }
  pass(`${size} authenticated clients create and join one room`);

  const invalid=await request('configure',{config:{villager:1,wolf:0,seer:1,doctor:1}},created.body.token);
  assert.equal(invalid.status,400,'invalid host config must be rejected');
  const guestConfig=await request('configure',{config:hostConfig},players[1].token);
  assert.equal(guestConfig.status,400,'non-host config mutation must be rejected');
  const unchanged=await request('state',{},created.body.token);
  assert.equal(unchanged.status,200);
  assert.deepEqual(unchanged.body.config.counts,counts);
  pass('invalid and non-host configuration changes are rejected without mutating room');

  for(const player of players){
    const ready=await request('ready',{ready:true},player.token);
    assert.equal(ready.status,200,`ready failed: ${JSON.stringify(ready.body)}`);
  }
  const started=await request('start',{},created.body.token);
  assert.equal(started.status,200,`start failed: ${JSON.stringify(started.body)}`);
  const states=await Promise.all(players.map(async player=>{
    const state=await request('state',{},player.token);
    assert.equal(state.status,200);
    return state.body;
  }));
  assert.ok(states.every(state=>state.phase==='night'&&state.round===1&&state.matchId),'all clients must enter the same first night');
  assert.ok(states.every(state=>typeof state.role==='string'),'each authenticated client must receive their own role');
  assert.equal(states[0].players.filter(player=>player.role).length,0,'other players roles must remain private');
  assert.ok(states.every(s=>s.players.length===size&&s.matchId===states[0].matchId&&s.players.every(p=>!Object.hasOwn(p,'role'))));
  const roles=states.map(state=>state.role);
  for(const [role,count] of Object.entries(counts))assert.equal(roles.filter(r=>r===role).length,count,role);
  pass(`host starts match; ${size} clients receive consistent phase and private role assignments`);

  const denied=await request('state');
  assert.equal(denied.status,401,'unauthenticated state access must be rejected');
  pass('private game state remains behind authentication');

  const controller=new AbortController();
  const stream=await fetch(base+'/api/events',{
    headers:{Authorization:`Bearer ${created.body.token}`},
    signal:controller.signal
  });
  assert.equal(stream.status,200);
  const reader=stream.body.getReader();
  let received=false;
  const decoder=new TextDecoder();
  const parser=createSseParser(({event,data})=>{
    if(event!=='message')return;
    const snapshot=JSON.parse(data);
    assert.equal(snapshot.me,states[0].me);
    assert.equal(snapshot.matchId,states[0].matchId);
    assert.equal(snapshot.role,states[0].role);
    assert.equal(snapshot.phase,'night');
    assert.equal(snapshot.players.length,size);
    assert.ok(snapshot.players.every(p=>!('role' in p)));
    received=true;
  });
  const deadline=Date.now()+5000;
  try{
    while(Date.now()<deadline&&!received){
      let timer;
      let part;
      try{
        part=await Promise.race([
          reader.read(),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('SSE first snapshot timeout')),Math.max(1,deadline-Date.now()));})
        ]);
      }finally{clearTimeout(timer);}
      if(part.done)break;
      parser.push(decoder.decode(part.value,{stream:true}));
    }
    assert.ok(received,'SSE must deliver an initial data snapshot');
  }finally{
    await reader.cancel().catch(()=>{});
    controller.abort();
  }
  pass('authenticated SSE delivers initial live game snapshot');
}catch(error){
  console.error(`FAIL production gameplay acceptance: ${error.stack||error}`);
  process.exitCode=1;
}finally{
  console.log(`${checks.length}/5 production gameplay acceptance checks passed`);
}
