import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMuzzleFlash,visibleCombatEffect,effectStep,muzzleLocalPosition,createExplosionLayers,effectScreenRadius,guardedEffectOpacity} from '../src/combat-fx.js';
import {createTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';
test('muzzle flare points along the actual gun heading',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const {mesh,corona}=createMuzzleFlash(0xff7733,yaw,.2);
  const forward=new THREE.Vector3(0,1,0).applyQuaternion(mesh.quaternion);
  assert.ok(forward.distanceTo(new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)))<1e-6);
  assert.equal(mesh.material.depthWrite,false);assert.equal(corona.material.depthWrite,false);
 }
});
test('combat evidence excludes expired, detached and offscreen effect geometry',()=>{
 const camera=new THREE.PerspectiveCamera(60,1,.1,100);camera.updateMatrixWorld();
 const scene=new THREE.Scene(),{mesh}=createMuzzleFlash(0xff7733,0);
 mesh.position.z=-5;scene.add(mesh);
 assert.equal(visibleCombatEffect({mesh,life:1},camera),true);
 assert.equal(visibleCombatEffect({mesh,life:0},camera),false);
 mesh.position.x=100;assert.equal(visibleCombatEffect({mesh,life:1},camera),false);
 mesh.position.x=0;mesh.position.z=5;assert.equal(visibleCombatEffect({mesh,life:1},camera),false);
 scene.remove(mesh);assert.equal(visibleCombatEffect({mesh,life:1},camera),false);
});

test('short visual effects expire independently of render frequency',()=>{
 const fx={bornAt:1000,updatedAt:1000,total:.16,life:.16};
 const a=effectStep(fx,1040);assert.ok(Math.abs(a.life-.12)<1e-9);
 const b=effectStep({...fx,...a},2000);assert.equal(b.life,0);assert.ok(b.dt<=a.life);
});
test('every cannon muzzle flash can be attached beyond its real barrel rim',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=createTankVisual(kind);
  try{for(const barrel of model.userData.barrels){
   const rim=barrel.userData.recoilParts.at(-1),tip=muzzleLocalPosition(barrel,.09);
   assert.ok(tip);assert.equal(tip.x,rim.position.x);assert.equal(tip.y,rim.position.y);assert.ok(Math.abs(tip.z-rim.position.z+.09)<1e-8);
  }}finally{disposeTankVisual(model);}
 }
});
test('a detached or hidden turret effect cannot satisfy visible evidence',()=>{
 const camera=new THREE.PerspectiveCamera(60,1,.1,100),scene=new THREE.Scene(),parent=new THREE.Group(),{mesh}=createMuzzleFlash(0xff7733,0);
 camera.updateMatrixWorld();parent.position.z=-5;parent.add(mesh);scene.add(parent);
 assert.ok(visibleCombatEffect({mesh,life:.1},camera));parent.visible=false;assert.equal(visibleCombatEffect({mesh,life:.1},camera),false);
});

test('explosions have distinct short core, turbulent volume and expanding shockfront',()=>{
 const layers=createExplosionLayers(0xff8844,2);
 assert.equal(layers.length,3);
 assert.ok(layers[0].life<layers[1].life&&layers[1].life<layers[2].life);
 assert.ok(layers[0].opacity>layers[1].opacity&&layers[1].opacity>layers[2].opacity);
 for(const x of layers){assert.equal(x.mesh.material.depthWrite,false);assert.ok(x.expansion>1);x.mesh.geometry.dispose();x.mesh.material.dispose();}
});

test('large near-camera explosions retain a restrained flash without screen washout',()=>{
 const camera=new THREE.PerspectiveCamera(60,1,.1,100);camera.updateMatrixWorld();
 const scene=new THREE.Scene(),{mesh}=createExplosionLayers(0xff8844,2)[0];scene.add(mesh);
 mesh.position.z=-20;assert.equal(guardedEffectOpacity(mesh,camera,.64),.64);
 mesh.position.z=-1;mesh.scale.setScalar(2);
 assert.ok(effectScreenRadius(mesh,camera)>.35);
 assert.ok(guardedEffectOpacity(mesh,camera,.64)<=.18);
 mesh.position.z=0;assert.ok(guardedEffectOpacity(mesh,camera,.64)<=.025);
 assert.equal(guardedEffectOpacity(mesh,camera,0),0);
 mesh.geometry.dispose();mesh.material.dispose();
});
