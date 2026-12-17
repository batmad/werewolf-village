import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestApi} from '../public/api-client.js';

const ok=(payload)=>({ok:true,status:200,json:async()=>payload});

test('action requests carry authentication and stale-action guards',async()=>{
  let captured;
  const result=await requestApi({
    action:'act',
    data:{target:'player-2'},
    token:'abc123',
    clientId:'client-7',
    state:{phase:'night',round:3,matchId:'match-9'},
    fetcher:async(url,options)=>{captured={url,options};return ok({success:true});}
  });
  assert.deepEqual(result,{success:true});
  assert.equal(captured.url,'/api/action');
  assert.equal(captured.options.method,'POST');
  assert.equal(captured.options.headers.Authorization,'Bearer abc123');
  assert.equal(captured.options.headers['X-Client-Instance'],'client-7');
  assert.deepEqual(JSON.parse(captured.options.body),{
    action:'act',expectedPhase:'night',expectedRound:3,expectedMatchId:'match-9',target:'player-2'
  });
  assert.ok(captured.options.signal instanceof AbortSignal);
});

test('non-phase actions do not receive stale-action metadata',async()=>{
  let body;
  await requestApi({
    action:'chat',data:{text:'hello'},state:{phase:'day',round:2,matchId:'m'},
    fetcher:async(_url,options)=>{body=JSON.parse(options.body);return ok({sent:true});}
  });
  assert.deepEqual(body,{action:'chat',text:'hello'});
});

test('server validation errors are surfaced to the caller',async()=>{
  await assert.rejects(
    requestApi({action:'start',fetcher:async()=>({ok:false,status:400,json:async()=>({error:'Room belum siap'})})}),
    /Room belum siap/
  );
});

test('malformed server responses produce a controlled error',async()=>{
  await assert.rejects(
    requestApi({action:'state',fetcher:async()=>({ok:true,status:200,json:async()=>{throw new Error('bad json')}})}),
    /Respons server tidak valid/
  );
});

test('requests abort when the configured timeout expires',async()=>{
  await assert.rejects(
    requestApi({
      action:'state',
      timeoutMs:5,
      fetcher:(_url,{signal})=>new Promise((_resolve,reject)=>{
        const keepAlive=setTimeout(()=>reject(new Error('timeout signal did not fire')),100);
        const fail=error=>{clearTimeout(keepAlive);reject(error);};
        if(signal.aborted){fail(signal.reason);return;}
        signal.addEventListener('abort',()=>fail(signal.reason),{once:true});
      })
    }),
    error=>error?.name==='TimeoutError'
  );
});

test('caller data cannot override action identity or stale-action guards',async()=>{
  let body;
  await requestApi({
    action:'act',
    data:{action:'leave',expectedPhase:'day',expectedRound:99,expectedMatchId:'forged',target:'player-3'},
    state:{phase:'night',round:4,matchId:'match-trusted'},
    fetcher:async(_url,options)=>{body=JSON.parse(options.body);return ok({accepted:true});}
  });
  assert.equal(body.action,'act');
  assert.equal(body.expectedPhase,'night');
  assert.equal(body.expectedRound,4);
  assert.equal(body.expectedMatchId,'match-trusted');
  assert.equal(body.target,'player-3');
});

test('rendered action context rejects stale phase, match, and round before dispatch',async()=>{
  const {isCurrentActionContext}=await import('../public/api-client.js');
  const state={phase:'night',round:2,matchId:'m2'};
  const data={expectedPhase:'night',expectedRound:2,expectedMatchId:'m2'};
  for(const action of ['act','pair','potion','hunt']){
    assert.equal(isCurrentActionContext(action,data,state),true);
    for(const change of [{expectedPhase:'day'},{expectedRound:1},{expectedMatchId:'m1'}])
      assert.equal(isCurrentActionContext(action,{...data,...change},state),false);
    assert.equal(isCurrentActionContext(action,{},state),false);
    assert.equal(isCurrentActionContext(action,data,null),false);
  }
  assert.equal(isCurrentActionContext('chat',{},null),true);
});

 test('timeout during response body decoding is not misreported as invalid JSON', async()=>{
  await assert.rejects(requestApi({action:'state',timeoutMs:5,fetcher:async(_url,{signal})=>({ok:true,status:200,json:()=>new Promise((resolve,reject)=>{
    const hold=setTimeout(()=>resolve({late:true}),100);
    const abort=()=>{clearTimeout(hold);reject(signal.reason);};
    if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
  })})}),error=>error?.name==='TimeoutError');
});
 test('late decoded response cannot report success after deadline', async()=>{
  await assert.rejects(requestApi({action:'state',timeoutMs:5,fetcher:async()=>({ok:true,status:200,json:async()=>{await new Promise(resolve=>setTimeout(resolve,30));return {success:true};}})}),error=>error?.name==='TimeoutError');
});
test('session cancellation interrupts request without waiting for deadline',async()=>{
 const controller=new AbortController();const pending=requestApi({action:'state',sessionSignal:controller.signal,fetcher:async(_url,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 controller.abort();await assert.rejects(pending,e=>e.name==='AbortError');
});
test('already cancelled session never dispatches fetch',async()=>{
 const controller=new AbortController();controller.abort();await assert.rejects(requestApi({action:'state',sessionSignal:controller.signal,fetcher:async()=>assert.fail('dispatched')}),e=>e.name==='AbortError');
});

test('API client works without newer AbortSignal static helpers', async()=>{
 const any=AbortSignal.any, timeout=AbortSignal.timeout;
 try { AbortSignal.any=undefined; AbortSignal.timeout=undefined;
 const controller=new AbortController();
 assert.deepEqual(await requestApi({action:'state',sessionSignal:controller.signal,fetcher:async()=>ok({ready:true})}),{ready:true});
 } finally { AbortSignal.any=any; AbortSignal.timeout=timeout; }
});

test('cancelled session does not decode a late response body',async()=>{const controller=new AbortController();let decoded=false;await assert.rejects(requestApi({action:'state',sessionSignal:controller.signal,fetcher:async()=>{controller.abort();return {ok:true,json:async()=>{decoded=true;return {};}};}}),{name:'AbortError'});assert.equal(decoded,false);});

 test('uncooperative transport cannot keep API pending past timeout',async()=>{
 await assert.rejects(requestApi({action:'state',timeoutMs:10,fetcher:()=>new Promise(()=>{})}),{name:'TimeoutError'});
});
 test('uncooperative body decoder cannot keep API pending after session cancellation',async()=>{
 const controller=new AbortController();let decoding;const entered=new Promise(r=>decoding=r);
 const result=requestApi({action:'state',sessionSignal:controller.signal,fetcher:async()=>({ok:true,json:()=>{decoding();return new Promise(()=>{});}})});
 await entered;controller.abort();await assert.rejects(result,{name:'AbortError'});
});
