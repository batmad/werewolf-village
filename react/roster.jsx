import React from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
// External to the bundle: share the live legacy adapter instance.
import {installRosterAdapter} from './roster-view.js';
const roots=new WeakMap();
function Roster({rows}){return rows.map(row=><div className="player" key={row.id}>{row.label}</div>);}
installRosterAdapter({render(element,rows){let root=roots.get(element);if(!root){root=createRoot(element);roots.set(element,root);}flushSync(()=>root.render(<Roster rows={rows}/>));element.dataset.renderer='react';},release(element){const root=roots.get(element);if(root){root.unmount();roots.delete(element);}delete element.dataset.renderer;}});

// Keep transport, draft, and session ownership in the existing controller.
import {installChatAdapter} from './chat-panel.js';
const chatRoots = new WeakMap();
function ChatLog({rows}) { return rows.map(row => <div key={row.id}>{row.label}</div>); }
installChatAdapter({
 render(element, rows) {
  let root = chatRoots.get(element);
  if (!root) { root = createRoot(element); chatRoots.set(element, root); }
  flushSync(() => root.render(<ChatLog rows={rows}/>));
  element.dataset.renderer = 'react';
  if (rows.length) element.scrollTop = element.scrollHeight;
 },
 release(element) {
  const root = chatRoots.get(element);
  if (root) { root.unmount(); chatRoots.delete(element); }
  delete element.dataset.renderer;
 }
});

import {installHudAdapter} from './hud-view.js';
const hudRoots=new WeakMap();
function HudText({text}) { return <>{text}</>; }
installHudAdapter({
 render(element,text){
  let root=hudRoots.get(element);
  if(!root){root=createRoot(element);hudRoots.set(element,root);}
  flushSync(()=>root.render(<HudText text={text}/>));
  element.dataset.renderer='react';
 },
 release(element){
  const root=hudRoots.get(element);
  if(root){root.unmount();hudRoots.delete(element);}
  delete element.dataset.renderer;
 }
});


import {installActionAdapter} from './action-view.js';
import {installLobbyAdapter} from './lobby-react-view.js';
import {gameSession} from './game-session.js';
const actionRoots=new WeakMap();
function ActionRows({rows}){return rows.map((row,i)=>row.run?<button type="button" key={i} onClick={row.run}>{row.label}</button>:<div key={i}>{row.label}</div>);}
installActionAdapter({render(element,rows){let root=actionRoots.get(element);if(!root){root=createRoot(element);actionRoots.set(element,root);}flushSync(()=>root.render(<ActionRows rows={rows}/>));element.dataset.renderer='react';},release(element){const root=actionRoots.get(element);if(root){root.unmount();actionRoots.delete(element);}delete element.dataset.renderer;}});

function LobbyFields({options,draft,result,onChange,onPreset}){
 const {roleKeys,timerKeys,roleLabels,timerLabels,presets}=options;
 return <><div className="role-presets" aria-label="Preset komposisi role">{Object.entries(presets).map(([key,preset])=><button key={key} type="button" className="secondary" onClick={()=>onPreset(key)}>{preset.label}</button>)}</div>
 {[...roleKeys,...timerKeys].map(key=><label key={key}>{roleLabels[key]??timerLabels[key]??key}<input id={'f_'+key} type="number" min={roleKeys.includes(key)?0:10} max={roleKeys.includes(key)?15:300} value={draft[key]} onChange={e=>onChange(key,e.target.value)}/></label>)}
 <div id="lobbyValidation" className="lobby-validation" role="status" aria-live="polite" data-valid={String(result.valid)}><strong>{result.total}/15 slot pemain · {result.wolves} Werewolf</strong><span>{result.valid?'Komposisi dan timer valid.':result.errors.join(' ')}</span></div></>;
}
installLobbyAdapter(options=>{
 const {root:element,roleKeys,timerKeys,config,validate,document}=options;
 const keys=[...roleKeys,...timerKeys];
 let draft=options.draft??Object.fromEntries(keys.map(key=>[key,String(roleKeys.includes(key)?config.counts[key]:config.durations[key])]));
 const root=createRoot(element);let destroyed=false;
 const listeners=new Set();
 const subscribe=fn=>{listeners.add(fn);return ()=>listeners.delete(fn);};
 const readConfig=()=>Object.fromEntries(keys.map(key=>[key,draft[key]===''?Number.NaN:Number(draft[key])]));
 const refresh=()=>{if(destroyed)return null;const result=validate(readConfig());flushSync(()=>{gameSession.update({configValid:result.valid});for(const fn of listeners)fn();});return result;};
 function change(patch){if(destroyed)return;draft={...draft,...patch};refresh();}
 function LobbySurface(){const current=React.useSyncExternalStore(subscribe,()=>draft);return <LobbyFields options={options} draft={current} result={validate(Object.fromEntries(keys.map(key=>[key,current[key]===''?Number.NaN:Number(current[key])]))) } onChange={(key,value)=>change({[key]:value})} onPreset={key=>{change(Object.fromEntries(Object.entries(options.getPresetCounts(key)).map(([k,v])=>[k,String(v)])));options.onPresetApplied?.(key);}}/>;}
 flushSync(()=>root.render(<LobbySurface/>));
 refresh();element.dataset.renderer='react';
 return {readConfig,refresh,destroy(){if(destroyed)return;destroyed=true;root.unmount();listeners.clear();flushSync(()=>gameSession.update({configValid:false}));delete element.dataset.renderer;}};
});

export {mountShell,mountReactPreferences,updateReactControls,reactComposer,updateReactEntry,updateReactLobbyButtons,mountReactSession} from "./shell.jsx";
