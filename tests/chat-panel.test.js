import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountChatPanel} from '../public/chat-panel.js';

class FakeElement {
  constructor(ownerDocument=null) { this.ownerDocument=ownerDocument; this.children=[]; this.listeners={}; this.attributes={}; this.hidden=false; this.value=''; this.textContent=''; this.scrollHeight=0; this.scrollTop=0; this.disabled=false; this.focused=false; }
  addEventListener(type,fn) { (this.listeners[type]??=[]).push(fn); }
  removeEventListener(type,fn) { this.listeners[type]=(this.listeners[type]??[]).filter(x=>x!==fn); }
  dispatch(type,event={}) { for(const fn of this.listeners[type]??[]) fn({preventDefault(){},...event}); }
  setAttribute(k,v) { this.attributes[k]=v; }
  replaceChildren(...items) { this.children=[...items]; }
  append(item) { this.children.push(item); }
  createElement(tag) { return new FakeElement(this); }
  querySelector() { return this.submitButton??null; }
  focus() { this.focused=true; }
}
function fixture(send=async()=>true) {
  const doc=new FakeElement();
  const chat=new FakeElement(doc),toggle=new FakeElement(doc),form=new FakeElement(doc),input=new FakeElement(doc),messages=new FakeElement(doc);
  const submitButton=new FakeElement(doc); form.submitButton=submitButton;
  const panel=mountChatPanel({chat,toggle,form,input,messages,send});
  return {chat,toggle,form,input,messages,submitButton,panel};
}

test('chat toggle synchronizes visibility and accessible expanded state',()=>{
  const f=fixture();
  f.toggle.dispatch('click');
  assert.equal(f.chat.hidden,true);
  assert.equal(f.toggle.attributes['aria-expanded'],'false');
  f.toggle.dispatch('click');
  assert.equal(f.chat.hidden,false);
  assert.equal(f.toggle.attributes['aria-expanded'],'true');
});

test('renders chat messages with safe text and wolf/ghost channel labels',()=>{
  const f=fixture();
  f.panel.render([{id:'1',channel:'wolf',name:'A',text:'<script>'},{id:'2',channel:'ghost',name:'B',text:'hello'},{id:'3',channel:'public',name:'C',text:'hi'}]);
  assert.deepEqual(f.messages.children.map(x=>x.textContent),['[Wolf] A: <script>','[Ghost] B: hello','C: hi']);
  assert.equal(f.messages.scrollTop,f.messages.scrollHeight);
});

test('avoids unnecessary rerender and clears the log when chat is empty',()=>{
  const f=fixture();
  f.panel.render([{id:'a',channel:'public',name:'A',text:'one'}]);
  const first=f.messages.children[0];
  f.panel.render([{id:'a',channel:'public',name:'A',text:'edited'}]);
  assert.equal(f.messages.children[0],first);
  f.panel.render([]);
  assert.equal(f.messages.children.length,0);
});

test('submits message, clears input only on success and prevents blank/duplicate sends',async()=>{
  let calls=0,release;
  const f=fixture(async text=>{calls++;assert.equal(text,' hello ');await new Promise(resolve=>release=resolve);return true;});
  f.input.value='   ';
  f.form.dispatch('submit');
  assert.equal(calls,0);
  assert.equal(f.input.focused,true);
  f.input.value=' hello ';
  const first=f.form.dispatch('submit');
  await Promise.resolve();
  assert.equal(f.submitButton.disabled,true);
  f.form.dispatch('submit');
  assert.equal(calls,1);
  release();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.input.value,'');
  assert.equal(f.submitButton.disabled,false);
});

test('keeps draft text when sending fails and destroy detaches listeners',async()=>{
  const f=fixture(async()=>false);
  f.input.value='draft';
  f.form.dispatch('submit');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.input.value,'draft');
  f.panel.destroy();
  assert.equal(f.toggle.listeners.click.length,0);
  assert.equal(f.form.listeners.submit.length,0);
});

 test('preserves a new draft typed while an earlier message is sending',async()=>{
  let release;
  const f=fixture(()=>new Promise(resolve=>release=resolve));
  f.input.value='first';
  f.form.dispatch('submit');
  f.input.value='next message';
  release(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.input.value,'next message');
  assert.equal(f.submitButton.disabled,false);
});

test('session reset clears private chat and invalidates an earlier pending send',async()=>{
  const releases=[];
  const f=fixture(()=>new Promise(resolve=>releases.push(resolve)));
  f.panel.render([{id:'old',channel:'wolf',name:'A',text:'secret'}]);
  f.input.value='same'; f.form.dispatch('submit');
  f.panel.reset();
  assert.equal(f.messages.children.length,0);
  assert.equal(f.chat.hidden,true);
  assert.equal(f.input.value,'');
  f.input.value='same'; f.form.dispatch('submit');
  releases[0](true); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.input.value,'same'); assert.equal(f.submitButton.disabled,true);
  releases[1](true); await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.input.value,''); assert.equal(f.submitButton.disabled,false);
});

test('destroyed chat controller cannot mutate a replacement draft or log',async()=>{
  let release;
  const f=fixture(()=>new Promise(resolve=>release=resolve));
  f.input.value='draft'; f.form.dispatch('submit');
  f.panel.destroy();
  f.input.value='draft'; f.submitButton.disabled=true;
  release(true); await new Promise(resolve=>setImmediate(resolve));
  f.panel.render([{id:'late',channel:'public',name:'A',text:'late'}]);
  assert.equal(f.input.value,'draft'); assert.equal(f.submitButton.disabled,true);
  assert.equal(f.messages.children.length,0);
});

test('chat signatures distinguish IDs containing commas',()=>{
  const f=fixture();
  f.panel.render([{id:'a,b',channel:'public',name:'A',text:'one'}]);
  f.panel.render([{id:'a',channel:'public',name:'A',text:'two'},{id:'b',channel:'public',name:'B',text:'three'}]);
  assert.equal(f.messages.children.length,2);
  f.panel.destroy();
});
