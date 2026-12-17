import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isEditing,canMove,movementVector,gameShortcut} from '../public/input.js';
const day={phase:'day',alive:true};
test('ordinary button focus does not trap movement; editable fields do',()=>{
 assert.equal(canMove(day,true,false,{tagName:'BUTTON'}),true);
 for(const tagName of ['INPUT','TEXTAREA','SELECT'])assert.equal(canMove(day,true,false,{tagName}),false);
 assert.equal(isEditing({tagName:'DIV',isContentEditable:true}),true);
});
test('movement disallowed while disconnected, hidden, dead or outside day',()=>{
 assert.equal(canMove(day,false,false,null),false);
 assert.equal(canMove(day,true,true,null),false);
 assert.equal(canMove({...day,alive:false},true,false,null),false);
 for(const phase of ['night','lobby','vote','end'])assert.equal(canMove({...day,phase},true,false,null),false);
 assert.equal(canMove(null,true,false,null),false);
});
test('diagonal and combined inputs are normalized; aliases never double speed',()=>{
 assert.deepEqual(movementVector(new Set(['d','arrowright'])),[1,0]);
 const v=movementVector(new Set(['d','w']),[1,-1]);
 assert.ok(Math.abs(Math.hypot(...v)-1)<1e-12);assert.ok(v[0]>0&&v[1]<0);
});
test('opposing inputs cancel, deadzone suppresses drift, analog strength retained',()=>{
 assert.equal(movementVector(new Set(['a','d'])),null);
 assert.equal(movementVector(new Set(),[.05,.05]),null);
 assert.deepEqual(movementVector(new Set(),[.4,0]),[.4,0]);
 assert.equal(movementVector(new Set(),[NaN,0]),null);
});

test('game shortcuts preserve browser commands and IME composition',()=>{
 for(const flag of ['ctrlKey','metaKey','altKey','isComposing','defaultPrevented']) {
  for(const key of ['w','a','s','d','e','ArrowLeft'])assert.equal(gameShortcut({key,[flag]:true}),null);
 }
 assert.equal(gameShortcut({key:'W'}),'w');
 assert.equal(gameShortcut({key:'ArrowLeft'}),'arrowleft');
});
