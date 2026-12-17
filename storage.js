import {readFileSync,writeFileSync,renameSync,mkdirSync,openSync,closeSync,fsyncSync,unlinkSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
// Single-process snapshot storage. SQLite is opt-in and needs Node >=22.13.
export async function openStorage({file,backend='json'}) {
  if(!['json','sqlite'].includes(backend)) throw new Error('STATE_BACKEND must be json or sqlite');
  if(!file) return {load:()=>null,save:()=>{},close:()=>{}};
  if(backend==='sqlite') {
    const {DatabaseSync}=await import('node:sqlite');
    mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
    // Reserve new database files with private permissions; never truncate existing data.
    try{closeSync(openSync(file,'wx',0o600));}catch(e){if(e.code!=='EEXIST')throw e;}
    const db=new DatabaseSync(file);
    db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS game_snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)');
    const read=db.prepare('SELECT payload FROM game_snapshot WHERE id=1');
    const write=db.prepare('INSERT INTO game_snapshot(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload');
    return {load:()=>{const r=read.get();return r?JSON.parse(r.payload):null},save:data=>write.run(JSON.stringify(data)),close:()=>db.close()};
  }
  return {load:()=>{try{return JSON.parse(readFileSync(file,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}},save:data=>{
    mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
    // Never reuse a predictable temporary path: a stale symlink there could
    // redirect a write outside the state directory. Exclusive creation also
    // guarantees private mode even when the process umask is permissive.
    const tmp=`${file}.${process.pid}.${randomBytes(8).toString('hex')}.tmp`;
    let fd;
    try{
      fd=openSync(tmp,'wx',0o600);
      writeFileSync(fd,JSON.stringify(data));
      fsyncSync(fd);
      closeSync(fd);fd=undefined;
      renameSync(tmp,file);
      // Persist the directory entry update as well as the file contents.
      // Without this, a power loss immediately after rename may lose the
      // rename even though the temporary file itself was fsynced.
      const dirFd=openSync(path.dirname(file),'r');
      try{fsyncSync(dirFd)}finally{closeSync(dirFd)}
    }catch(error){
      if(fd!==undefined)try{closeSync(fd)}catch{}
      try{unlinkSync(tmp)}catch{}
      throw error;
    }
  },close:()=>{}};
}
