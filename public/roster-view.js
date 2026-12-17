// One DOM owner per roster. Keep the existing client playable without a compiled bundle.
let adapter=null;
const views=new Map();
export function rosterRows(players,host){return players.map(p=>({id:p.id,label:`${p.name}${p.id===host?' · Host':''} — ${p.ready?'Siap':'Belum siap'}${p.online?'':' · offline'}`}));}
export function renderRoster(root,players,host){
 const rows=rosterRows(players,host);
 if(adapter){adapter.render(root,rows);return;}
 views.set(root,rows);
 root.replaceChildren(...rows.map(row=>{const el=root.ownerDocument.createElement('div');el.className='player';el.textContent=row.label;return el;}));
}
export function resetRoster(root){views.delete(root);if(adapter)adapter.release(root);root.replaceChildren();delete root.dataset.renderer;}
export function installRosterAdapter(next){if(adapter)throw Error('Roster adapter already installed');adapter=typeof next==='function'?{render:next,release:()=>{}}:next;for(const [root,rows] of views){root.replaceChildren();adapter.render(root,rows);}views.clear();}
