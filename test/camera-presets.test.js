import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_VIEWS,cameraPose,normalizeAimYaw,headingToward} from '../src/camera-presets.js';
test('five distinct camera positions, including a first-person forward view',()=>{
 const player={x:24,z:16,yaw:0,aimYaw:0};
 assert.equal(CAMERA_VIEWS.length,5);
 const poses=CAMERA_VIEWS.map((_,i)=>cameraPose(player,i));
 assert.equal(new Set(poses.map(p=>JSON.stringify(p.position))).size,5);
 assert.equal(poses[0].position.z,21);
 assert.equal(poses[4].position.z,15.7);
 assert(poses[4].target.z<poses[4].position.z);
});
test('camera orbit follows tank facing and first-person aim orientation',()=>{
 const p=cameraPose({x:10,z:12,yaw:Math.PI/2,aimYaw:-Math.PI/2},0);
 assert(Math.abs(p.position.x-15)<1e-10);
 const inside=cameraPose({x:10,z:12,yaw:0,aimYaw:-Math.PI/2},4);
 assert(inside.target.x>10);
 assert.throws(()=>cameraPose({x:0,z:0},5),/INVALID_CAMERA_MODE/);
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
