export const emotes=Object.freeze({wave:'Halo!',think:'Hmm...',agree:'Setuju',question:'Kenapa?',laugh:'Haha!'});
interface Emote {id:string;until:number}
interface EmotePlayer {alive:boolean;emote?:Emote|null;emoteAt?:number|null}
export function visibleEmote(phase:string,p:EmotePlayer,now=Date.now()):Emote|null{return phase==='day'&&p.alive&&p.emote&&p.emote.until>now&&Object.hasOwn(emotes,p.emote.id)?p.emote:null;}
export function chooseEmote(phase:string,p:EmotePlayer,id:unknown,now=Date.now()):Emote|null{if(phase!=='day'||!p.alive||typeof id!=='string'||!Object.hasOwn(emotes,id)||(p.emoteAt??-Infinity)+3000>now)return null;return {id,until:now+2500};}
