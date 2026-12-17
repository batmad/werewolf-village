import test from 'node:test';
import assert from 'node:assert/strict';
import {SessionScope} from '../public/session-scope.js';
import {readFileSync} from 'node:fs';
test('obsolete success cannot update a new session',async()=>{
 const scope=new SessionScope();let resolve;const pending=scope.run(()=>new Promise(r=>resolve=r),()=>assert.fail());scope.invalidate();resolve({ok:true});assert.equal(await pending,null);assert.deepEqual(await scope.run(async()=>({ok:true}),()=>assert.fail()),{ok:true});
});
test('obsolete errors do not notify new session; current errors still notify',async()=>{
 const scope=new SessionScope();let reject;const errors=[];const pending=scope.run(()=>new Promise((_,r)=>reject=r),e=>errors.push(e.message));scope.invalidate();reject(Error('old'));assert.equal(await pending,null);assert.deepEqual(errors,[]);assert.equal(await scope.run(async()=>{throw Error('current')},e=>errors.push(e.message)),null);assert.deepEqual(errors,['current']);
});
test('frontend invalidates session on reconnect, takeover, expiry and manual exit',()=>{
 const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');assert.match(app,/function connect\(\)\{sessionScope.invalidate\(\)/);assert.match(app,/if\(event==='replaced'\)\{sessionScope.invalidate\(\)/);assert.match(app,/if\(res.status===401\|\|res.status===404\)\{sessionScope.invalidate\(\)/);assert.match(app,/sessionScope.invalidate\(\);online=false;resetMovement\(\);stream\?\.close\(\);state=null;updateSessionView\(\{snapshot:null,actionHidden:true,toastHidden:true\}\);clearSessionViews\(\)/);const cleanup=app.slice(app.indexOf('function clearSessionViews()'),app.indexOf('function connect()'));for(const call of ["coords.clear()","signature=''","actionContext=''","cupidSelection.reset()","chatPanel.reset()","resetRoster(","resetActions("])assert.ok(cleanup.includes(call),call);
});
test('invalidation aborts old request signals and renews scope',async()=>{
 const scope=new SessionScope();let oldSignal;const errors=[];
 const pending=scope.run(signal=>{oldSignal=signal;return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));},e=>errors.push(e));
 scope.invalidate();assert.equal(oldSignal.aborted,true);assert.equal(await pending,null);assert.deepEqual(errors,[]);
 assert.equal(await scope.run(async signal=>signal.aborted,()=>assert.fail()),false);
});
