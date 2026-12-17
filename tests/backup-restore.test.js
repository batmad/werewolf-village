import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openStorage} from '../storage.js';
import {backupState} from '../deploy/backup-state.mjs';
import {restoreState} from '../deploy/restore-state.mjs';
import {validateSnapshot} from '../deploy/state-snapshot.js';

const fixture={
  version:1,
  rooms:[['ABC123',{
    code:'ABC123',host:'p1',phase:'lobby',round:0,matchId:null,
    config:{n:5,counts:{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},durations:{night:60,day:120,vote:30}},
    players:[
      ['p1',{id:'p1',name:'Host',role:'seer',alive:true,ready:true}],
      ['p2',{id:'p2',name:'Player 2',role:'villager',alive:true,ready:true}]
    ],
    actions:[['p1','p2']],messages:[{text:'checkpoint'}],seq:7
  }]],
  sessions:[['0123456789abcdef0123456789abcdef0123456789abcdef',{room:'ABC123',id:'p1',activeClient:'0123456789abcdef0123456789abcdef'}]]
};

for(const sourceBackend of ['json','sqlite']){
  for(const destinationBackend of ['json','sqlite']){
    test(`backup/restore preserves ${sourceBackend} -> ${destinationBackend} state`,async()=>{
      const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-restore-'));
      const source=path.join(dir,sourceBackend==='json'?'source.json':'source.sqlite');
      const backup=path.join(dir,'backup.json');
      const destination=path.join(dir,destinationBackend==='json'?'restored.json':'restored.sqlite');
      let store;
      try{
        store=await openStorage({file:source,backend:sourceBackend});
        store.save(fixture);
        store.close();store=null;
        const backed=backupState(source,sourceBackend,backup);
        assert.equal(backed.rooms,1);
        assert.equal(backed.sessions,1);
        assert.equal(statSync(backup).mode&0o077,0,'backup file must not be accessible to group/other');
        const restored=await restoreState(backup,destination,destinationBackend);
        assert.equal(restored.rooms,1);
        assert.equal(restored.sessions,1);
        store=await openStorage({file:destination,backend:destinationBackend});
        assert.deepEqual(store.load(),fixture);
        assert.deepEqual(JSON.parse(readFileSync(backup,'utf8')),fixture);
      }finally{
        store?.close();
        rmSync(dir,{recursive:true,force:true});
      }
    });
  }
}

test('backup refuses to overwrite an existing destination',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-no-overwrite-'));
  try{
    const source=path.join(dir,'source.json'),backup=path.join(dir,'backup.json');
    writeFileSync(source,JSON.stringify(fixture),{mode:0o600});
    writeFileSync(backup,'preserve-existing',{mode:0o600});
    assert.throws(()=>backupState(source,'json',backup),/already exists/);
    assert.equal(readFileSync(backup,'utf8'),'preserve-existing');
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('restore rejects malformed backup and does not create destination',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-restore-invalid-'));
  try{
    const backup=path.join(dir,'bad.json'),destination=path.join(dir,'restored.json');
    writeFileSync(backup,JSON.stringify({version:1,rooms:[['MISSING',{code:'MISSING',host:'p1',phase:'lobby',round:0,config:{n:5,counts:{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},durations:{night:60,day:120,vote:30}},players:[['p1',{id:'p1',alive:true,ready:true,role:'seer'}]],actions:[]}]],sessions:[['0123456789abcdef0123456789abcdef0123456789abcdef',{room:'OTHER',id:'p1'}]]}),{mode:0o600});
    await assert.rejects(()=>restoreState(backup,destination,'json'),/session references missing room/);
    assert.equal(existsSync(destination),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('restore refuses to overwrite an existing destination',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-restore-no-overwrite-'));
  try{
    const backup=path.join(dir,'backup.json'),destination=path.join(dir,'existing.json');
    writeFileSync(backup,JSON.stringify(fixture),{mode:0o600});
    writeFileSync(destination,'preserve-existing',{mode:0o600});
    await assert.rejects(()=>restoreState(backup,destination,'json'),/already exists/);
    assert.equal(readFileSync(destination,'utf8'),'preserve-existing');
  }finally{rmSync(dir,{recursive:true,force:true});}
});


test('backup rejects duplicate room, player, action and session identifiers without creating an artifact',()=>{
  const cases=[
    ['duplicate room code',snapshot=>snapshot.rooms.push(snapshot.rooms[0]),/duplicate room code/],
    ['duplicate player ID',snapshot=>snapshot.rooms[0][1].players.push(snapshot.rooms[0][1].players[0]),/duplicate player ID/],
    ['duplicate action ID',snapshot=>snapshot.rooms[0][1].actions.push(snapshot.rooms[0][1].actions[0]),/duplicate action ID/],
    ['duplicate session token',snapshot=>snapshot.sessions.push(snapshot.sessions[0]),/duplicate session token/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-invalid-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});

test('backup rejects a corrupt SQLite database and does not create a backup artifact',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-corrupt-sqlite-'));
  try{
    const source=path.join(dir,'corrupt.sqlite'),destination=path.join(dir,'backup.json');
    writeFileSync(source,'not a sqlite database',{mode:0o600});
    assert.throws(()=>backupState(source,'sqlite',destination));
    assert.equal(existsSync(destination),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('restore rejects duplicate session tokens and preserves destination absence',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-restore-duplicate-session-'));
  try{
    const backup=path.join(dir,'backup.json'),destination=path.join(dir,'restored.sqlite');
    const invalid=structuredClone(fixture);invalid.sessions.push(invalid.sessions[0]);
    writeFileSync(backup,JSON.stringify(invalid),{mode:0o600});
    await assert.rejects(()=>restoreState(backup,destination,'sqlite'),/duplicate session token/);
    assert.equal(existsSync(destination),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('restore refuses to proceed when SQLite sidecar destination already exists',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-restore-sidecar-'));
  try{
    const backup=path.join(dir,'backup.json'),destination=path.join(dir,'restored.sqlite');
    writeFileSync(backup,JSON.stringify(fixture),{mode:0o600});
    writeFileSync(destination+'-wal','preserve-sidecar',{mode:0o600});
    await assert.rejects(()=>restoreState(backup,destination,'sqlite'),/already exists/);
    assert.equal(existsSync(destination),false);
    assert.equal(readFileSync(destination+'-wal','utf8'),'preserve-sidecar');
  }finally{rmSync(dir,{recursive:true,force:true});}
});


test('backup rejects actions whose actor or target is missing from the room',()=>{
  for(const [label,actor,target,expected] of [
    ['missing actor','ghost','p2',/action references missing actor/],
    ['missing target','p1','ghost',/action references missing target/]
  ]){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-orphan-action-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);invalid.rooms[0][1].actions=[[actor,target]];
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});

test('backup rejects a session whose player is absent from its room',()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-orphan-session-'));
  try{
    const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
    const invalid=structuredClone(fixture);invalid.sessions[0][1].id='ghost-player';
    writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
    assert.throws(()=>backupState(source,'json',destination),/session references missing player/);
    assert.equal(existsSync(destination),false);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('snapshot validator rejects empty room, player and session identifiers',()=>{
  const cases=[
    ['empty room code',snapshot=>snapshot.rooms[0][0]='',/malformed room entry/],
    ['empty player ID',snapshot=>snapshot.rooms[0][1].players[0][0]='',/malformed player entry/],
    ['empty session token',snapshot=>snapshot.sessions[0][0]='',/malformed session entry/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-empty-id-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});


test('snapshot validator rejects room code, host and player identity mismatches',()=>{
  const cases=[
    ['room key/code mismatch',snapshot=>snapshot.rooms[0][1].code='OTHER',/room key\/code mismatch/],
    ['missing host',snapshot=>snapshot.rooms[0][1].host='ghost',/room host references missing player/],
    ['player key/ID mismatch',snapshot=>snapshot.rooms[0][1].players[0][1].id='ghost',/player key\/ID mismatch/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-identity-mismatch-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});

test('snapshot validator rejects malformed session tokens and active client IDs',()=>{
  const cases=[
    ['malformed session token',snapshot=>snapshot.sessions[0][0]='not-a-token',/malformed session token/],
    ['malformed active client ID',snapshot=>snapshot.sessions[0][1].activeClient='short',/malformed active client identifier/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-session-identity-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});


test('snapshot validator rejects invalid phase, round and role state',()=>{
  const cases=[
    ['invalid phase',snapshot=>snapshot.rooms[0][1].phase='intermission',/malformed room phase or round/],
    ['negative round',snapshot=>snapshot.rooms[0][1].round=-1,/malformed room phase or round/],
    ['unknown role',snapshot=>snapshot.rooms[0][1].players[0][1].role='administrator',/malformed player state/],
    ['invalid alive flag',snapshot=>snapshot.rooms[0][1].players[0][1].alive='yes',/malformed player state/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-game-state-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});

test('snapshot validator rejects inconsistent room configuration and invalid timers',()=>{
  const cases=[
    ['capacity mismatch',snapshot=>snapshot.rooms[0][1].config.n=6,/inconsistent room capacity/],
    ['wolf parity invalid',snapshot=>{snapshot.rooms[0][1].config.counts.wolf=3;snapshot.rooms[0][1].config.counts.villager=1;snapshot.rooms[0][1].config.n=5;},/inconsistent room capacity/],
    ['timer out of range',snapshot=>snapshot.rooms[0][1].config.durations.night=5,/malformed phase duration/],
    ['negative role count',snapshot=>snapshot.rooms[0][1].config.counts.villager=-1,/malformed role count/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-game-config-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});


test('snapshot validator enforces singleton role limits and room occupancy',()=>{
  const cases=[
    ['multiple Cupid roles',snapshot=>{snapshot.rooms[0][1].config.counts.cupid=2;snapshot.rooms[0][1].config.n=7;},/singleton role limit exceeded/],
    ['multiple Jester roles',snapshot=>{snapshot.rooms[0][1].config.counts.jester=2;snapshot.rooms[0][1].config.n=7;},/singleton role limit exceeded/],
    ['multiple Witch roles',snapshot=>{snapshot.rooms[0][1].config.counts.witch=2;snapshot.rooms[0][1].config.n=7;},/singleton role limit exceeded/],
    ['lobby exceeds capacity',snapshot=>{for(let i=3;i<=6;i++)snapshot.rooms[0][1].players.push([`p${i}`,{id:`p${i}`,name:`Player ${i}`,role:null,alive:true,ready:false}]);},/player count does not match room capacity/],
    ['active match has missing slots',snapshot=>{snapshot.rooms[0][1].phase='night';snapshot.rooms[0][1].players.pop();snapshot.rooms[0][1].actions=[];},/player count does not match room capacity/]
  ];
  for(const [label,mutate,expected] of cases){
    const dir=mkdtempSync(path.join(tmpdir(),'wolf-backup-capacity-'));
    try{
      const source=path.join(dir,'source.json'),destination=path.join(dir,'backup.json');
      const invalid=structuredClone(fixture);mutate(invalid);
      writeFileSync(source,JSON.stringify(invalid),{mode:0o600});
      assert.throws(()=>backupState(source,'json',destination),expected,label);
      assert.equal(existsSync(destination),false,label);
    }finally{rmSync(dir,{recursive:true,force:true});}
  }
});


test('snapshot validation indexes room players once for large multi-room session sets',()=>{
  const snapshot={version:1,rooms:[],sessions:[]};
  for(let roomIndex=0;roomIndex<100;roomIndex++){
    const code=`ROOM${String(roomIndex).padStart(3,'0')}`;
    const players=Array.from({length:15},(_,i)=>{
      const id=`p${roomIndex}-${i}`;
      return [id,{id,name:id,role:i===0?'wolf':'villager',alive:true,ready:true}];
    });
    snapshot.rooms.push([code,{
      code,host:players[0][0],phase:'night',round:1,
      config:{n:15,counts:{villager:14,wolf:1,seer:0,doctor:0,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},durations:{night:60,day:120,vote:30}},
      players,actions:[]
    }]);
    for(let i=0;i<15;i++){
      const token=(roomIndex*15+i+1).toString(16).padStart(48,'0');
      snapshot.sessions.push([token,{room:code,id:players[i][0],activeClient:(i+1).toString(16).padStart(32,'0')}]);
    }
  }
  assert.equal(validateSnapshot(snapshot),snapshot);
  const invalid=structuredClone(snapshot);
  invalid.sessions.at(-1)[1].id='missing-player';
  assert.throws(()=>validateSnapshot(invalid),/session references missing player/);
});


test('snapshot validator scopes session player references to the referenced room',()=>{
  const invalid=structuredClone(fixture);
  invalid.rooms.push(['XYZ789',{
    code:'XYZ789',host:'q1',phase:'lobby',round:0,matchId:null,
    config:{n:5,counts:{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},durations:{night:60,day:120,vote:30}},
    players:[['q1',{id:'q1',name:'Host 2',role:null,alive:true,ready:false}]],actions:[]
  }]);
  invalid.sessions.push(['1123456789abcdef0123456789abcdef0123456789abcdef',{room:'XYZ789',id:'p1'}]);
  assert.throws(()=>validateSnapshot(invalid),/session references missing player/);
});

test('snapshot validator rejects sessions that reference an unknown room',()=>{
  const invalid=structuredClone(fixture);
  invalid.sessions[0][1].room='UNKNOWN';
  assert.throws(()=>validateSnapshot(invalid),/session references missing room/);
});
