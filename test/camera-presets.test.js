import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_VIEWS,cameraPose,normalizeAimYaw,headingToward} from '../src/camera-presets.js';
test('classic chase, near and overhead pilot cameras follow aim',()=>{
 const player={x:24,z:16,yaw:0,aimYaw:0};
 assert.equal(Object.keys(CAMERA_VIEWS).length,3);
 const chase=cameraPose(player,3);assert.equal(chase.position.z,23);assert.equal(chase.position.y,3.7);assert.ok(chase.target.z<player.z);
 const near=cameraPose(player,4),top=cameraPose(player,2);
 assert.equal(near.position.z,15.7);
 assert.equal(top.position.y,10);assert.ok(top.target.z<16);
 assert.throws(()=>cameraPose(player,0),/INVALID_CAMERA_MODE/);
 const turned=cameraPose({...player,aimYaw:-Math.PI/2},2);
 assert.ok(turned.target.x>24);assert.ok(turned.position.x<24);
});
test('first-person aim remains legal after multiple full rotations',()=>{
 let heading=0;
 for(let i=0;i<2000;i++){
  heading=normalizeAimYaw(heading-.26);
  assert.ok(heading>=-Math.PI&&heading<=Math.PI,'invalid heading '+heading);
 }
 assert.ok(Math.abs(normalizeAimYaw(11*Math.PI)-Math.PI)<1e-10);
 assert.equal(normalizeAimYaw(Infinity),0);
});
test('first-person camera stays inside the tank collision envelope',()=>{
 const p=cameraPose({x:20,z:20,yaw:0,aimYaw:Math.PI*.5},4);
 assert.ok(Math.hypot(p.position.x-20,p.position.z-20)<.65);
 assert.ok(p.target.x<20,'camera faces its aim forward');
});

test('all four team-side spawns initially face the populated interior',()=>{
 const center={x:42,z:28};
 for(const [x,z] of [[7,22.75],[7,10.5],[77,22.75],[77,45.5]]){
  const yaw=headingToward(x,z,center.x,center.z);
  const towardX=-Math.sin(yaw),towardZ=-Math.cos(yaw);
  assert.ok(towardX*(center.x-x)+towardZ*(center.z-z)>0,'should not face perimeter');
  assert.ok(yaw>=-Math.PI&&yaw<=Math.PI);
 }
});
test('heading calculation refuses non-finite positions and avoids NaN at center',()=>{
 assert.equal(headingToward(42,28,42,28),0);
 assert.throws(()=>headingToward(NaN,28,42,28),/INVALID_HEADING_TARGET/);
});


test('chase camera stays before a wall and retains the aim target',()=>{
 const player={x:20,z:20,aimYaw:0};const full=cameraPose(player,3);
 const near=cameraPose(player,3,{width:300,depth:300,obstacles:[{type:'box',x1:15,x2:25,z1:23,z2:31,height:9}]});
 assert.ok(near.position.z<23);assert.deepEqual(near.target,full.target);
});

test('third-person zoom changes distance and height, remains bounded; cockpit unchanged',()=>{const p={x:24,z:16,aimYaw:0};for(const mode of [2,3]){const close=cameraPose(p,mode,null,.6),far=cameraPose(p,mode,null,1.8);assert.ok(far.position.z>close.position.z);assert.ok(far.position.y>close.position.y);assert.deepEqual(cameraPose(p,mode,null,999),cameraPose(p,mode,null,2));}assert.deepEqual(cameraPose(p,4,null,2),cameraPose(p,4,null,.55));});
