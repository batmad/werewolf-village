import {test} from 'node:test';
import assert from 'node:assert/strict';
import {animatePlayers} from '../public/motion.js';
const p={id:'a',x:100,y:100,alive:true};
test('walking frames depend on distance, not absolute clock',()=>{let c=new Map();animatePlayers([p],c,16.67);let a=animatePlayers([{...p,x:150}],c,16.67)[0];assert.ok(a.rx>100&&a.rx<150);assert.equal(a.direction,2);assert.equal(a.walkFrame,1);let b=animatePlayers([{...p,x:150}],c,0)[0];assert.equal(b.walkFrame,a.walkFrame);});
test('zone changes and large jumps snap immediately',()=>{let c=new Map();animatePlayers([p],c,16);for(const q of [{...p,x:300},{...p,x:305,zone:'hall'}]){let a=animatePlayers([q],c,16)[0];assert.equal(a.rx,q.x);assert.equal(a.moving,false);}});
test('elimination and settled players stop walking',()=>{let c=new Map();animatePlayers([p],c,16);animatePlayers([{...p,x:110}],c,16);let a=animatePlayers([{...p,x:110,alive:false}],c,16)[0];assert.equal(a.moving,false);assert.equal(a.walkFrame,0);assert.equal(a.rx,110);});
test('departed players and invalid coordinates are removed from cache',()=>{let c=new Map();animatePlayers([p,{...p,id:'b'}],c,16);animatePlayers([{...p,x:NaN}],c,16);assert.equal(c.size,0);});
