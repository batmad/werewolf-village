// Require observed terminal and reset frames for every continuous player stream.
export function createMatchStreamEvidence(playerIds){
 if(!Array.isArray(playerIds)||!playerIds.length||new Set(playerIds).size!==playerIds.length||playerIds.some(id=>typeof id!=='string'||!id))throw new Error('Invalid player identities');
 const seen=new Map(playerIds.map(id=>[id,{active:new Set(),terminal:new Set(),resetAfter:new Set(),lastTerminal:null}]));
 return {
  observe(playerId,state){
   const entry=seen.get(playerId);if(!entry)return;
   if(['night','day','vote'].includes(state.phase)&&typeof state.matchId==='string'&&state.matchId)entry.active.add(state.matchId);
   if(state.phase==='end'&&typeof state.matchId==='string'&&state.matchId&&entry.active.has(state.matchId)){entry.terminal.add(state.matchId);entry.lastTerminal=state.matchId;}
   if(state.phase==='lobby'&&state.matchId===null&&entry.lastTerminal){entry.resetAfter.add(entry.lastTerminal);entry.lastTerminal=null;}
  },
  terminal(matchId){return [...seen.values()].every(e=>e.terminal.has(matchId));},
  complete(matchId){return [...seen.values()].every(e=>e.terminal.has(matchId)&&e.resetAfter.has(matchId));},
  release(matchId){for(const e of seen.values()){e.active.delete(matchId);e.terminal.delete(matchId);e.resetAfter.delete(matchId);}}
 };
}
