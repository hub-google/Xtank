import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionTokenProvider,createSharedTokenProvider} from '../src/session-refresh.js';
const expired=()=>({access_token:'old',refresh_token:'refresh-a',expires_at:1,user:{id:'a'},needsAccountUpgrade:true});
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};}
test('simultaneous expired requests share one refresh and preserve account metadata',async()=>{
 let session=expired(),calls=0;const d=deferred();
 const get=createSessionTokenProvider({read:()=>session,write:v=>{session=v},refresh:()=>{calls++;return d.promise},now:()=>100});
 const requests=Array.from({length:12},()=>get());await Promise.resolve();
 assert.equal(calls,1);d.resolve({access_token:'new',refresh_token:'refresh-b',expires_in:3600});
 assert.deepEqual(await Promise.all(requests),Array(12).fill('new'));
 assert.equal(session.user.id,'a');assert.equal(session.needsAccountUpgrade,true);assert.equal(session.expires_at,3700);
 assert.equal(await get(),'new');assert.equal(calls,1);
});
test('late refresh cannot restore a signed-out or switched account',async()=>{
 for(const replacement of [null,{access_token:'b-token',refresh_token:'b-refresh',expires_at:4000,user:{id:'b'}}]){
  let session=expired(),writes=0;const d=deferred();
  const get=createSessionTokenProvider({read:()=>session,write:v=>{writes++;session=v},refresh:()=>d.promise,now:()=>100});
  const result=get();await Promise.resolve();session=replacement;
  d.resolve({access_token:'late',refresh_token:'late-refresh'});
  await assert.rejects(result,/登入狀態已變更/);assert.equal(session,replacement);assert.equal(writes,0);
 }
});
test('failed refresh can retry without persisting incomplete tokens',async()=>{
 let session=expired(),calls=0;const initial=session;
 const get=createSessionTokenProvider({read:()=>session,write:v=>session=v,refresh:async()=>++calls===1?{access_token:'partial'}:{access_token:'valid',refresh_token:'new'},now:()=>100});
 await assert.rejects(get(),/更新失敗/);assert.equal(session,initial);
 assert.equal(await get(),'valid');assert.equal(calls,2);
});

test('two tabs sharing a Web Lock use only one rotated refresh token',async()=>{
 let shared=expired(),calls=0,tail=Promise.resolve();
 const lock=task=>{const result=tail.then(task);tail=result.catch(()=>{});return result};
 function tab(){let local={...shared};const read=()=>local,adopt=v=>{local=v};
 const getLocal=createSessionTokenProvider({read,write:v=>{local=v;shared=v;},refresh:async()=>{calls++;return {access_token:'new',refresh_token:'rotated'}},now:()=>100});
 return createSharedTokenProvider({getLocal,read,readShared:()=>shared,adopt,lock});}
 const first=tab(),second=tab();assert.deepEqual(await Promise.all([first(),second()]),['new','new']);assert.equal(calls,1);
});
test('a tab never adopts the credentials of a different account',async()=>{
 let local=expired(),calls=0;
 const get=createSharedTokenProvider({getLocal:()=>{calls++},read:()=>local,readShared:()=>({user:{id:'b'},access_token:'other'}),adopt:v=>{local=v}});
 await assert.rejects(get(),/重新登入/);assert.equal(local,null);assert.equal(calls,0);
});
