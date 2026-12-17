interface EditingTarget {tagName?: string; isContentEditable?: boolean}
interface MovementState {phase?: string; alive?: boolean}
export function isEditing(target: EditingTarget | null | undefined): boolean {
 return Boolean(target&&(['INPUT','TEXTAREA','SELECT'].includes(target.tagName??'')||target.isContentEditable));
}
export function canMove(state: MovementState|null|undefined,online:boolean,hidden:boolean,target:EditingTarget|null):boolean {
 return Boolean(state?.phase==='day'&&state.alive&&online&&!hidden&&!isEditing(target));
}
export function movementVector(keys:ReadonlySet<string>,stick:readonly number[]=[0,0]):[number,number]|null {
 const dx=stick[0]+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 const dy=stick[1]+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 const length=Math.hypot(dx,dy);
 if(!Number.isFinite(length)||length<=.08)return null;
 return [dx/Math.max(1,length),dy/Math.max(1,length)];
}

interface ShortcutEvent {key:string; ctrlKey?:boolean; metaKey?:boolean; altKey?:boolean; isComposing?:boolean; defaultPrevented?:boolean}
// Never capture browser shortcuts or input-method composition as game actions.
export function gameShortcut(event:ShortcutEvent):string|null {
 if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.defaultPrevented)return null;
 return event.key.toLowerCase();
}
