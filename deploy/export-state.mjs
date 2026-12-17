import {DatabaseSync} from 'node:sqlite';
import {openSync,closeSync,writeFileSync,fsyncSync,rmSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
// Offline export: stop the server first. Never overwrite an existing backup.
export function exportState(source,destination){
 const src=path.resolve(source),dst=path.resolve(destination);
 if(src===dst)throw Error('Source and destination must differ');
 if(!existsSync(src))throw Error('Source database not found');
 const db=new DatabaseSync(src,{readOnly:true});
 let snapshot;
 try{const result=db.prepare('PRAGMA integrity_check').all();if(result.length!==1||Object.values(result[0])[0]!=='ok')throw Error('Database integrity check failed');const row=db.prepare('SELECT payload FROM game_snapshot WHERE id=1').get();if(!row)throw Error('No snapshot available');snapshot=JSON.parse(row.payload);if(snapshot?.version!==1||!Array.isArray(snapshot.rooms)||!Array.isArray(snapshot.sessions)||snapshot.rooms.some(e=>!Array.isArray(e)||e.length!==2||!Array.isArray(e[1]?.players)||!Array.isArray(e[1]?.actions)))throw Error('Invalid snapshot');}finally{db.close();}
 const fd=openSync(dst,'wx',0o600);
 try{writeFileSync(fd,JSON.stringify(snapshot));fsyncSync(fd);}catch(e){closeSync(fd);rmSync(dst,{force:true});throw e;}closeSync(fd);
 return {rooms:snapshot.rooms.length,sessions:snapshot.sessions.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==4)throw Error('Usage: npm run backup:sqlite -- SOURCE.sqlite DEST.json (stop server first)');const r=exportState(process.argv[2],process.argv[3]);console.log(`Exported ${r.rooms} rooms, ${r.sessions} sessions. Keep backup private.`);}catch(e){console.error(e.message);process.exitCode=1;}
}
