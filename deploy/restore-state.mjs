import {readFileSync,existsSync,mkdirSync,rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openStorage} from '../storage.js';
import {migrate} from './migrate-state.mjs';
import {validateSnapshot} from './state-snapshot.js';

// Restore only into a new destination. Existing state is never overwritten.
export async function restoreState(backup,destination,backend){
  if(!['json','sqlite'].includes(backend))throw Error('Backend must be json or sqlite');
  const src=path.resolve(backup),dst=path.resolve(destination);
  if(src===dst)throw Error('Backup and destination must differ');
  if(!existsSync(src))throw Error('Backup file not found');
  const snapshot=validateSnapshot(JSON.parse(readFileSync(src,'utf8')));
  mkdirSync(path.dirname(dst),{recursive:true,mode:0o700});
  if([dst,dst+'-wal',dst+'-shm'].some(existsSync))throw Error('Restore destination already exists; refusing to overwrite');
  if(backend==='sqlite'){
    const result=await migrate(src,dst);
    return {...result,backend,destination:dst};
  }
  let store;
  try{
    store=await openStorage({file:dst,backend:'json'});
    store.save(snapshot);
    store.close();store=null;
    store=await openStorage({file:dst,backend:'json'});
    const restored=store.load();
    validateSnapshot(restored);
    if(JSON.stringify(restored)!==JSON.stringify(snapshot))throw Error('Restore verification failed');
    store.close();store=null;
    return {rooms:snapshot.rooms.length,sessions:snapshot.sessions.length,backend,destination:dst};
  }catch(error){
    store?.close();
    rmSync(dst,{force:true});
    throw error;
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    if(process.argv.length!==5)throw Error('Usage: npm run restore:state -- BACKUP.json DESTINATION_FILE json|sqlite');
    const r=await restoreState(process.argv[2],process.argv[3],process.argv[4]);
    console.log(`Restore verified: ${r.rooms} rooms, ${r.sessions} sessions. Original backup unchanged.`);
  }catch(e){console.error(e.message);process.exitCode=1;}
}
