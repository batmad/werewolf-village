import {test} from 'node:test';
import assert from 'node:assert/strict';
import {view} from '../snapshot.js';
const now=10000;
function fixture(){const players=[{id:'a',role:'villager',alive:true,zone:'village'},{id:'b',role:'wolf',alive:true,zone:'hall'},{id:'c',role:'wolf',alive:true,zone:'village'},{id:'d',role:'seer',alive:false,zone:'village'}].map(p=>({...p,name:p.id,x:10,y:20,last:now,emote:{id:'wave',until:now+1000},info:'private-'+p.id}));return {players:new Map(players.map(p=>[p.id,p])),phase:'day',actions:new Map([['b','a']]),messages:['system','village','wolf','ghost'].map(channel=>({channel,text:channel}))};}
test('living viewer cannot retrieve ghost or cross-zone coordinates and emotes',()=>{const r=fixture(),s=view(r,r.players.get('a'),now);for(const id of ['b','d'])for(const key of ['x','y','emote'])assert.ok(!Object.hasOwn(s.players.find(p=>p.id===id),key));assert.equal(s.players.find(p=>p.id==='c').x,10);assert.equal(s.players.find(p=>p.id==='c').emote.id,'wave');assert.equal(s.players.length,4);});
test('role, actions and private messages are scoped independently per viewer',()=>{const r=fixture();for(const [id,channels] of [['a',['system','village']],['b',['system','village','wolf']],['d',['system','village','ghost']]]){const s=view(r,r.players.get(id),now);assert.equal(s.privateInfo,'private-'+id);assert.equal(s.selected,id==='b'?'a':null);assert.deepEqual(s.messages.map(m=>m.channel),channels);assert.ok(s.players.every(p=>!Object.hasOwn(p,'role')&&!Object.hasOwn(p,'info')));assert.deepEqual(s.wolfTeam,id==='b'?['b','c']:[]);}const ghost=view(r,r.players.get('d'),now);assert.equal(ghost.players.find(p=>p.id==='d').x,10);});
test('end phase reveals roles while retaining coordinate zone boundaries',()=>{const r=fixture();r.phase='end';const s=view(r,r.players.get('a'),now);assert.deepEqual(s.players.map(p=>p.role),['villager','wolf','wolf','seer']);assert.ok(!Object.hasOwn(s.players[1],'x'));});

test('viewer snapshots never expose another player private role state or action payload',()=>{const r=fixture();const s=view(r,r.players.get('a'),now);for(const other of s.players){assert.ok(!Object.hasOwn(other,'role'));assert.ok(!Object.hasOwn(other,'info'));assert.ok(!Object.hasOwn(other,'potions'));assert.ok(!Object.hasOwn(other,'huntTarget'));assert.ok(!Object.hasOwn(other,'witchHeal'));assert.ok(!Object.hasOwn(other,'witchPoison'));}assert.deepEqual(s.wolfTeam,[]);});
test('dead non-wolf receives ghost channel but never wolf channel',()=>{const r=fixture();r.messages.push({channel:'wolf',text:'secret wolf plan'},{channel:'ghost',text:'ghost room'});const s=view(r,r.players.get('d'),now);assert.ok(s.messages.some(m=>m.channel==='ghost'));assert.ok(!s.messages.some(m=>m.channel==='wolf'));assert.ok(!s.wolfTeam.length);});


test('eliminated wolf loses living wolf roster and private wolf channel',()=>{
 const r=fixture();
 const deadWolf=r.players.get('b');
 deadWolf.alive=false;
 r.messages.push({channel:'wolf',text:'living wolf strategy'},{channel:'ghost',text:'ghost discussion'});
 const s=view(r,deadWolf,now);
 assert.deepEqual(s.wolfTeam,[]);
 assert.ok(s.messages.some(m=>m.channel==='ghost'));
 assert.ok(!s.messages.some(m=>m.channel==='wolf'));
});


test('living Werewolf roster excludes eliminated teammates',()=>{
 const r=fixture();
 r.players.get('c').alive=false;
 const s=view(r,r.players.get('b'),now);
 assert.deepEqual(s.wolfTeam,['b']);
 assert.ok(!s.messages.some(m=>m.channel==='ghost'));
});
