import {fileURLToPath} from 'node:url';
import {openStorage} from '../storage.js';
import {readFileSync, existsSync, mkdirSync, openSync, closeSync, rmSync} from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
// Offline migration only. The source is never modified. Destination must be new.
export async function migrate(source,destination){
 const src=path.resolve(source),dst=path.resolve(destination);
 if(src===dst)throw Error('Source and destination must differ');
 const snapshot=JSON.parse(readFileSync(src,'utf8'));
 if(snapshot?.version!==1||!Array.isArray(snapshot.rooms)||!Array.isArray(snapshot.sessions)||snapshot.rooms.some(e=>!Array.isArray(e)||e.length!==2||!Array.isArray(e[1]?.players)||!Array.isArray(e[1]?.actions)))throw Error('Invalid snapshot');
 mkdirSync(path.dirname(dst),{recursive:true,mode:0o700});
 if([dst,dst+'-wal',dst+'-shm'].some(existsSync))throw Error('Destination already exists');
 const fd=openSync(dst,'wx',0o600);closeSync(fd);
 let store;
 try{store=await openStorage({file:dst,backend:'sqlite'});store.save(snapshot);store.close();store=null;store=await openStorage({file:dst,backend:'sqlite'});if(!isDeepStrictEqual(store.load(),snapshot))throw Error('Verification failed');store.close();store=null;return {rooms:snapshot.rooms.length,sessions:snapshot.sessions.length};}
 catch(e){try{store?.close()}finally{for(const f of [dst,dst+'-wal',dst+'-shm'])rmSync(f,{force:true});}throw e;}
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('Usage: npm run migrate:sqlite -- SOURCE.json DEST.sqlite (stop server first)');const r=await migrate(process.argv[2],process.argv[3]);console.log(`Verified migration: ${r.rooms} rooms, ${r.sessions} sessions. Source unchanged.`);}catch(e){console.error(e.message);process.exitCode=1;}
}
