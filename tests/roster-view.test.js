import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rosterRows,renderRoster,installRosterAdapter} from '../public/roster-view.js';
test('roster preserves host, readiness and offline labels as plain text',()=>{
 const players=[{id:'a',name:'<img>',ready:true,online:false},{id:'b',name:'B',ready:false,online:true}];
 const root={ownerDocument:{createElement:()=>({})},replaceChildren(...children){this.children=children;}};
 renderRoster(root,players,'a');assert.equal(root.children[0].textContent,'<img> · Host — Siap · offline');
 const calls=[];installRosterAdapter((el,rows)=>calls.push([el,rows]));assert.equal(root.children.length,0);assert.deepEqual(calls[0][1],rosterRows(players,'a'));
 renderRoster(root,players.slice(1),'b');assert.equal(calls[1][1][0].label,'B · Host — Belum siap');assert.throws(()=>installRosterAdapter(()=>{}));
});
