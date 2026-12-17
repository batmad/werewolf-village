import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountChatPanel,installChatAdapter} from '../public/chat-panel.js';
function fixture(){
 const doc={createElement:()=>({})};
 const el=()=>({ownerDocument:doc,children:[],replaceChildren(){this.children=[];},append(x){this.children.push(x);},querySelector(){return null;},addEventListener(){},removeEventListener(){},setAttribute(){}});
 const messages=el(); const panel=mountChatPanel({chat:el(),toggle:el(),form:el(),input:el(),messages,send:async()=>true});return {messages,panel};
}
test('late React adapter receives current rows only; reset and destroy release private messages',()=>{
 const old=fixture(), active=fixture(), disposed=fixture();
 const msg=(id,text)=>[{id,channel:'wolf',name:'A',text}];
 old.panel.render(msg('old','private'));old.panel.reset();
 disposed.panel.render(msg('disposed','private'));disposed.panel.destroy();
 active.panel.render(msg('live','<img>'));
 const renders=[],releases=[];
 installChatAdapter({render:(root,rows)=>renders.push({root,rows}),release:root=>releases.push(root)});
 assert.equal(renders.length,1);assert.equal(renders[0].root,active.messages);assert.deepEqual(renders[0].rows,[{id:'live',label:'[Wolf] A: <img>'}]);
 active.panel.reset();assert.deepEqual(releases,[active.messages]);
 active.panel.render(msg('new','new session'));assert.equal(renders.length,2);
 active.panel.destroy();assert.equal(releases.length,2);
 active.panel.render(msg('late','private'));assert.equal(renders.length,2);
 assert.throws(()=>installChatAdapter({}));
});
