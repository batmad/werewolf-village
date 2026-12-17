import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawPlayerLabel} from '../public/player-label.js';
test('player nameplate draws contrast plate, connection marker, and readable label',()=>{
 const calls=[]; const ctx={save(){calls.push('save')},restore(){calls.push('restore')},fillRect(...a){calls.push(['fillRect',...a])},strokeRect(...a){calls.push(['strokeRect',...a])},beginPath(){},arc(...a){calls.push(['arc',...a])},fill(){},strokeText(...a){calls.push(['strokeText',...a])},fillText(...a){calls.push(['fillText',...a])},measureText(s){return {width:s.length*6}}};
 drawPlayerLabel(ctx,'Raven',100,120,{self:true,online:false});
 assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='strokeRect'));
 assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='arc'));
 assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='fillText'&&x[1]==='Raven'));
 assert.equal(calls[0],'save');assert.equal(calls.at(-1),'restore');
});
test('player nameplate safely truncates long or missing names',()=>{
 const labels=[];const ctx={save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},strokeText(s){labels.push(s)},fillText(s){labels.push(s)},measureText(s){return {width:s.length*7}}};
 drawPlayerLabel(ctx,'A'.repeat(80),0,0);drawPlayerLabel(ctx,null,0,0);
 assert.ok(labels.every(s=>s.length<=24));
});
