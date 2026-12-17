// Shared validation for private, offline state backup and restore artifacts.
const VALID_ROLES = new Set(['villager','wolf','seer','doctor','witch','hunter','bodyguard','cupid','jester']);
const VALID_PHASES = new Set(['lobby','night','day','vote','end']);
const CONFIGURED_PHASES = ['night','day','vote'];
export function validateSnapshot(snapshot){
  if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot)||snapshot.version!==1||
     !Array.isArray(snapshot.rooms)||!Array.isArray(snapshot.sessions)) {
    throw new Error('Invalid snapshot: unsupported version or missing collections');
  }
  const roomCodes=new Set();
  const roomPlayerIds=new Map();
  for(const entry of snapshot.rooms){
    if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string'||!entry[0]||
       !entry[1]||typeof entry[1]!=='object'||Array.isArray(entry[1])||
       !Array.isArray(entry[1].players)||!Array.isArray(entry[1].actions)) {
      throw new Error('Invalid snapshot: malformed room entry');
    }
    if(roomCodes.has(entry[0]))throw new Error('Invalid snapshot: duplicate room code');
    const room=entry[1];
    if(room.code!==entry[0])throw new Error('Invalid snapshot: room key/code mismatch');
    if(!VALID_PHASES.has(room.phase)||
       !Number.isSafeInteger(room.round)||room.round<0) {
      throw new Error('Invalid snapshot: malformed room phase or round');
    }
    const config=room.config;
    if(!config||typeof config!=='object'||Array.isArray(config)||
       !config.counts||typeof config.counts!=='object'||Array.isArray(config.counts)||
       !config.durations||typeof config.durations!=='object'||Array.isArray(config.durations)) {
      throw new Error('Invalid snapshot: malformed room configuration');
    }
    let configuredPlayers=0;
    for(const role of VALID_ROLES){
      const count=config.counts[role];
      if(!Number.isSafeInteger(count)||count<0||count>15) {
        throw new Error('Invalid snapshot: malformed role count');
      }
      configuredPlayers+=count;
    }
    if(config.n!==configuredPlayers||configuredPlayers<5||configuredPlayers>15||
       config.counts.wolf<1||config.counts.wolf*2>=configuredPlayers) {
      throw new Error('Invalid snapshot: inconsistent room capacity');
    }
    if(config.counts.cupid>1||config.counts.jester>1||config.counts.witch>1) {
      throw new Error('Invalid snapshot: singleton role limit exceeded');
    }
    if(room.players.length>configuredPlayers||
       (!['lobby','end'].includes(room.phase)&&room.players.length!==configuredPlayers)) {
      throw new Error('Invalid snapshot: player count does not match room capacity');
    }
    for(const phase of CONFIGURED_PHASES){
      const duration=config.durations[phase];
      if(!Number.isSafeInteger(duration)||duration<10||duration>300) {
        throw new Error('Invalid snapshot: malformed phase duration');
      }
    }
    roomCodes.add(entry[0]);
    const playerIds=new Set();
    for(const player of entry[1].players){
      if(!Array.isArray(player)||player.length!==2||typeof player[0]!=='string'||!player[0]||
         !player[1]||typeof player[1]!=='object'||Array.isArray(player[1])) {
        throw new Error('Invalid snapshot: malformed player entry');
      }
      if(playerIds.has(player[0]))throw new Error('Invalid snapshot: duplicate player ID');
      if(player[1].id!==player[0])throw new Error('Invalid snapshot: player key/ID mismatch');
      if(typeof player[1].alive!=='boolean'||typeof player[1].ready!=='boolean'||
         !(player[1].role===null||VALID_ROLES.has(player[1].role))) {
        throw new Error('Invalid snapshot: malformed player state');
      }
      playerIds.add(player[0]);
    }
    roomPlayerIds.set(entry[0],playerIds);
    if(typeof entry[1].host!=='string'||!playerIds.has(entry[1].host)) {
      throw new Error('Invalid snapshot: room host references missing player');
    }
    const actionIds=new Set();
    for(const action of entry[1].actions){
      if(!Array.isArray(action)||action.length!==2||typeof action[0]!=='string') {
        throw new Error('Invalid snapshot: malformed action entry');
      }
      if(!action[0]||typeof action[1]!=='string'||!action[1]) {
        throw new Error('Invalid snapshot: malformed action target');
      }
      if(actionIds.has(action[0]))throw Error('Invalid snapshot: duplicate action ID');
      if(!playerIds.has(action[0]))throw Error('Invalid snapshot: action references missing actor');
      if(!playerIds.has(action[1]))throw Error('Invalid snapshot: action references missing target');
      actionIds.add(action[0]);
    }
  }
  const sessionTokens=new Set();
  for(const entry of snapshot.sessions){
    if(!Array.isArray(entry)||entry.length!==2||typeof entry[0]!=='string'||!entry[0]||
       !entry[1]||typeof entry[1]!=='object'||Array.isArray(entry[1])||
       typeof entry[1].room!=='string'||typeof entry[1].id!=='string') {
      throw new Error('Invalid snapshot: malformed session entry');
    }
    if(!/^[a-f0-9]{48}$/.test(entry[0]))throw Error('Invalid snapshot: malformed session token');
    if(entry[1].activeClient!==undefined&&
       (typeof entry[1].activeClient!=='string'||!/^[a-f0-9]{32}$/.test(entry[1].activeClient))) {
      throw Error('Invalid snapshot: malformed active client identifier');
    }
    if(sessionTokens.has(entry[0]))throw Error('Invalid snapshot: duplicate session token');
    sessionTokens.add(entry[0]);
    if(!roomCodes.has(entry[1].room))throw Error('Invalid snapshot: session references missing room');
    if(!roomPlayerIds.get(entry[1].room)?.has(entry[1].id)) {
      throw Error('Invalid snapshot: session references missing player');
    }
  }
  return snapshot;
}
