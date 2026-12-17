import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lobbyStartGuidance} from '../public/hud.js';

const base={phase:'lobby',config:{n:5},players:[]};
test('lobby guidance reports how many players are still needed',()=>{
 assert.equal(lobbyStartGuidance(base),'Menunggu 5 pemain bergabung (0/5).');
 assert.equal(lobbyStartGuidance({...base,players:[{ready:false},{ready:false}]}),'Menunggu 3 pemain bergabung (2/5).');
});
test('lobby guidance reports waiting players after room is full',()=>{
 const players=Array.from({length:5},(_,i)=>({ready:i<3}));
 assert.equal(lobbyStartGuidance({...base,players}),'Menunggu 2 pemain menyatakan siap.');
});
test('lobby guidance allows host to start only when all slots are ready',()=>{
 const players=Array.from({length:5},()=>({ready:true}));
 assert.equal(lobbyStartGuidance({...base,players}),'Semua pemain siap. Host dapat memulai pertandingan.');
});
test('lobby guidance fails safely for over-capacity and non-lobby states',()=>{
 assert.equal(lobbyStartGuidance({...base,players:Array.from({length:6},()=>({ready:true}))}),'Jumlah pemain melebihi kapasitas room.');
 assert.equal(lobbyStartGuidance({...base,phase:'night'}),'');
 assert.equal(lobbyStartGuidance(null),'');
});
