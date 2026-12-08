import test from 'node:test';
import assert from 'node:assert/strict';
import {yawAfterPlayerRespawn} from '../src/respawn-aim.js';
const opts={cameraMode:4,spectating:false,width:84,depth:56};
const facesInterior=(x,z,yaw)=>{
 const dx=42-x,dz=56*.36-z;
 return -Math.sin(yaw)*dx-Math.cos(yaw)*dz>0;
};
test('local first-person tank reorients inward after respawning at any outer corner',()=>{
 for(const [x,z] of [[7,8],[77,8],[7,48],[77,48]]){
  const yaw=yawAfterPlayerRespawn({type:'respawn',id:'player',x,z},2.8,opts);
  assert.ok(facesInterior(x,z,yaw),'respawn should not face an empty outside wall');
  assert.ok(Number.isFinite(yaw));
 }
});
test('remote tank respawn never hijacks local camera direction',()=>{
 assert.equal(yawAfterPlayerRespawn({type:'respawn',id:'bot0',x:7,z:8},1.2,opts),1.2);
 assert.equal(yawAfterPlayerRespawn({type:'death',id:'player',x:7,z:8},1.2,opts),1.2);
});
test('spectating and non-FPS perspectives retain their chosen camera view',()=>{
 const ev={type:'respawn',id:'player',x:77,z:8};
 assert.equal(yawAfterPlayerRespawn(ev,1.2,{...opts,spectating:true}),1.2);
 assert.equal(yawAfterPlayerRespawn(ev,1.2,{...opts,cameraMode:0}),1.2);
});


test('classic chase view also reorients local respawns toward battle',()=>{
 const yaw=yawAfterPlayerRespawn({type:'respawn',id:'player',x:7,z:8},2.8,{...opts,cameraMode:3});
 assert.ok(facesInterior(7,8,yaw));
});
