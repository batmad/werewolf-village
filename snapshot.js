import {zoneOf,sameZone} from './public/interior.js';
import {visibleEmote} from './public/emotes.js';
// Personalized server snapshot: never broadcast a shared private view.
export function view(r,p,now=Date.now()){return {code:r.code,privateRoom:!!r.passwordHash,host:r.host,config:r.config,phase:r.phase,round:r.round,matchId:r.matchId??null,deadline:r.deadline,winner:r.winner,me:p.id,role:p.role,alive:p.alive,ready:p.ready,used:r.actions.has(p.id),privateInfo:p.info,selected:r.actions.get(p.id)||null,potions:p.potions,lover:p.lover,players:[...r.players.values()].map(q=>({id:q.id,name:q.name,zone:zoneOf(q),...(sameZone(p,q)&&(q.alive||!p.alive)?{x:q.x,y:q.y,emote:visibleEmote(r.phase,q,now)}:{}),skin:q.skin,alive:q.alive,ready:q.ready,online:now-q.last<25000,...(r.phase==='end'?{role:q.role}:{})})),wolfTeam:p.role==='wolf'&&p.alive?[...r.players.values()].filter(q=>q.role==='wolf'&&q.alive).map(q=>q.id):[],messages:r.messages.filter(m=>m.channel==='system'||m.channel==='village'||(m.channel==='wolf'&&p.role==='wolf'&&p.alive)||(m.channel==='ghost'&&!p.alive))};}


// Earliest time at which a personalized snapshot can change without a room mutation.
// Online markers expire after 25s; daytime emotes expire at their own deadline.
export function nextViewChangeAt(r, now=Date.now()) {
  let next=Infinity;
  for (const p of r.players.values()) {
    const offlineAt=(p.last??0)+25000;
    if (offlineAt>now && offlineAt<next) next=offlineAt;
    const emoteAt=r.phase==='day'&&p.alive&&p.emote?.until>now?p.emote.until:Infinity;
    if (emoteAt<next) next=emoteAt;
  }
  return next;
}
