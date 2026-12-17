// Preserve existing accessible containers; React owns their text children.
let adapter=null;
const pending=new Map();
const current=new WeakMap();
export function renderHudText(element,value){
 const text=String(value??'');
 if(current.get(element)===text)return;
 current.set(element,text);
 if(adapter)adapter.render(element,text);
 else {pending.set(element,text);element.textContent=text;}
}
export function resetHudText(element){
 pending.delete(element);current.delete(element);
 if(adapter)adapter.release(element);
 element.textContent='';
}
export function installHudAdapter(next){
 if(adapter)throw Error('HUD adapter already installed');
 adapter=next;
 for(const [element,text] of pending){element.textContent='';adapter.render(element,text);}
 pending.clear();
}
