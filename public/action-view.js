let adapter=null;
const pending=new Map();
export function renderActions(root,rows){
 if(adapter){adapter.render(root,rows);return;}
 pending.set(root,rows);
 root.replaceChildren(...rows.map(row=>{const el=root.ownerDocument.createElement(row.run?'button':'div');el.textContent=row.label;if(row.run){el.type='button';el.onclick=row.run;}return el;}));
}
export function resetActions(root){pending.delete(root);if(adapter)adapter.release(root);root.replaceChildren();}
export function installActionAdapter(next){if(adapter)throw Error('Action adapter already installed');adapter=next;for(const [root,rows] of pending){root.replaceChildren();adapter.render(root,rows);}pending.clear();}
