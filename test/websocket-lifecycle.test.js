import test from 'node:test';
import assert from 'node:assert/strict';
import {OnlineConnection} from '../src/online.js';

test('retired WebSocket close cannot cancel the heartbeat of a newer connection',()=>{
 const originalSocket=globalThis.WebSocket;
 const originalSetInterval=globalThis.setInterval;
 const originalClearInterval=globalThis.clearInterval;
 const stopped=new Set();
 let nextTimer=0;
 class FakeWebSocket {
  static OPEN=1;
  static sockets=[];
  constructor(url){this.url=url;this.readyState=0;this.handlers=new Map();this.sent=[];FakeWebSocket.sockets.push(this);}
  addEventListener(type,callback){const entries=this.handlers.get(type)||[];entries.push(callback);this.handlers.set(type,entries);}
  dispatch(type,detail={}){for(const handler of this.handlers.get(type)||[])handler(detail);}
  open(){this.readyState=FakeWebSocket.OPEN;this.dispatch('open');}
  joined(roomId,playerId,token){this.dispatch('message',{data:JSON.stringify({type:'JOINED',roomId,playerId,token})});}
  send(data){this.sent.push(JSON.parse(data));}
  close(){this.readyState=3;}
 }
 let connection;
 try{
  globalThis.WebSocket=FakeWebSocket;
  globalThis.setInterval=()=>({id:++nextTimer});
  globalThis.clearInterval=timer=>{if(timer)stopped.add(timer.id);};
  connection=new OnlineConnection(()=>{},()=>{});
  connection.open('ws://127.0.0.1:4100',{type:'CREATE',name:'First'});
  const first=FakeWebSocket.sockets[0];
  first.open();first.joined('AAAAAA','player-first','token-first');
  const retiredHeartbeat=connection.pingTimer;
  assert.ok(retiredHeartbeat);
  connection.open('ws://127.0.0.1:4200',{type:'CREATE',name:'Second'});
  const second=FakeWebSocket.sockets[1];
  second.open();second.joined('BBBBBB','player-second','token-second');
  const activeHeartbeat=connection.pingTimer;
  assert.ok(activeHeartbeat);
  assert.notEqual(activeHeartbeat.id,retiredHeartbeat.id);
  assert.ok(stopped.has(retiredHeartbeat.id),'retired heartbeat must be cleared on deliberate connection switch');
  first.dispatch('close');
  assert.equal(connection.socket,second);
  assert.equal(connection.pingTimer,activeHeartbeat,'stale close may not clear the replacement heartbeat');
  assert.ok(!stopped.has(activeHeartbeat.id),'replacement heartbeat must remain active');
  assert.equal(connection.roomId,'BBBBBB');
  assert.equal(connection.playerId,'player-second');
 }finally{
  connection?.close();
  globalThis.WebSocket=originalSocket;
  globalThis.setInterval=originalSetInterval;
  globalThis.clearInterval=originalClearInterval;
 }
});
