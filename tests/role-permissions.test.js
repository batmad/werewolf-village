import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('server enforces role-specific night abilities and target restrictions',async()=>{
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
  try{
    const [chunk]=await once(child.stdout,'data');
    const match=String(chunk).match(/listening (\d+)/);
    assert.ok(match,'server announces ephemeral port');
    const url=`http://127.0.0.1:${match[1]}`;
    async function call(action,data={},client){
      const response=await fetch(url+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${client?.token||''}`},
        body:JSON.stringify({action,...data})
      });
      return [response.status,await response.json()];
    }
    const config={villager:7,wolf:1,seer:1,doctor:1,witch:1,hunter:1,bodyguard:1,cupid:1,jester:1,night:10,day:10,vote:10};
    const [created,host]=await call('create',{name:'RoleHost',config});
    assert.equal(created,200);
    const clients=[host];
    for(let i=1;i<15;i++){
      const [status,client]=await call('join',{name:`RolePlayer${i}`,code:host.code});
      assert.equal(status,200);clients.push(client);
    }
    for(const client of clients)assert.equal((await call('ready',{ready:true},client))[0],200);
    assert.equal((await call('start',{},host))[0],200);
    const states=await Promise.all(clients.map(async client=>(await call('state',{},client))[1]));
    assert.equal(new Set(states.map(s=>s.role)).size,9,'all nine roles are represented');
    assert.equal(states.filter(s=>s.role==='villager').length,7);
    const roster=states.map((s,i)=>({...s,id:clients[i].id}));
    const byRole=Object.fromEntries(roster.map((s,i)=>[s.role,{...clients[i],...s}]));
    const targets=roster.filter(s=>s.role!=='wolf');
    const other=(self)=>targets.find(p=>p.id!==self.id);
    const stamp={expectedMatchId:states[0].matchId,expectedPhase:'night',expectedRound:1};

    // Villagers and Jester cannot submit night actions.
    for(const role of ['villager','jester']){
      const player=byRole[role];
      assert.equal((await call('act',{...stamp,target:other(player).id},player))[0],400,`${role} cannot use night act`);
    }
    // Each special role can only use its own dedicated action.
    for(const [role,action,data] of [
      ['hunter','hunt',{target:other(byRole.hunter).id}],
      ['cupid','pair',{targets:[other(byRole.cupid).id,roster.find(s=>s.id!==byRole.cupid.id&&s.id!==other(byRole.cupid).id).id]}],
      ['witch','potion',{kind:'heal',target:other(byRole.witch).id}]
    ]){
      const player=byRole[role];
      for(const otherRole of roster.map(s=>s.role).filter(r=>r!==role)){
        const client=byRole[otherRole];
        const status=(await call(action,{...stamp,...data},client))[0];
        assert.equal(status,400,`${otherRole} cannot use ${action}`);
      }
      assert.equal((await call(action,{...stamp,...data},player))[0],200,`${role} can use ${action}`);
    }
    // Core night actions enforce role-specific self/teammate restrictions.
    const wolf=byRole.wolf, seer=byRole.seer, doctor=byRole.doctor, bodyguard=byRole.bodyguard;
    assert.equal((await call('act',{...stamp,target:wolf.id},wolf))[0],400,'wolf cannot target itself/own team');
    assert.equal((await call('act',{...stamp,target:seer.id},seer))[0],400,'seer cannot inspect itself');
    assert.equal((await call('act',{...stamp,target:bodyguard.id},bodyguard))[0],400,'bodyguard cannot guard itself');
    assert.equal((await call('act',{...stamp,target:other(wolf).id},wolf))[0],200);
    assert.equal((await call('act',{...stamp,target:other(seer).id},seer))[0],200);
    assert.equal((await call('act',{...stamp,target:other(doctor).id},doctor))[0],200);
    assert.equal((await call('act',{...stamp,target:other(bodyguard).id},bodyguard))[0],200);

    // Hunter can preselect a final-shot target during night/day, but not during voting.
    async function waitForPhase(phase){
      for(let attempt=0;attempt<80;attempt++){
        const [status,state]=await call('state',{},host);
        assert.equal(status,200);
        if(state.phase===phase)return state;
        await new Promise(resolve=>setTimeout(resolve,200));
      }
      assert.fail(`timed out waiting for ${phase}`);
    }
    await waitForPhase('day');
    const dayStamp={expectedMatchId:states[0].matchId,expectedPhase:'day',expectedRound:1};
    assert.equal((await call('hunt',{...dayStamp,target:other(byRole.hunter).id},byRole.hunter))[0],200,
      'Hunter can set a target during day');
    await waitForPhase('vote');
    const voteStamp={expectedMatchId:states[0].matchId,expectedPhase:'vote',expectedRound:1};
    assert.equal((await call('hunt',{...voteStamp,target:other(byRole.hunter).id},byRole.hunter))[0],400,
      'Hunter cannot set or replace a target during voting');
    assert.equal((await call('hunt',{...dayStamp,target:other(byRole.hunter).id},byRole.hunter))[0],409,
      'stale Hunter action from day is rejected during voting');
  }finally{
    child.kill();
  }
});
