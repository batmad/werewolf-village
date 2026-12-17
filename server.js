import {view,nextViewChangeAt} from './snapshot.js';
import {zoneOf,enterHall,exitHall} from './public/interior.js';
import {nextPacket,heartbeatPacket,snapshotRefreshDue} from './stream.js';
import {validDirection,movePlayer} from './movement.js';
import {chooseEmote} from './public/emotes.js';
import {canInspect} from './public/landmarks.js';
import {alive,say,setPhase,advance} from './engine.js';
import http from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {randomBytes, randomInt, scryptSync, timingSafeEqual} from 'node:crypto';
import {openStorage} from './storage.js';
import {consumeWindow,clientAddress,pruneExpiredWindows,normalizeAddress} from './rate-limit.js';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateProductionEnvironment} from './deploy/production-preflight.mjs';
import {validateLobbyConfig} from './public/lobby-validation.js';
if(process.env.NODE_ENV==='production'){const check=validateProductionEnvironment();if(!check.ok)throw Error('Unsafe production configuration: '+check.errors.join('; '));}

// Opt-in local profiling baseline; disabled in normal deployments.
let profileCpuStart=null,profileMemoryStart=null;
const defaultPublicRoot=path.join(path.dirname(fileURLToPath(import.meta.url)),'public');
// Test-only static-root override; production always serves the packaged public directory.
const root=process.env.NODE_ENV==='production'?defaultPublicRoot:path.resolve(process.env.WEREWOLF_TEST_PUBLIC_DIR||defaultPublicRoot);
const publicRoot=await realpath(root);
const reactRequired=process.env.WEREWOLF_REQUIRE_REACT==='true';
if(reactRequired){
 const bundle=await readFile(path.join(publicRoot,'react-roster.bundle.js'));
 if(!bundle.length)throw Error('Required React production bundle is empty');
}
const rooms=new Map(), sessions=new Map();
// Atomic local snapshots; one server process owns this file.
const backend=process.env.STATE_BACKEND||'json';
const stateFile=process.env.STATE_FILE === '' || (process.env.PORT==='0' && !process.env.STATE_FILE) ? null : path.resolve(process.env.STATE_FILE || (backend==='sqlite'?'data/sessions.sqlite':'data/sessions.json'));
// Refuse to silently start an empty SQLite store when legacy data needs migration.
if(backend==='sqlite' && stateFile && !existsSync(stateFile) && existsSync(path.join(path.dirname(stateFile),'sessions.json'))) throw Error('Legacy sessions.json detected; stop server and migrate offline before enabling SQLite');
const storage=await openStorage({file:stateFile,backend});
let dirty=false;
let storageHealthy=true;
const authToken=req=>/^Bearer ([a-f0-9]{48})$/.exec(req.headers.authorization||'')?.[1];
function persist(){if(!stateFile||!dirty)return;try{storage.save({version:1,rooms:[...rooms].map(([k,r])=>[k,{...r,players:[...r.players],actions:[...r.actions]}]),sessions:[...sessions]});dirty=false;storageHealthy=true;}catch(e){storageHealthy=false;throw e;}}
const restored=storage.load();
if(backend==='sqlite' && stateFile && restored===null && existsSync(path.join(path.dirname(stateFile),'sessions.json'))){storage.close();throw Error('Legacy sessions.json detected; SQLite contains no snapshot; stop server and migrate offline before enabling SQLite');}
if(restored){if(restored.version!==1)throw Error('Unsupported snapshot');for(const [k,r] of restored.rooms)rooms.set(k,{...r,players:new Map(r.players),actions:new Map(r.actions)});for(const [k,v] of restored.sessions)sessions.set(k,v);}
function passwordHash(password,salt){return scryptSync(password,salt,32).toString('hex');}
function checkPassword(r,password){if(!r.passwordHash)return true;if(typeof password!=='string'||password.length>64)return false;return timingSafeEqual(Buffer.from(r.passwordHash,'hex'),Buffer.from(passwordHash(password,r.passwordSalt),'hex'));}
const roles=['villager','wolf','seer','doctor','witch','hunter','bodyguard','cupid','jester'];
const phases={night:60,day:120,vote:30};
const now=()=>Date.now();
const token=()=>randomBytes(24).toString('hex');
const clean=(s,n=24)=>String(s??'').trim().slice(0,n);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
function config(raw={}){
  const result=validateLobbyConfig(raw);
  if(!result.valid)fail(result.errors[0]||'Konfigurasi tidak valid');
  return result.config;
}
function roomFor(t){let s=sessions.get(t);if(!s)fail('Session tidak ditemukan',401);let r=rooms.get(s.room),p=r?.players.get(s.id);if(!p)fail('Room tidak ditemukan',404);return [r,p];}

function add(r,name){if(r.phase!=='lobby'||r.players.size>=r.config.n)fail('Room penuh atau sudah dimulai');if(typeof name!=='string')fail('Nama harus berupa teks');name=clean(name);if(!name)fail('Nama wajib diisi');if([...r.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Nama sudah digunakan');let id=randomBytes(6).toString('hex'),t=token(),i=r.players.size;let p={id,name,x:480+(i%5)*28,y:420+Math.floor(i/5)*28,skin:i%8,alive:true,role:null,ready:false,last:Date.now(),moveAt:Date.now(),chatAt:0,info:'',potions:{heal:true,poison:true},lover:null,pair:null,huntTarget:null};r.players.set(id,p);sessions.set(t,{room:r.code,id});return {token:t,code:r.code,id};}
function api(body,t){let a=body.action;if(a==='create'){if(rooms.size>=100)fail('Server penuh',503);let code;do{code=randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));let r={code,config:config(body.config),players:new Map(),phase:'lobby',round:0,deadline:0,actions:new Map(),messages:[],seq:0,created:Date.now(),winner:null};if(body.password!==undefined&&body.password!==''&&(typeof body.password!=='string'||body.password.length>64))fail('Password tidak valid');if(body.password){r.passwordSalt=randomBytes(16).toString('hex');r.passwordHash=passwordHash(body.password,r.passwordSalt);}let result=add(r,body.name);r.host=result.id;rooms.set(code,r);return result;}if(a==='join'){if(typeof body.code!=='string')fail('Kode room harus berupa teks');if(body.password!==undefined&&typeof body.password!=='string')fail('Password tidak valid');let r=rooms.get(clean(body.code,6).toUpperCase());if(!r)fail('Room tidak ditemukan',404);if(!checkPassword(r,body.password))fail('Password room salah',403);return add(r,body.name);}let [r,p]=roomFor(t);p.last=Date.now();if(a==='state')return view(r,p);if(a==='emote'){const emote=chooseEmote(r.phase,p,body.emote);if(!emote)fail('Emote tidak tersedia atau masih cooldown',403);p.emote=emote;p.emoteAt=Date.now();return view(r,p);}if(a==='enterHall'){if(!enterHall(r.phase,p,Date.now()))fail('Akses balai tidak tersedia',403);return view(r,p);}if(a==='exitHall'){if(!exitHall(p,Date.now()))fail('Tidak berada di balai',403);return view(r,p);}if(a==='inspect'){if(zoneOf(p)==='hall')fail('Keluar balai dahulu',403);const item=canInspect(r.phase,p,body.landmark);if(!item)fail('Objek terlalu jauh atau interaksi tidak tersedia',403);return {landmark:item};}if(['act','pair','potion','hunt'].includes(a)&&(body.expectedMatchId!==(r.matchId??null)||body.expectedPhase!==r.phase||body.expectedRound!==r.round))fail('Fase telah berubah. Pilih kembali.',409);if(a==='leave'){if(r.phase!=='lobby'&&r.phase!=='end')fail('Keluar permanen hanya saat lobby atau game selesai');r.players.delete(p.id);r.actions.delete(p.id);for(const [actor,target] of r.actions)if(target===p.id)r.actions.delete(actor);sessions.delete(t);if(!r.players.size)rooms.delete(r.code);else if(r.host===p.id)r.host=r.players.keys().next().value;return {};}if(a==='skin'){if(r.phase!=='lobby')fail('Kostum hanya di lobby');const skin=body.skin;if(typeof skin!=='number'||!Number.isSafeInteger(skin)||skin<0||skin>7)fail('Kostum tidak valid');p.skin=skin;}else if(a==='ready'){if(r.phase!=='lobby')fail('Game telah dimulai');if(typeof body.ready!=='boolean')fail('Status siap harus berupa boolean');p.ready=body.ready;}else if(a==='configure'){if(p.id!==r.host||r.phase!=='lobby')fail('Hanya host');let c=config(body.config);if(c.n<r.players.size)fail('Kapasitas kurang dari pemain');r.config=c;for(const q of r.players.values())q.ready=false;}else if(a==='start'){if(p.id!==r.host||r.phase!=='lobby')fail('Hanya host');if(r.players.size!==r.config.n||[...r.players.values()].some(q=>!q.ready))fail('Semua slot harus terisi dan siap');let deck=Object.entries(r.config.counts).flatMap(([k,n])=>Array(n).fill(k));for(let i=deck.length-1;i>0;i--){let j=randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}[...r.players.values()].forEach((q,i)=>q.role=deck[i]);r.matchId=token();r.round=1;setPhase(r,'night');}else if(a==='move'){if(r.phase!=='day'||!p.alive)return {};const dx=body.dx,dy=body.dy;if(!validDirection(dx,dy))fail('Gerakan invalid');Object.assign(p,movePlayer(p,dx,dy,Date.now()));}else if(a==='hunt'){if(!p.alive||p.role!=='hunter'||!['day','night'].includes(r.phase)||body.target===p.id||!r.players.get(body.target)?.alive)fail('Target Hunter tidak valid');p.huntTarget=body.target;}else if(a==='pair'){if(!p.alive||p.role!=='cupid'||r.phase!=='night'||r.round!==1||!Array.isArray(body.targets)||body.targets.length!==2||new Set(body.targets).size!==2||body.targets.some(id=>!r.players.get(id)?.alive))fail('Pasangan tidak valid');p.pair=body.targets;}else if(a==='potion'){if(!p.alive||p.role!=='witch'||r.phase!=='night'||!['heal','poison'].includes(body.kind)||!p.potions[body.kind]||!r.players.get(body.target)?.alive)fail('Ramuan tidak tersedia');p[body.kind==='heal'?'witchHeal':'witchPoison']=body.target;}else if(a==='act'){if(!p.alive||!['night','vote'].includes(r.phase))fail('Aksi tidak tersedia');let q=r.players.get(body.target);if(!q||!q.alive)fail('Target tidak valid');if(r.phase==='night'&&(!['wolf','seer','doctor','bodyguard'].includes(p.role)||(p.role==='wolf'&&q.role==='wolf')||(['seer','bodyguard'].includes(p.role)&&q.id===p.id)))fail('Target atau role tidak valid');if(r.phase==='vote'&&q.id===p.id)fail('Tidak boleh memilih diri sendiri');r.actions.set(p.id,q.id);}else if(a==='chat'){if(typeof body.text!=='string')fail('Pesan harus berupa teks');let now=Date.now();if(now-p.chatAt<700)fail('Terlalu cepat',429);let msg=clean(body.text,240);if(!msg)fail('Pesan kosong');let channel=!p.alive?'ghost':r.phase==='night'&&p.role==='wolf'?'wolf':['lobby','day','vote','end'].includes(r.phase)?'village':null;if(!channel)fail('Chat ditutup pada malam hari');p.chatAt=now;say(r,msg,channel,p.name);}else if(a==='rematch'){if(p.id!==r.host||r.phase!=='end')fail('Hanya host setelah game selesai');r.phase='lobby';r.matchId=null;r.round=0;r.winner=null;r.deadline=0;r.actions.clear();for(const q of r.players.values()){q.role=null;q.alive=true;q.ready=false;q.info='';q.potions={heal:true,poison:true};q.lover=null;q.pair=null;q.huntTarget=null;q.witchHeal=null;q.witchPoison=null;q.emote=null;q.emoteAt=null;}r.messages=[];}else fail('Aksi tidak dikenal');return view(r,p);}
// Scheduled phase/host/expiry changes must be committed before publication.
function restoreState(before){rooms.clear();sessions.clear();for(const [k,v] of before.rooms)rooms.set(k,v);for(const [k,v] of before.sessions)sessions.set(k,v);dirty=true;}
function scheduledChanges(now){
  const changes=[];
  for(const r of rooms.values()){
    const expired=now-r.created>86400000||[...r.players.values()].every(p=>now-p.last>3600000);
    const nextHost=now-r.players.get(r.host)?.last>45000?[...r.players.values()].find(p=>now-p.last<25000):null;
    const phaseDue=r.deadline&&now>=r.deadline;
    if(expired||nextHost||phaseDue)changes.push({r,expired,nextHost,phaseDue});
  }
  if(!changes.length)return;
  const before=stateFile?structuredClone({rooms,sessions}):null;
  try{
    for(const {r,expired,nextHost,phaseDue} of changes){
      if(expired){rooms.delete(r.code);for(const [t,s] of sessions)if(s.room===r.code)sessions.delete(t);continue;}
      if(phaseDue)advance(r);
      if(nextHost)r.host=nextHost.id;
      r.revision=(r.revision??0)+1;
    }
    dirty=true;persist();
  }catch(e){if(before)restoreState(before);throw e;}
}
// Roll back synchronous durable API actions if saving fails.
function executeAction(body,t){
  try{scheduledChanges(Date.now());}catch(e){if(!['state','inspect'].includes(body.action))fail('Penyimpanan sementara tidak tersedia',503);}
  const durable=!['state','inspect','move'].includes(body.action);
  const previousRoom=sessions.get(t)?.room;
  const before=durable&&stateFile?structuredClone({rooms,sessions}):null;
  const result=api(body,t);
  const changedRoom=rooms.get(result?.code||previousRoom||sessions.get(t)?.room);
  if(changedRoom)changedRoom.revision=(changedRoom.revision??0)+1;
  if(!['state','inspect'].includes(body.action)){
    dirty=true;
    if(durable)try{persist();}catch(e){
      if(before)restoreState(before);
      throw e;
    }
  }
  return result;
}
const streams=new Set();
const MAX_STREAMS=300;
const trustedProxyIps=new Set((process.env.TRUSTED_PROXY_IPS||'').split(',').map(normalizeAddress).filter(Boolean));
const joinLimits=new Map();
function limitJoin(req,body){
  if(!['create','join'].includes(body.action))return;
  const key=clientAddress(req,trustedProxyIps);
  const result=consumeWindow(joinLimits,key,{windowMs:60000,max:40,capacity:4096});
  if(result==='limited')fail('Terlalu banyak percobaan room',429);
  if(result==='capacity')fail('Rate limiter sedang penuh; coba lagi',503);
}

const limits=new Map();
const streamSessionLimits=new Map();
const streamAddressLimits=new Map();
// Periodically release expired rate-limit identities even when traffic is low.
const limiterCleanupTimer=setInterval(()=>{
  const now=Date.now();
  pruneExpiredWindows(limits,{now,windowMs:10000});
  pruneExpiredWindows(joinLimits,{now,windowMs:60000});
  pruneExpiredWindows(streamSessionLimits,{now,windowMs:60000});
  pruneExpiredWindows(streamAddressLimits,{now,windowMs:60000});
},60000).unref();

function limitStream(req,token){
  const address=clientAddress(req,trustedProxyIps);
  const sessionResult=consumeWindow(streamSessionLimits,'session:'+token,{windowMs:60000,max:30,capacity:5000});
  if(sessionResult==='limited')fail('Terlalu banyak percobaan koneksi ulang',429);
  if(sessionResult==='capacity')fail('Rate limiter koneksi sedang penuh',503);
  const addressResult=consumeWindow(streamAddressLimits,'ip:'+address,{windowMs:60000,max:120,capacity:4096});
  if(addressResult==='limited')fail('Terlalu banyak koneksi dari jaringan ini',429);
  if(addressResult==='capacity')fail('Rate limiter koneksi sedang penuh',503);
}
function limit(req){
  const tkn=authToken(req);
  const key=tkn&&sessions.has(tkn)?'session:'+tkn:'ip:'+clientAddress(req,trustedProxyIps);
  const result=consumeWindow(limits,key,{windowMs:10000,max:600,capacity:5000});
  if(result==='limited')fail('Terlalu banyak request',429);
  if(result==='capacity')fail('Rate limiter sedang penuh; coba lagi',503);
}
let lastScheduleError=0;
const gameTimer=setInterval(()=>{try{scheduledChanges(Date.now());}catch(e){if(Date.now()-lastScheduleError>=1000){lastScheduleError=Date.now();console.error('Scheduled snapshot failed:',e.message);}}for(const s of streams){try{
  let [r,p]=roomFor(s.t);const now=Date.now();p.last=now;
  if(s.res.writableNeedDrain){if(now-(s.blockedAt??=now)>10000){s.res.destroy();streams.delete(s);}continue;}
  s.blockedAt=null;
  const revision=r.revision??0;
  if(!snapshotRefreshDue(s,revision,now)){
    const heartbeat=heartbeatPacket(s,now);
    if(heartbeat!==null)s.res.write(heartbeat);
    continue;
  }
  const packet=nextPacket(s,view(r,p,now),now);
  s.revision=revision;s.refreshAt=nextViewChangeAt(r,now);
  if(packet!==null)s.res.write(packet);
}catch{s.res.end();streams.delete(s);}}},150).unref();
const saveTimer=setInterval(()=>{try{persist()}catch(e){console.error('Snapshot failed:',e.message)}},1000).unref();
let stopping=false;
function applySecurityHeaders(res){
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{applySecurityHeaders(res);try{if(stopping){res.setHeader('Connection','close');fail('Server sedang restart',503);}let u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')||['/live','/ready','/health'].includes(u.pathname))res.setHeader('Cache-Control','no-store');if(process.env.ENABLE_RUNTIME_DIAGNOSTICS==='true'&&u.pathname==='/__profile'&&req.method==='GET'){
  const peer=String(req.socket.remoteAddress||'').replace(/^::ffff:/i,'');
  if(peer!=='127.0.0.1'&&peer!=='::1')fail('Profiling hanya tersedia dari loopback',404);
  if(u.searchParams.get('phase')==='start'){profileCpuStart=process.cpuUsage();profileMemoryStart=process.memoryUsage();res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({status:'started'}));return;}
  if(u.searchParams.get('phase')==='sample'){
    const before=process.memoryUsage();
    const requestedGc=u.searchParams.get('gc')==='1';
    const gcAvailable=typeof global.gc==='function';
    if(requestedGc&&gcAvailable)global.gc();
    const after=process.memoryUsage();
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({before,after,gcRequested:requestedGc,gcAvailable,gcExecuted:requestedGc&&gcAvailable}));
    return;
  }
  if(u.searchParams.get('phase')==='end'&&profileCpuStart){const cpu=process.cpuUsage(profileCpuStart),memoryStart=profileMemoryStart,memoryEnd=process.memoryUsage();profileCpuStart=null;profileMemoryStart=null;res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({cpu,memoryStart,memoryEnd}));return;}
  fail('Profiling phase invalid',400);
}if(u.pathname==='/api/events'&&req.method==='GET'){let t=authToken(req);roomFor(t);limitStream(req,t);const clientId=req.headers['x-client-instance'];if(clientId!==undefined&&(typeof clientId!=='string'||! /^[a-f0-9]{32}$/.test(clientId)))fail('Identitas tab tidak valid');if(streams.size>=MAX_STREAMS&&!([...streams].some(s=>s.t===t)))fail('Koneksi server penuh',503);if(clientId){const session=sessions.get(t),previous=session.activeClient;session.activeClient=clientId;dirty=true;try{persist()}catch{session.activeClient=previous;dirty=true;fail('Penyimpanan session tidak tersedia',503);}}for(const s of streams)if(s.t===t){streams.delete(s);s.res.end('event: replaced\ndata: {}\n\n');}res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write(': connected\n\n');let s={t,res,clientId};streams.add(s);res.on('close',()=>streams.delete(s));return;}if((u.pathname==='/live'||u.pathname==='/ready'||u.pathname==='/health')&&req.method==='GET'){const live=u.pathname==='/live';const ready=storageHealthy;const ok=live||ready;res.writeHead(ok?200:503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({status:live?'alive':ready?'ready':'degraded'}));return;}if(u.pathname==='/api/action'&&req.method!=='POST'){res.setHeader('Allow','POST');fail('Method tidak diizinkan',405);}if(u.pathname==='/api/events'&&req.method!=='GET'){res.setHeader('Allow','GET');fail('Method tidak diizinkan',405);}if(u.pathname==='/api/action'&&req.method==='POST'){limit(req);if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))fail('Content-Type harus application/json',415);const declaredLength=req.headers['content-length'];if(declaredLength&&/^\d+$/.test(declaredLength)&&BigInt(declaredLength)>8192n){res.setHeader('Connection','close');fail('Request terlalu besar',413);}let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192){res.setHeader('Connection','close');fail('Request terlalu besar',413);}chunks.push(chunk);}let decoded;try{decoded=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Buffer.concat(chunks));}catch{fail('Encoding UTF-8 tidak valid');}let parsed=JSON.parse(decoded);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))fail('Request tidak valid');limitJoin(req,parsed);const actionToken=authToken(req),session=actionToken&&sessions.get(actionToken),clientId=req.headers['x-client-instance'];if(clientId!==undefined&&(typeof clientId!=='string'||! /^[a-f0-9]{32}$/.test(clientId)))fail('Identitas tab tidak valid');if(session?.activeClient&&session.activeClient!==clientId)fail('Session sedang aktif di tab lain. Ambil alih melalui Lanjutkan.',409);let result=executeAction(parsed,actionToken);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result));return;}if(u.pathname.startsWith('/api/'))fail('Endpoint tidak ditemukan',404);if(req.method!=='GET')fail('Method tidak diizinkan',405);let rel=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,rel);if(!file.startsWith(root+path.sep))fail('Not found',404);let actualFile;try{actualFile=await realpath(file);}catch(e){throw e;}if(actualFile!==publicRoot&&!actualFile.startsWith(publicRoot+path.sep))fail('Not found',404);if(actualFile===publicRoot)fail('Not found',404);let data=await readFile(actualFile);if(reactRequired&&actualFile===path.join(publicRoot,'index.html'))data=Buffer.from(data.toString('utf8').replace('</head>','<meta name="werewolf-react-required" content="true"></head>'));res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);}catch(e){if(!res.headersSent)res.writeHead(e.status||(e.code==='ENOENT'?404:e instanceof SyntaxError?400:500),{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.status||e.code==='ENOENT'||e instanceof SyntaxError?e.message:'Server error'}));}});
// Reject oversized Expect: 100-continue requests before inviting the client to send the body.
server.on('checkContinue',(req,res)=>{
  const length=req.headers['content-length'];
  const oversized=req.method==='POST'&&req.url?.split('?')[0]==='/api/action'&&length&&/^\d+$/.test(length)&&BigInt(length)>8192n;
  if(oversized){
    applySecurityHeaders(res);
    res.setHeader('Connection','close');
    res.writeHead(413,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:'Request terlalu besar'}));
    return;
  }
  res.writeContinue();
  server.emit('request',req,res);
});
// Drain requests before closing persistence; SSE connections never block shutdown.
function shutdown(){
  if(stopping)return;
  stopping=true;
  clearInterval(gameTimer);clearInterval(saveTimer);clearInterval(limiterCleanupTimer);
  for(const s of streams){s.res.end();}streams.clear();
  const timer=setTimeout(()=>{server.closeAllConnections();},5000);
  timer.unref();
  server.close(error=>{
    clearTimeout(timer);
    try{persist();storage.close();if(error)throw error;process.exitCode=0;}
    catch(e){console.error('Shutdown failed:',e);process.exitCode=1;}
  });
  server.closeIdleConnections();
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,shutdown);
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log('Werewolf listening',server.address().port));
