import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountLobbyForm} from '../public/lobby-form.js';
import {ROLE_PRESETS,presetCounts} from '../public/presets.js';
import {validateLobbyConfig} from '../public/lobby-validation.js';

class FakeElement {
  constructor(tag='div') {
    this.tagName=tag.toUpperCase(); this.children=[]; this.dataset={};
    this.attributes={}; this.listeners={}; this.textContent=''; this.value='';
    this.id=''; this.disabled=false; this.className=''; this.type='';
  }
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=[...items];}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  removeEventListener(type,fn){this.listeners[type]=(this.listeners[type]??[]).filter(x=>x!==fn);}
  dispatch(type){for(const fn of this.listeners[type]??[])fn({target:this});}
  querySelector(selector){return this.children.find(x=>selector==='#lobbyValidation'&&x.id==='lobbyValidation')??null;}
  get valueAsNumber(){return this.value===''?Number.NaN:Number(this.value);}
}
class FakeDocument {
  constructor(){this.save=new FakeElement('button');}
  createElement(tag){return new FakeElement(tag);}
  getElementById(id){return id==='save'?this.save:null;}
}
const config={counts:{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},durations:{night:60,day:120,vote:30}};
const roleKeys=Object.keys(config.counts),timerKeys=Object.keys(config.durations);
const labels={villager:'Warga',wolf:'Werewolf',seer:'Peramal',doctor:'Dokter',witch:'Penyihir',hunter:'Pemburu',bodyguard:'Pengawal',cupid:'Cupid',jester:'Jester'};
function mount(){
  const document=new FakeDocument(),root=new FakeElement();
  const applied=[];
  const controller=mountLobbyForm({document,root,config,roleKeys,timerKeys,roleLabels:labels,timerLabels:{night:'Malam',day:'Siang',vote:'Voting'},presets:ROLE_PRESETS,getPresetCounts:presetCounts,validate:validateLobbyConfig,onPresetApplied:key=>applied.push(key)});
  return {document,root,controller,applied};
}

test('lobby form renders all fields, accessible validation summary and valid initial state',()=>{
  const {document,root,controller}=mount();
  assert.equal(root.children.length,roleKeys.length+timerKeys.length+2);
  assert.equal(root.children[0].attributes['aria-label'],'Preset komposisi role');
  const summary=root.querySelector('#lobbyValidation');
  assert.equal(summary.attributes['aria-live'],'polite');
  assert.equal(summary.dataset.valid,'true');
  assert.equal(document.save.disabled,false);
  assert.deepEqual(controller.readConfig(),{...config.counts,...config.durations});
});

test('lobby form updates validation and disables save for invalid player count',()=>{
  const {document,root,controller}=mount();
  const villager=root.children.find(x=>x.children?.[0]?.id==='f_villager').children[0];
  villager.value='0'; villager.dispatch('input');
  assert.equal(root.querySelector('#lobbyValidation').dataset.valid,'false');
  assert.equal(document.save.disabled,true);
  villager.value='2'; villager.dispatch('input');
  assert.equal(root.querySelector('#lobbyValidation').dataset.valid,'true');
  assert.equal(document.save.disabled,false);
  assert.equal(controller.refresh().valid,true);
});

test('preset buttons update role counts and invoke confirmation callback',()=>{
  const {root,controller,applied}=mount();
  const presetGroup=root.children[0];
  const standard=presetGroup.children.find(x=>x.textContent===ROLE_PRESETS.standard8.label);
  standard.dispatch('click');
  assert.equal(controller.readConfig().villager,3);
  assert.equal(controller.readConfig().wolf,2);
  assert.equal(controller.readConfig().witch,1);
  assert.deepEqual(applied,['standard8']);
  assert.equal(root.querySelector('#lobbyValidation').dataset.valid,'true');
});

test('destroy removes generated controls and registered input listeners',()=>{
  const {root,controller}=mount();
  const field=root.children.find(x=>x.children?.[0]?.id==='f_villager').children[0];
  assert.equal(field.listeners.input.length,1);
  controller.destroy();
  assert.equal(root.children.length,0);
  assert.equal(field.listeners.input.length,0);
});

 test('destroyed controller cannot alter a remounted lobby or fire preset callbacks',()=>{
  const {document,root,controller,applied}=mount();
  const oldPreset=root.children[0].children[0];
  controller.destroy();
  const next=mountLobbyForm({document,root,config,roleKeys,timerKeys,roleLabels:labels,timerLabels:{},presets:ROLE_PRESETS,getPresetCounts:presetCounts,validate:validateLobbyConfig});
  oldPreset.dispatch('click');
  assert.equal(oldPreset.listeners.click.length,0);
  assert.deepEqual(applied,[]);
  assert.equal(controller.refresh(),null);
  controller.destroy();
  assert.equal(root.querySelector('#lobbyValidation').dataset.valid,'true');
  assert.equal(document.save.disabled,false);
  assert.deepEqual(next.readConfig(),{...config.counts,...config.durations});
  next.destroy();
});
