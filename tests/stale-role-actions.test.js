import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('all role-specific actions reject stale match/phase/round stamps after a phase transition',{timeout:18000},async()=>{
  const child=spawn(process.execPath,['server.js'],{
    cwd:process.cwd(),
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',NO_COLOR:'1',FORCE_COLOR:'0'},
    stdio:['ignore','pipe','inherit']
  });
  let base;
  try{
    let output='';
    const deadline=Date.now()+7000;
    while(!/Werewolf listening \d+/.test(output)){
      if(Date.now()>deadline)throw new Error(`server startup timeout: ${output}`);
      const [chunk]=await once(child.stdout,'data');
      output+=String(chunk);
    }
    const match=output.match(/Werewolf listening (\d+)/);
    assert.ok(match);
    base=`http://127.0.0.1:${match[1]}`;

    async function action(name,data={},token=''){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
        body:JSON.stringify({action:name,...data})
      });
      return {status:response.status,body:await response.json()};
    }

    const config={villager:2,wolf:1,seer:0,doctor:1,witch:1,hunter:1,bodyguard:0,cupid:1,jester:0,night:10,day:10,vote:10};
    const created=await action('create',{name:'Host',config});
    assert.equal(created.status,200,JSON.stringify(created.body));
    const clients=[created.body];
    for(let i=1;i<7;i++){
      const joined=await action('join',{name:`Player${i+1}`,code:created.body.code});
      assert.equal(joined.status,200,JSON.stringify(joined.body));
      clients.push(joined.body);
    }
    for(const client of clients)assert.equal((await action('ready',{ready:true},client.token)).status,200);
    const beforeStart=await action('state',{},created.body.token); assert.equal(beforeStart.body.config.n,7); assert.equal(beforeStart.body.players.length,7); assert.ok(beforeStart.body.players.every(p=>p.ready)); const started=await action('start',{},created.body.token); assert.equal(started.status,200,JSON.stringify(started.body));
    const initial=(await action('state',{},created.body.token)).body;
    assert.equal(initial.phase,'night');
    assert.ok(initial.matchId);
    const stale={expectedMatchId:initial.matchId,expectedPhase:'night',expectedRound:initial.round};

    let phase='night';
    for(let attempt=0;attempt<90&&phase==='night';attempt++){
      await new Promise(resolve=>setTimeout(resolve,150));
      const state=await action('state',{},created.body.token);
      assert.equal(state.status,200);
      phase=state.body.phase;
    }
    assert.equal(phase,'day','server must advance after the 10-second night timer');

    const cases=[
      ['act',{target:clients[1].id},clients[0]],
      ['pair',{targets:[clients[1].id,clients[2].id]},clients[3]],
      ['potion',{kind:'heal',target:clients[1].id},clients[4]],
      ['hunt',{target:clients[1].id},clients[5]]
    ];
    for(const [name,data,client] of cases){
      const result=await action(name,{...data,...stale},client.token);
      assert.equal(result.status,409,`${name} must reject a stale phase stamp: ${JSON.stringify(result.body)}`);
    }
  }finally{
    if(child.exitCode===null){
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
});
