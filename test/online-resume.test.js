import test from 'node:test';
import assert from 'node:assert/strict';
import {OnlineConnection} from '../src/online.js';

class FakeSocket {
 static OPEN=1;
 static instances=[];
 constructor(url){this.url=url;this.readyState=0;this.sent=[];this.listeners=new Map();FakeSocket.instances.push(this);}
 addEventListener(name,callback){const callbacks=this.listeners.get(name)||[];callbacks.push(callback);this.listeners.set(name,callbacks);}
 emit(name,data){if(name==='open')this.readyState=FakeSocket.OPEN;if(name==='close')this.readyState=3;
  for(const callback of this.listeners.get(name)||[])callback({data});}
 send(raw){this.sent.push(JSON.parse(raw));}
 close(){this.readyState=3;}
}

test('official reconnection refreshes auth token instead of replaying an expired access token',async t=>{
 const previous=global.WebSocket;
 global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const seen=[];
 const c=new OnlineConnection(m=>seen.push(m),()=>{},async()=> 'fresh-jwt');
 c.open('wss://game.test',{type:'CREATE',accessToken:'expired-jwt',name:'X'});
 const initial=FakeSocket.instances[0];initial.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(initial.sent[0].accessToken,'expired-jwt');
 initial.emit('message',JSON.stringify({type:'JOINED',roomId:'A1B2C3',playerId:'p1',token:'room-token'}));
 initial.emit('close');
 clearTimeout(c.reconnectTimer);
 c._connect(true);
 const resumed=FakeSocket.instances[1];resumed.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(resumed.sent[0],{type:'RESUME',roomId:'A1B2C3',playerId:'p1',token:'room-token',accessToken:'fresh-jwt'});
 c.close();
});

test('LAN guests reconnect without requiring a Supabase token',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const c=new OnlineConnection(()=>{},()=>{},async()=>{throw Error('not signed in')});
 c.open('ws://127.0.0.1:8787',{type:'JOIN',roomId:'A1B2C3'});
 const initial=FakeSocket.instances[0];initial.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 initial.emit('message',JSON.stringify({type:'JOINED',roomId:'A1B2C3',playerId:'guest',token:'guest-token'}));
 initial.emit('close');clearTimeout(c.reconnectTimer);
 c._connect(true);const resumed=FakeSocket.instances[1];resumed.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(resumed.sent[0].accessToken,undefined);
 assert.equal(resumed.sent[0].type,'RESUME');
 c.close();
});

test('invalid official login refresh stops retries and never leaks stale token',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const statuses=[];
 const c=new OnlineConnection(()=>{},msg=>statuses.push(msg),async()=>{throw Error('refresh token revoked')});
 c.open('wss://game.test',{type:'JOIN',roomId:'A1B2C3',accessToken:'stale'});
 const initial=FakeSocket.instances[0];initial.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 initial.emit('message',JSON.stringify({type:'JOINED',roomId:'A1B2C3',playerId:'p',token:'room'}));
 initial.emit('close');clearTimeout(c.reconnectTimer);
 c._connect(true);const retry=FakeSocket.instances[1];retry.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(retry.sent.length,0);
 assert.equal(c.manual,true);
 assert(statuses.some(x=>x.includes('重新登入')));
});

test('spectator reconnects by re-subscribing to the live room, not by invalid player RESUME',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const c=new OnlineConnection(()=>{},()=>{});
 c.open('ws://127.0.0.1:8787',{type:'SPECTATE',roomId:'A1B2C3'});
 const first=FakeSocket.instances[0];first.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 first.emit('message',JSON.stringify({type:'JOINED',roomId:'A1B2C3',playerId:null,token:null,spectator:true}));
 first.emit('close');
 assert.ok(c.reconnectTimer,'spectator needs a short reconnect window');
 clearTimeout(c.reconnectTimer);
 c._connect(true);
 const next=FakeSocket.instances[1];next.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(next.sent[0],{type:'SPECTATE',roomId:'A1B2C3'});
 assert.equal(next.sent[0].accessToken,undefined,'LAN spectator must not send an auth header');
 c.close();
});
test('official spectator refreshes identity before restoring the view',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const c=new OnlineConnection(()=>{},()=>{},async()=> 'fresh-spectator-jwt');
 c.open('wss://game.test',{type:'SPECTATE',roomId:'A1B2C3',accessToken:'expired-jwt'});
 const first=FakeSocket.instances[0];first.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 first.emit('message',JSON.stringify({type:'JOINED',roomId:'A1B2C3',playerId:null,token:null,spectator:true}));
 first.emit('close');clearTimeout(c.reconnectTimer);
 c._connect(true);
 const next=FakeSocket.instances[1];next.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(next.sent[0],{type:'SPECTATE',roomId:'A1B2C3',accessToken:'fresh-spectator-jwt'});
 c.close();
});

test('a rejected token refresh on a retired socket cannot close a newly joined room',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 let rejectRefresh;
 const c=new OnlineConnection(()=>{},()=>{},()=>new Promise((_,reject)=>{rejectRefresh=reject}));
 t.after(()=>c.close());
 c.open('wss://game.test',{type:'JOIN',roomId:'OLD',accessToken:'expired'});
 const initial=FakeSocket.instances[0];initial.emit('open');
 initial.emit('message',JSON.stringify({type:'JOINED',roomId:'OLD',playerId:'p1',token:'old-session'}));
 initial.emit('close');clearTimeout(c.reconnectTimer);
 c._connect(true);const retry=FakeSocket.instances[1];retry.emit('open');
 assert.equal(typeof rejectRefresh,'function');
 c.open('wss://game.test',{type:'JOIN',roomId:'NEW',accessToken:'valid'});
 const next=FakeSocket.instances[2];next.emit('open');
 rejectRefresh(Error('old refresh revoked'));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(c.socket,next);assert.equal(c.manual,false);assert.equal(next.readyState,FakeSocket.OPEN);
 assert.equal(next.sent[0].roomId,'NEW');
});
test('socket send failure is reported without breaking the input loop',t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const c=new OnlineConnection(()=>{},()=>{});t.after(()=>c.close());
 c.open('wss://game.test',{type:'JOIN',roomId:'NEW'});const ws=FakeSocket.instances[0];ws.emit('open');
 ws.send=()=>{throw Error('socket closed during send')};
 assert.equal(c.send({type:'INPUT'}),false);
});

test('failed initial send does not announce a successful join or throw',async t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const statuses=[];const c=new OnlineConnection(()=>{},msg=>statuses.push(msg));t.after(()=>c.close());
 c.open('wss://game.test',{type:'JOIN',roomId:'NEW'});const ws=FakeSocket.instances[0];
 ws.send=()=>{throw Error('socket closed during send')};ws.emit('open');
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(statuses.some(x=>x.includes('傳送失敗')));
 assert.ok(!statuses.some(x=>x.includes('正在加入房間')));
});
test('normal send and non-open send return correct booleans',t=>{
 const previous=global.WebSocket;global.WebSocket=FakeSocket;FakeSocket.instances=[];
 t.after(()=>{global.WebSocket=previous});
 const c=new OnlineConnection(()=>{},()=>{});t.after(()=>c.close());
 assert.equal(c.send({type:'INPUT'}),false);
 c.open('ws://localhost:8787',{type:'JOIN',roomId:'NEW'});const ws=FakeSocket.instances[0];ws.emit('open');
 assert.equal(c.send({type:'INPUT'}),true);assert.deepEqual(ws.sent.at(-1),{type:'INPUT'});
});
