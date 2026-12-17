import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync,openSync,closeSync,writeFileSync,fsyncSync,unlinkSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateSnapshot} from './state-snapshot.js';

// Offline backup. Stop the game server first so the state is quiescent.
export function backupState(source,backend,destination){
  if(!['json','sqlite'].includes(backend))throw Error('Backend must be json or sqlite');
  const src=path.resolve(source),dst=path.resolve(destination);
  if(src===dst)throw Error('Source and destination must differ');
  if(!existsSync(src))throw Error('Source state file not found');
  if(existsSync(dst))throw Error('Backup destination already exists; refusing to overwrite');
  let snapshot;
  if(backend==='json')snapshot=JSON.parse(readFileSync(src,'utf8'));
  else{
    const db=new DatabaseSync(src,{readOnly:true});
    try{
      const result=db.prepare('PRAGMA integrity_check').all();
      if(result.length!==1||Object.values(result[0])[0]!=='ok')throw Error('SQLite integrity check failed');
      const row=db.prepare('SELECT payload FROM game_snapshot WHERE id=1').get();
      if(!row)throw Error('No persisted game snapshot found');
      snapshot=JSON.parse(row.payload);
    }finally{db.close();}
  }
  validateSnapshot(snapshot);
  mkdirSync(path.dirname(dst),{recursive:true,mode:0o700});
  const fd=openSync(dst,'wx',0o600);
  try{
    writeFileSync(fd,JSON.stringify(snapshot));
    fsyncSync(fd);
    closeSync(fd);
    const dirFd=openSync(path.dirname(dst),'r');
    try{fsyncSync(dirFd)}finally{closeSync(dirFd)}
  }catch(error){
    try{closeSync(fd)}catch{}
    try{unlinkSync(dst)}catch{}
    throw error;
  }
  return {rooms:snapshot.rooms.length,sessions:snapshot.sessions.length,backend,backup:dst};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    if(process.argv.length!==5)throw Error('Usage: npm run backup:state -- SOURCE_FILE json|sqlite BACKUP.json (stop server first)');
    const r=backupState(process.argv[2],process.argv[3],process.argv[4]);
    console.log(`Backup verified: ${r.rooms} rooms, ${r.sessions} sessions. Keep this file private.`);
  }catch(e){console.error(e.message);process.exitCode=1;}
}
