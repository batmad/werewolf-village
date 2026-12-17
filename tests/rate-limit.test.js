import test from 'node:test';
import assert from 'node:assert/strict';
import {consumeWindow,clientAddress,pruneExpiredWindows,normalizeAddress} from '../rate-limit.js';

test('fixed window permits configured requests and then limits',()=>{
  const map=new Map();
  for(let i=0;i<3;i++) assert.equal(consumeWindow(map,'ip',{now:1000,windowMs:10000,max:3,capacity:10}),'ok');
  assert.equal(consumeWindow(map,'ip',{now:1000,windowMs:10000,max:3,capacity:10}),'limited');
});

test('expired window resets the counter',()=>{
  const map=new Map([['ip',{start:1000,count:99}]]);
  assert.equal(consumeWindow(map,'ip',{now:11000,windowMs:10000,max:2,capacity:10}),'ok');
  assert.deepEqual(map.get('ip'),{start:11000,count:1});
});

test('capacity is bounded and expired keys are pruned before rejecting',()=>{
  const map=new Map([['old',{start:0,count:1}],['active',{start:950,count:1}]]);
  assert.equal(consumeWindow(map,'new',{now:1000,windowMs:1000,max:2,capacity:2}),'ok');
  assert.equal(map.has('old'),false);
  assert.equal(map.size,2);
});

test('full map rejects new identities instead of growing without bound',()=>{
  const map=new Map([['a',{start:950,count:1}],['b',{start:950,count:1}]]);
  assert.equal(consumeWindow(map,'c',{now:1000,windowMs:1000,max:2,capacity:2}),'capacity');
  assert.equal(map.size,2);
});


test('forwarded address is ignored for an untrusted peer',()=>{
  const req={socket:{remoteAddress:'198.51.100.8'},headers:{'x-real-ip':'203.0.113.7'}};
  assert.equal(clientAddress(req,new Set(['127.0.0.1'])),'198.51.100.8');
});

test('trusted proxy may supply a valid X-Real-IP address',()=>{
  const req={socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':'203.0.113.7'}};
  assert.equal(clientAddress(req,new Set(['127.0.0.1'])),'203.0.113.7');
});

test('invalid forwarded address falls back to trusted proxy peer',()=>{
  const req={socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':'not-an-ip'}};
  assert.equal(clientAddress(req,new Set(['127.0.0.1'])),'127.0.0.1');
});

test('IPv4-mapped IPv6 peer matches normalized trusted proxy entry',()=>{
  const req={socket:{remoteAddress:'::ffff:127.0.0.1'},headers:{'x-real-ip':'203.0.113.9'}};
  assert.equal(clientAddress(req,new Set(['127.0.0.1'])),'203.0.113.9');
});


test('periodic pruning removes expired identities and retains active windows',()=>{
  const map=new Map([
    ['expired-a',{start:1000,count:1}],
    ['active',{start:9500,count:2}],
    ['expired-b',{start:0,count:3}]
  ]);
  assert.equal(pruneExpiredWindows(map,{now:11000,windowMs:10000}),2);
  assert.deepEqual([...map.keys()],['active']);
  assert.equal(pruneExpiredWindows(map,{now:11000,windowMs:10000}),0);
});


test('IPv6 aliases share a canonical limiter identity',()=>{
  const trusted=new Set(['127.0.0.1']);
  const map=new Map();
  for(const ip of ['2001:0DB8:0:0:0:0:0:1','2001:db8::1']){
    const key=clientAddress({socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':ip}},trusted);
    assert.equal(key,'2001:db8::1');
    const expected=map.size?'limited':'ok';
    assert.equal(consumeWindow(map,key,{now:1000,windowMs:10000,max:1,capacity:10}),expected);
  }
  assert.equal(map.size,1);
});

test('mapped hexadecimal and dotted IPv4 aliases share identity',()=>{
  for(const ip of ['::ffff:c000:201','::FFFF:192.0.2.1','0:0:0:0:0:ffff:c000:201','192.0.2.1']) assert.equal(normalizeAddress(ip),'192.0.2.1');
});

test('malformed and multi-address headers fall back to peer',()=>{
  const trusted=new Set(['::1']);
  for(const ip of ['192.0.2.1, 192.0.2.2',['192.0.2.1'],'bad']) assert.equal(clientAddress({socket:{remoteAddress:'0:0:0:0:0:0:0:1'},headers:{'x-real-ip':ip}},trusted),'::1');
});
