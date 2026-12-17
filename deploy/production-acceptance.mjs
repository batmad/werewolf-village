#!/usr/bin/env node
const base=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,'');
const checks=[];
async function check(name,path,validate){
  try{
    const response=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(5000)});
    const body=await response.text();
    const result=validate(response,body);
    checks.push({name,ok:result===true,detail:result===true?'ok':String(result)});
  }catch(error){checks.push({name,ok:false,detail:error.message});}
}
await check('liveness','/live',(r,b)=>r.status===200&&b.includes('alive'));
await check('readiness','/ready',(r,b)=>r.status===200&&b.includes('ready'));
await check('health','/health',(r,b)=>r.status===200&&b.includes('ready'));
await check('application shell','/',(r,b)=>r.status===200&&/Werewolf/.test(b)&&/app\.js/.test(b));
await check('client target module','/targeting.js',(r,b)=>r.status===200&&/targetsForAction/.test(b));
await check('lobby form module','/lobby-form.js',(r,b)=>r.status===200&&/mountLobbyForm/.test(b));
await check('chat panel module','/chat-panel.js',(r,b)=>r.status===200&&/mountChatPanel/.test(b));
await check('security headers','/',r=>Boolean(r.headers.get('x-content-type-options'))&&Boolean(r.headers.get('content-security-policy')));
await check('missing private API auth','/api/action',r=>r.status===405&&r.headers.get('allow')==='POST');
try {
 const r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'state'}),signal:AbortSignal.timeout(5000)});
 await r.text(); checks.push({name:'unauthenticated state POST',ok:r.status===401,detail:String(r.status)});
} catch(error){checks.push({name:'unauthenticated state POST',ok:false,detail:error.message});}
for(const item of checks) console.log(`${item.ok?'PASS':'FAIL'} ${item.name}: ${item.detail}`);
console.log(`${checks.filter(x=>x.ok).length}/${checks.length} production acceptance checks passed`);
if(checks.some(x=>!x.ok))process.exitCode=1;
