import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,finish,plurality,eliminate,win,setPhase} from '../engine.js';
function room(entries,phase='night'){
 const players=new Map(entries.map(([id,role])=>[id,{id,name:id,role,alive:true,potions:{heal:true,poison:true}}]));
 return {players,phase,round:1,actions:new Map(),messages:[],seq:0,config:{durations:{night:10,day:10,vote:10}}};
}
const standard=[['w','wolf'],['v','villager'],['a','villager'],['b','villager'],['c','villager']];
const p=(r,id)=>r.players.get(id);
test('wolf tie and abstention have no victim',()=>{assert.equal(plurality(['a','b']),null);assert.equal(plurality([]),null);assert.equal(plurality(['a','b','a']),'a');let r=room([...standard,['w2','wolf']]);r.actions.set('w','a');r.actions.set('w2','b');advance(r);assert.ok([...r.players.values()].every(x=>x.alive));});
test('seer learns alignment; doctor prevents attack',()=>{let r=room([...standard,['s','seer'],['d','doctor']]);r.actions=new Map([['w','v'],['s','w'],['d','v']]);advance(r);assert.equal(p(r,'s').info,'w: Werewolf');assert.equal(p(r,'v').alive,true);assert.equal(r.phase,'day');assert.equal(r.actions.size,0);});
test('bodyguard substitutes for victim',()=>{let r=room([...standard,['g','bodyguard']]);r.actions=new Map([['w','v'],['g','v']]);advance(r);assert.equal(p(r,'g').alive,false);assert.equal(p(r,'v').alive,true);});
test('witch spends each potion once',()=>{let r=room([...standard,['t','witch']]);r.actions.set('w','v');Object.assign(p(r,'t'),{witchHeal:'v',witchPoison:'a'});advance(r);assert.equal(p(r,'v').alive,true);assert.equal(p(r,'a').alive,false);assert.deepEqual(p(r,'t').potions,{heal:false,poison:false});r.phase='night';p(r,'t').witchHeal='b';r.actions.set('w','b');advance(r);assert.equal(p(r,'b').alive,false);});
test('hunter last shot triggers once on elimination',()=>{let r=room([...standard,['h','hunter']]);p(r,'h').huntTarget='w';r.actions.set('w','h');advance(r);assert.equal(p(r,'h').alive,false);assert.equal(p(r,'w').alive,false);assert.equal(r.winner,'Warga');});
test('Cupid bonds players and cascades death',()=>{let r=room([...standard,['u','cupid']]);p(r,'u').pair=['v','a'];r.actions.set('w','v');advance(r);assert.equal(p(r,'v').lover,'a');assert.equal(p(r,'a').lover,'v');assert.equal(p(r,'a').alive,false);});
test('Jester wins only by direct vote',()=>{let r=room([...standard,['j','jester']],'vote');r.actions.set('a','j');advance(r);assert.equal(r.winner,'Jester');r=room([...standard,['j','jester']]);r.actions.set('w','j');advance(r);assert.equal(r.winner,undefined);});
test('vote tie advances round; wolf parity wins',()=>{let r=room(standard,'vote');r.actions=new Map([['w','a'],['v','b']]);advance(r);assert.equal(r.round,2);assert.equal(r.phase,'night');for(let id of ['a','b','c'])p(r,id).alive=false;assert.equal(finish(r),true);assert.equal(r.winner,'Werewolf');});
test('last surviving lovers win; no survivors handled',()=>{let r=room(standard);for(let id of ['a','b','c'])p(r,id).alive=false;p(r,'w').lover='v';p(r,'v').lover='w';finish(r);assert.equal(r.winner,'Pasangan Cupid');let empty=room(standard);for(let x of empty.players.values())x.alive=false;finish(empty);assert.equal(empty.winner,'Tidak ada penyintas');});
test('hunter shot can end the match after a vote elimination',()=>{let r=room([...standard,['h','hunter']],'vote');p(r,'h').huntTarget='w';for(const id of ['v','a','b'])r.actions.set(id,'h');advance(r);assert.equal(p(r,'h').alive,false);assert.equal(p(r,'w').alive,false);assert.equal(r.winner,'Warga');});
test('mutual hunter targets resolve once without recursive elimination',()=>{let r=room([...standard,['h1','hunter'],['h2','hunter']]);p(r,'h1').huntTarget='h2';p(r,'h2').huntTarget='h1';eliminate(r,p(r,'h1'),'gugur.');assert.equal(p(r,'h1').alive,false);assert.equal(p(r,'h2').alive,false);});
test('elimination cascades are iterative and handle long linked chains',()=>{const entries=Array.from({length:5000},(_,i)=>['p'+i,'hunter']);const r=room(entries);for(let i=0;i<entries.length-1;i++){const player=p(r,'p'+i);player.huntTarget='p'+(i+1);}eliminate(r,p(r,'p0'),'gugur.');assert.ok([...r.players.values()].every(player=>!player.alive));assert.equal(r.messages.length,150);});
test('cyclic Cupid and Hunter cascade terminates without duplicate eliminations',()=>{const r=room([['h1','hunter'],['h2','hunter'],['v','villager']]);p(r,'h1').lover='h2';p(r,'h2').lover='h1';p(r,'h1').huntTarget='v';p(r,'h2').huntTarget='v';eliminate(r,p(r,'h1'),'gugur.');assert.ok([...r.players.values()].every(player=>!player.alive));assert.equal(r.messages.length,3);});


test('doctor protection prevents bodyguard sacrifice on the same target',()=>{
 const r=room([...standard,['d','doctor'],['g','bodyguard']]);
 r.actions=new Map([['w','v'],['d','v'],['g','v']]);
 advance(r);
 assert.equal(p(r,'v').alive,true);
 assert.equal(p(r,'g').alive,true);
 assert.equal(r.phase,'day');
});

test('witch healing and doctor protection are both consumed when stacked',()=>{
 const r=room([...standard,['d','doctor'],['t','witch']]);
 r.actions=new Map([['w','v'],['d','v']]);
 p(r,'t').witchHeal='v';
 advance(r);
 assert.equal(p(r,'v').alive,true);
 assert.equal(p(r,'t').potions.heal,false);
 assert.equal(r.phase,'day');
});

test('witch poison resolves even when the same player is protected from wolf attack',()=>{
 const r=room([...standard,['d','doctor'],['t','witch']]);
 r.actions=new Map([['w','v'],['d','v']]);
 p(r,'t').witchPoison='v';
 advance(r);
 assert.equal(p(r,'v').alive,false);
 assert.ok(r.messages.some(m=>m.text.includes('ramuan')));
 assert.equal(r.phase,'day');
});

test('wolf attack and witch poison cascades do not eliminate a player twice',()=>{
 const r=room([...standard,['t','witch'],['h','hunter']]);
 p(r,'h').huntTarget='a';
 r.actions=new Map([['w','h']]);
 p(r,'t').witchPoison='a';
 advance(r);
 assert.equal(p(r,'h').alive,false);
 assert.equal(p(r,'a').alive,false);
 assert.equal(r.messages.filter(m=>m.text.startsWith('a ')).length,1);
});


test('terminal victory is idempotent and cannot be overwritten by later finish checks',()=>{
 const r=room([...standard,['j','jester']],'vote');
 r.actions.set('a','j');
 advance(r);
 assert.equal(r.phase,'end');
 assert.equal(r.winner,'Jester');
 const messageCount=r.messages.length;
 assert.equal(finish(r),true);
 assert.equal(r.winner,'Jester');
 assert.equal(r.messages.length,messageCount);
});
test('repeated win calls do not append duplicate terminal messages',()=>{
 const r=room(standard);
 assert.equal(win(r,'Warga'),true);
 const count=r.messages.length;
 assert.equal(win(r,'Werewolf'),true);
 assert.equal(r.winner,'Warga');
 assert.equal(r.messages.length,count);
});


test('terminal room rejects phase changes, eliminations and further advancement',()=>{
 const r=room([...standard,['j','jester']],'vote');
 r.actions.set('a','j');
 advance(r);
 assert.equal(r.phase,'end');
 const winner=r.winner;
 const aliveBefore=[...r.players.values()].map(q=>[q.id,q.alive]);
 const messagesBefore=r.messages.length;
 eliminate(r,p(r,'w'),'late elimination');
 setPhase(r,'night');
 advance(r);
 assert.equal(r.phase,'end');
 assert.equal(r.winner,winner);
 assert.deepEqual([...r.players.values()].map(q=>[q.id,q.alive]),aliveBefore);
 assert.equal(r.messages.length,messagesBefore);
});

test('terminal victory clears obsolete pending actions',()=>{
 const r=room(standard);r.actions.set('a','w');win(r,'Warga');assert.equal(r.actions.size,0);
});
