import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';

// Mount before native transport listeners; React owns composer and control state.
let entryState={name:'',code:'',password:'',busy:false};
const entryListeners=new Set();
const subscribeEntry=fn=>{entryListeners.add(fn);return ()=>entryListeners.delete(fn);};
export function updateReactEntry(patch){entryState={...entryState,...patch};flushSync(()=>{for(const fn of entryListeners)fn();});}
function Entry(){const view=React.useSyncExternalStore(subscribeEntry,()=>entryState);return <><label>Nama pemain<input id="name" maxLength={24} required placeholder="Nama karakter" value={view.name} onChange={e=>updateReactEntry({name:e.target.value})}/></label><div className="split"><button type="button" id="create" disabled={view.busy}>Buat room</button><button type="submit" className="secondary" disabled={view.busy}>Gabung room</button></div><label>Kode undangan<input id="code" maxLength={6} placeholder="ABC123" value={view.code} onChange={e=>updateReactEntry({code:e.target.value})}/></label><label>Password room (opsional)<input id="password" type="password" maxLength={64} autoComplete="off" placeholder="Untuk room privat" value={view.password} onChange={e=>updateReactEntry({password:e.target.value})}/></label></>;}
let lobbyButtons={ready:false,host:false,canStart:false};
const lobbyButtonListeners=new Set();
const subscribeLobbyButtons=fn=>{lobbyButtonListeners.add(fn);return ()=>lobbyButtonListeners.delete(fn);};
export function updateReactLobbyButtons(patch){const next={...lobbyButtons,...patch};if(Object.keys(next).every(k=>next[k]===lobbyButtons[k]))return;lobbyButtons=next;flushSync(()=>{for(const fn of lobbyButtonListeners)fn();});}
function LobbyButtons(){const view=React.useSyncExternalStore(subscribeLobbyButtons,()=>lobbyButtons);return <><button id="ready">{view.ready?'Batalkan siap':'Siap'}</button><button id="start" hidden={!view.host} disabled={!view.canStart}>Mulai</button></>;}
let composerState={draft:'',sending:false};
const composerListeners=new Set();
function subscribeComposer(fn){composerListeners.add(fn);return ()=>composerListeners.delete(fn);}
function patchComposer(patch){const next={...composerState,...patch};if(next.draft===composerState.draft&&next.sending===composerState.sending)return;composerState=next;flushSync(()=>{for(const fn of composerListeners)fn();});}
export const reactComposer={read:()=>composerState.draft,write:draft=>patchComposer({draft}),setSending:sending=>patchComposer({sending}),readExpanded:()=>!gameSession.getSnapshot().chatHidden,setExpanded:chatExpanded=>{flushSync(()=>gameSession.update({chatHidden:!chatExpanded}));updateReactControls({chatExpanded});}};
function Composer(){const view=React.useSyncExternalStore(subscribeComposer,()=>composerState);return <><input aria-label="Pesan chat" id="message" maxLength={240} placeholder="Kirim pesan" value={view.draft} onChange={e=>patchComposer({draft:e.target.value})}/><button type="submit" disabled={view.sending}>Kirim</button></>;}
const PreferencesHost=React.memo(function PreferencesHost(){return <div id="gameOptions" data-preferences-host="true"/>;});
const defaultControls={inspectLabel:"",emoteVisible:false,skillVisible:false,skillLabel:"Skill / Vote",skillExpanded:false,chatExpanded:false};
let controlState=defaultControls;const controlListeners=new Set();
function subscribeControls(fn){controlListeners.add(fn);return ()=>controlListeners.delete(fn);}
export function updateReactControls(patch){const next={...controlState,...patch};if(Object.keys(next).every(k=>next[k]===controlState[k]))return;controlState=next;flushSync(()=>{for(const fn of controlListeners)fn();});}
function Controls(){const view=React.useSyncExternalStore(subscribeControls,()=>controlState);return <><PreferencesHost/><button id="inspect" className="secondary" hidden={!view.inspectLabel}>{view.inspectLabel||"Interaksi"}</button><label id="emoteControl" hidden={!view.emoteVisible}>Emote <select id="emote" defaultValue=""><option value="">Pilih</option><option value="wave">Halo!</option><option value="think">Hmm...</option><option value="agree">Setuju</option><option value="question">Kenapa?</option><option value="laugh">Haha!</option></select></label><button id="skill" aria-controls="actionPanel" aria-expanded={view.skillExpanded} hidden={!view.skillVisible}>{view.skillLabel}</button><button id="chatToggle" className="secondary" aria-controls="chat" aria-expanded={view.chatExpanded}>Chat</button></>;}
function HeroTitle(){return <>Werewolf<br/><em>Village</em></>;}
function HomeFeatures(){return <><span>5–15 pemain</span><span>9 role</span><span>HP &amp; PC</span></>;}
function SaveConfig(){const valid=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().configValid);return <button id="save" className="secondary" disabled={!valid}>Simpan pengaturan</button>;}
function LobbyTitle(){return <>Balai desa · Lobby</>;}
const roots=new WeakMap();
export function mountShell(document){
 const surfaces=[[document.getElementById('entry'),Entry],[document.getElementById('chatForm'),Composer],[document.querySelector('.controls'),Controls],[document.querySelector('#home h1'),HeroTitle],[document.querySelector('.home-features'),HomeFeatures],[document.querySelector('#lobby h2'),LobbyTitle],[document.getElementById('ready')?.parentElement,LobbyButtons],[document.getElementById('saveHost'),SaveConfig]];
 if(surfaces.some(([element])=>!element))throw Error('Missing shell surface');
 for(const [element,Component] of surfaces){
  if(roots.has(element))continue;
  const values=Array.from(element.querySelectorAll('input,select'),node=>[node.id,node.value]);
  const activeId=document.activeElement?.id;
  if(Component===Entry)entryState={...entryState,...Object.fromEntries(values.filter(([id])=>['name','code','password'].includes(id)))};
  if(Component===Composer)composerState={draft:values.find(([id])=>id==='message')?.[1]??'',sending:false};
  const root=createRoot(element);roots.set(element,root);
  flushSync(()=>root.render(<Component/>));
  for(const [id,value] of values){const node=document.getElementById(id);if(node&&Component!==Composer&&Component!==Entry)node.value=value;}
  if(activeId&&element.contains(document.getElementById(activeId)))document.getElementById(activeId).focus();
  element.dataset.renderer='react';
 }
}

// The settings subtree is owned by React state, not imperative DOM mutations.
function Preferences({initial,callbacks}){
 const [quality,setQuality]=React.useState(initial.quality);
 const [volume,setVolume]=React.useState(initial.volume);
 const [audio,setAudio]=React.useState(initial.audio);
 const [busy,setBusy]=React.useState(false);
 const lock=React.useRef(false);
 async function audioClick(){if(lock.current)return;lock.current=true;setBusy(true);try{setAudio(await callbacks.onAudio());}finally{lock.current=false;setBusy(false);}}
 return <details><summary>Pengaturan</summary><div className="options-panel panel"><label className="quality-label">Grafis <select id="quality" aria-label="Kualitas grafis" value={quality} onChange={e=>{const value=e.target.value;callbacks.onQuality(value);setQuality(value);}}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><button id="audioToggle" type="button" className="secondary" disabled={busy} aria-pressed={audio} onClick={audioClick}>{audio?'Suara: aktif':'Suara: mati'}</button><label className="volume-label" htmlFor="volume">Volume <output id="volumeValue" htmlFor="volume">{volume}%</output></label><input id="volume" type="range" min="0" max="100" value={volume} onChange={e=>setVolume(callbacks.onVolume(Number(e.target.value)))} aria-label="Volume efek suara"/></div></details>;
}
export function mountReactPreferences(element,initial,callbacks){
 // The parent shell is mounted once and never re-rendered. Use a separate root
 // only on the existing empty settings host, not on React-owned children.
 const host=element.matches('[data-preferences-host]')?element:null;
 if(!host)throw Error('Missing preferences host');
 const root=createRoot(host);flushSync(()=>root.render(<Preferences initial={initial} callbacks={callbacks}/>));host.dataset.renderer='react';
}

// Only the screen selector subscribes here; high-frequency movement snapshots
// do not re-render the shell. Existing Canvas and transport remain independent.
import {gameSession,applySessionScreen,applySessionPanels} from './game-session.js';
export function mountReactSession(document){
 const host=document.getElementById('sessionReactHost');
 if(!host)throw Error('Missing session host');
 function SessionScreen(){
  const screen=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().screen);
  React.useLayoutEffect(()=>{applySessionScreen(document,screen);},[screen]);
  const lobby=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().snapshot?.phase==='lobby');
  const host=React.useSyncExternalStore(gameSession.subscribe,()=>{const s=gameSession.getSnapshot().snapshot;return !!s&&s.host===s.me;});
  const notice=React.useSyncExternalStore(gameSession.subscribe,()=>{const s=gameSession.getSnapshot().snapshot;return !!s&&(!!s.privateInfo||!s.alive);});
  const actionHidden=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().actionHidden);
  const toastHidden=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().toastHidden);
  const chatHidden=React.useSyncExternalStore(gameSession.subscribe,()=>gameSession.getSnapshot().chatHidden);
  React.useLayoutEffect(()=>{applySessionPanels(document,gameSession.getSnapshot());},[lobby,host,notice,actionHidden,toastHidden,chatHidden]);
  return null;
 }
 const root=createRoot(host);flushSync(()=>root.render(<SessionScreen/>));
 host.dataset.renderer='react';return patch=>flushSync(()=>gameSession.update(patch));
}
