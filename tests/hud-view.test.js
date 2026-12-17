import test from 'node:test';
import assert from 'node:assert/strict';
import {renderHudText,resetHudText,installHudAdapter} from '../public/hud-view.js';
test('HUD handoff transfers only current text and skips duplicate updates',()=>{
 const a={textContent:''},b={textContent:''},calls=[];
 renderHudText(a,'private role');resetHudText(a);renderHudText(b,'Lobby');renderHudText(b,'Malam');
 assert.equal(a.textContent,'');assert.equal(b.textContent,'Malam');
 installHudAdapter({render(el,text){calls.push([el,text]);el.textContent=text;},release(el){calls.push([el,'release']);}});
 assert.deepEqual(calls,[[b,'Malam']]);renderHudText(b,'Malam');assert.equal(calls.length,1);
 renderHudText(b,'Siang');assert.equal(b.textContent,'Siang');resetHudText(b);assert.equal(b.textContent,'');
 renderHudText(b,'Siang');assert.equal(b.textContent,'Siang');assert.equal(calls.length,4);
});
