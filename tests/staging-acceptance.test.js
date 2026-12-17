import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stagingOrigin,verifyStaging,createPinnedLookup} from '../deploy/staging-acceptance.mjs';

const allowedOrigin='https://staging.werewolf.example.net';
const publicDns=async()=>[{address:'93.184.216.34',family:4}];
const options={allowedOrigin,resolve:publicDns};

test('staging requires a clean HTTPS origin and exact environment allowlist',()=>{
  for(const value of ['http://staging.werewolf.example.net','https://u:p@staging.werewolf.example.net','https://staging.werewolf.example.net/game','https://staging.werewolf.example.net/?x=1','https://staging.werewolf.example.net/#x','https://staging.werewolf.example.net/?','https://staging.werewolf.example.net/#','https://@staging.werewolf.example.net','https://other.example.net','https://127.0.0.1','https://localhost']) {
    assert.throws(()=>stagingOrigin(value,allowedOrigin));
  }
  assert.throws(()=>stagingOrigin(allowedOrigin,''));
  assert.equal(stagingOrigin(allowedOrigin+'/',allowedOrigin),allowedOrigin);
});

const fixture = (version) => async (url, requestOptions) => {
  assert.equal(requestOptions.redirect,'error');
  const path=new URL(url).pathname;
  if(path==='/live')return Response.json({status:'alive'});
  if(path==='/ready')return Response.json({status:'ready'});
  if(path==='/api/action')return new Response('',{status:405,headers:{allow:'POST'}});
  return new Response('Werewolf v'+version+'</p>',{headers:{'x-content-type-options':'nosniff','content-security-policy':"default-src 'self'"}});
};

test('matching allowlisted public staging release passes all read-only checks',async()=>assert.equal((await verifyStaging(allowedOrigin,'1.0.0',fixture('1.0.0'),options)).ok,true));
test('wrong release version fails closed',async()=>assert.equal((await verifyStaging(allowedOrigin,'1.0.0',fixture('0.9.0'),options)).ok,false));
test('network errors fail closed',async()=>assert.equal((await verifyStaging(allowedOrigin,'1.0.0',async()=>{throw Error('offline')},options)).ok,false));
test('version prefix is not sufficient',async()=>assert.equal((await verifyStaging(allowedOrigin,'1.0.0',fixture('1.0.0-rc.1'),options)).ok,false));
test('private DNS answers are rejected before any HTTP request',async()=>{
  let requested=false;
  await assert.rejects(()=>verifyStaging(allowedOrigin,'1.0.0',async()=>{requested=true;return new Response();},{allowedOrigin,resolve:async()=>[{address:'127.0.0.1',family:4}]}),/public IP/);
  assert.equal(requested,false);
});
test('mixed public and private DNS answers are rejected',async()=>{
  await assert.rejects(()=>verifyStaging(allowedOrigin,'1.0.0',fixture('1.0.0'),{allowedOrigin,resolve:async()=>[{address:'93.184.216.34',family:4},{address:'10.0.0.2',family:4}]}),/public IP/);
});
test('IPv4-mapped and non-global IPv6 DNS answers are rejected',async()=>{
  for (const address of ['::ffff:10.0.0.1','2001:db8::1','2001:20::1','fc00::1','fe80::1','2002:7f00:1::']) {
    await assert.rejects(()=>verifyStaging(allowedOrigin,'1.0.0',fixture('1.0.0'),{allowedOrigin,resolve:async()=>[{address,family:6}]}),/public IP/);
  }
});
test('staging health rejects misleading text and invalid status',async()=>{
  for(const response of [()=>new Response('not ready'),()=>Response.json({status:'not ready'}),()=>Response.json({status:'degraded',message:'ready'}),()=>new Response('{bad json',{headers:{'content-type':'application/json'}})]) {
    const result=await verifyStaging(allowedOrigin,'1.0.0',async(url,opts)=>new URL(url).pathname==='/ready'?response():fixture('1.0.0')(url,opts),options);
    assert.equal(result.ok,false);
    assert.equal(result.checks.find(c=>c.name==='readiness').ok,false);
  }
});


test('verified DNS addresses are pinned to the TLS connection lookup',()=>{
  const lookup=createPinnedLookup('staging.werewolf.example.net',[{address:'93.184.216.34',family:4}]);
  let answer;
  lookup('staging.werewolf.example.net',{},(error,address,family)=>{assert.ifError(error);answer={address,family};});
  assert.deepEqual(answer,{address:'93.184.216.34',family:4});
  let all;
  lookup('staging.werewolf.example.net',{all:true},(error,records)=>{assert.ifError(error);all=records;});
  assert.deepEqual(all,[{address:'93.184.216.34',family:4}]);
});

test('pinned DNS lookup refuses a second hostname',()=>{
  const lookup=createPinnedLookup('staging.werewolf.example.net',[{address:'93.184.216.34',family:4}]);
  let failure;
  lookup('attacker.example.net',{},error=>{failure=error;});
  assert.match(failure.message,/Unexpected hostname/);
});

test('pinned DNS lookup refuses unvalidated private addresses',()=>{
  assert.throws(()=>createPinnedLookup('staging.werewolf.example.net',[{address:'10.0.0.1',family:4}]),/validated public DNS/);
});
