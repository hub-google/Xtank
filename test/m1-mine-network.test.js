import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {WebSocket}=require('ws');
const {createHost}=require('../server/host.cjs');
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
async function dial(port){
 const ws=new WebSocket('ws://127.0.0.1:'+port);ws.queue=[];
 ws.on('message',m=>ws.queue.push(JSON.parse(String(m))));
 await new Promise((ok,fail)=>{ws.once('open',ok);ws.once('error',fail)});return ws;
}
async function take(ws,type,predicate=()=>true){
 for(let n=0;n<700;n++){const i=ws.queue.findIndex(m=>m.type===type&&predicate(m));if(i>=0)return ws.queue.splice(i,1)[0];await sleep(10);}
 throw Error('timeout '+type);
}
const send=(ws,msg)=>ws.send(JSON.stringify(msg));
test('real LAN sockets filter hostile hidden mines and placement events per viewer',async()=>{
 const host=await createHost({host:'127.0.0.1',port:0});const sockets=[];
 try{
  const a=await dial(host.port),b=await dial(host.port);sockets.push(a,b);
  send(a,{type:'CREATE',name:'Owner',tank:'X',mode:'FFA',mapId:'desk',capacity:2});
  const {roomId}=await take(a,'JOINED');send(b,{type:'JOIN',roomId,name:'Enemy',tank:'X'});
  await take(b,'JOINED');await take(a,'LOBBY',m=>m.people.length===2);
  send(a,{type:'START'});const {slotId}=await take(a,'START');await take(b,'START');
  const observer=await dial(host.port);sockets.push(observer);
  send(observer,{type:'SPECTATE',roomId});await take(observer,'START');
  send(a,{type:'INPUT',seq:1,dx:0,dz:0,aimYaw:0,fire:true,weapon:'cloaking_mine'});
  const own=await take(a,'SNAPSHOT',m=>m.projectiles.some(p=>p.owner===slotId&&p.kind==='cloaking_mine'));
  const mine=own.projectiles.find(p=>p.owner===slotId&&p.kind==='cloaking_mine');
  for(const ws of [b,observer]){
   const frame=await take(ws,'SNAPSHOT',m=>m.tick>=own.tick);
   assert.equal(frame.projectiles.some(p=>p.id===mine.id),false);
   assert.equal([...ws.queue,frame].filter(m=>m.type==='SNAPSHOT').flatMap(m=>m.events||[]).some(e=>e.type==='fire'&&e.weapon==='cloaking_mine'&&e.owner===slotId),false);
  }
  send(a,{type:'INPUT',seq:2,dx:0,dz:0,aimYaw:0,fire:true,weapon:'mine'});
  const normal=await take(b,'SNAPSHOT',m=>m.projectiles.some(p=>p.owner===slotId&&p.kind==='mine'));
  assert.ok(normal.projectiles.some(p=>p.owner===slotId&&p.kind==='mine'));
 }finally{for(const ws of sockets)ws.terminate();await host.close();}
});
