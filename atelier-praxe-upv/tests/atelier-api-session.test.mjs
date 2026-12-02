import assert from 'node:assert/strict';
import test from 'node:test';
import {createAtelierApi,AtelierApiError} from '../atelier-api.mjs';

const origin='https://atelier.example.test';
const actor=(key='student-a',token='fictional-token')=>({sessionKey:key,token});
const json=()=>new Response(JSON.stringify({items:[]}),{headers:{'Content-Type':'application/json'}});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
const errorCode=code=>err=>err instanceof AtelierApiError && err.code===code;

test('closing a session cancels pending requests and forbids new ones',async()=>{
 const started=deferred();let calls=0;
 const api=createAtelierApi({origin,getSession:()=>actor(),fetchImpl:(_,options)=>{
  calls++;started.resolve(options.signal);
  return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
 }});
 const pending=assert.rejects(api.listPlacements(),errorCode('session_changed'));
 const signal=await started.promise;
 api.close();assert.equal(signal.aborted,true);
 await pending;await assert.rejects(api.listDocuments(),errorCode('session_changed'));
 assert.equal(calls,1);
});

test('loss of verified identity closes a previously bound client, including concurrent requests',async()=>{
 const started=deferred();let fail=false,calls=0;
 const api=createAtelierApi({origin,getSession:()=>{if(fail)throw Error('provider unavailable');return actor();},fetchImpl:(_,options)=>{
  calls++;started.resolve(options.signal);
  return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
 }});
 const pending=assert.rejects(api.listPlacements(),errorCode('session_changed'));
 const signal=await started.promise;
 fail=true;await assert.rejects(api.listDocuments(),errorCode('unauthenticated'));
 assert.equal(signal.aborted,true);await pending;
 fail=false;await assert.rejects(api.listPlacements(),errorCode('session_changed'));
 assert.equal(calls,1);
});

test('account replacement during JSON decoding cannot deliver previous response or error',async()=>{
 let identity=actor();const decoding=deferred(),body=deferred();let signal;
 const api=createAtelierApi({origin,getSession:()=>identity,fetchImpl:async(_,options)=>{
  signal=options.signal;
  return {ok:true,headers:new Headers({'content-type':'application/json'}),json(){decoding.resolve();return body.promise;}};
 }});
 const pending=assert.rejects(api.listPlacements(),errorCode('session_changed'));
 await decoding.promise;identity=actor('student-b');body.reject(Error('invalid JSON'));await pending;
 assert.equal(signal.aborted,true);await assert.rejects(api.listPlacements(),errorCode('session_changed'));
});

test('account replacement during file download discards binary data',async()=>{
 let identity=actor();const decoding=deferred(),body=deferred();
 const api=createAtelierApi({origin,getSession:()=>identity,fetchImpl:async()=>({
  ok:true,headers:new Headers({'content-type':'application/pdf'}),blob(){decoding.resolve();return body.promise;}
 })});
 const pending=assert.rejects(api.downloadDocument('doc-a'),errorCode('session_changed'));
 await decoding.promise;identity=actor('student-b');body.resolve(new Blob(['fictional'],{type:'application/pdf'}));await pending;
});

test('token renewal for same session preserves same-origin and no-store transport',async()=>{
 let identity=actor(),calls=[];
 const api=createAtelierApi({origin,getSession:()=>identity,fetchImpl:async(url,options)=>{calls.push({url,options});return json();}});
 await api.listPlacements();identity=actor('student-a','renewed-fictional-token');
 await api.listDocuments({practiceId:'practice-a'});
 assert.equal(calls.length,2);
 for(const {url,options} of calls){
  assert.ok(url.startsWith(origin+'/api/'));assert.equal(options.cache,'no-store');
  assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.signal.aborted,false);
 }
 assert.equal(calls[1].options.headers.Authorization,'Bearer renewed-fictional-token');
});

test('a failed write is never silently repeated',async()=>{
 let calls=0;
 const api=createAtelierApi({origin,getSession:()=>actor(),fetchImpl:async()=>{calls++;throw Error('network');}});
 await assert.rejects(api.createPlacement('practice-a'),errorCode('network'));assert.equal(calls,1);
});

test('invalid origin and public demo domains are rejected before identity is requested',()=>{
 let called=0;const getSession=()=>{called++;return actor();};
 assert.throws(()=>createAtelierApi({origin:'not an origin',getSession}),errorCode('invalid'));
 const old=Object.getOwnPropertyDescriptor(globalThis,'location');
 try{
  for(const href of ['https://example.github.io/atelier/','https://atelier.example.test/?demo=1']){
   Object.defineProperty(globalThis,'location',{value:new URL(href),configurable:true});
   assert.throws(()=>createAtelierApi({getSession}),errorCode('invalid'));
  }
 }finally{if(old)Object.defineProperty(globalThis,'location',old);else delete globalThis.location;}
 assert.equal(called,0);
});

test('server 401 closes cached identity, aborts other requests and never retries a write',async()=>{
 const started=deferred();let calls=0,reads=0,identity=actor();
 const api=createAtelierApi({origin,getSession:()=>identity,fetchImpl:(_,options)=>{
  calls++;
  if(options.method==='POST')return {status:401,ok:false,json(){reads++;throw Error('do not read');}};
  started.resolve(options.signal);
  return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));
 }});
 const pending=assert.rejects(api.listPlacements(),errorCode('session_changed'));
 const signal=await started.promise;
 await assert.rejects(api.createPlacement('practice-a'),err=>errorCode('unauthenticated')(err)&&err.status===401);
 assert.equal(signal.aborted,true);await pending;
 identity=actor('student-a','renewed-token');
 await assert.rejects(api.listDocuments(),errorCode('session_changed'));
 assert.equal(calls,2);assert.equal(reads,0);
});

test('server 401 discards a simultaneous response even if fetch ignores cancellation',async()=>{
 const started=deferred(),late=deferred();
 const api=createAtelierApi({origin,getSession:()=>actor(),fetchImpl:async(url)=>{
  if(url.endsWith('/api/placements')){started.resolve();return late.promise;}
  return new Response(null,{status:401});
 }});
 const pending=assert.rejects(api.listPlacements(),errorCode('session_changed'));
 await started.promise;await assert.rejects(api.listDocuments(),errorCode('unauthenticated'));
 late.resolve(json());await pending;
});

test('server 403 denies a resource without destroying an otherwise valid session',async()=>{
 let calls=0;
 const api=createAtelierApi({origin,getSession:()=>actor(),fetchImpl:async()=>++calls===1?new Response(JSON.stringify({error:'forbidden'}),{status:403}):json()});
 await assert.rejects(api.getDocument('foreign-doc'),err=>errorCode('forbidden')(err)&&err.status===403);
 assert.deepEqual(await api.listPlacements(),{items:[]});assert.equal(calls,2);
});
