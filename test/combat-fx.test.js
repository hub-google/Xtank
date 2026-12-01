import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMuzzleFlash,visibleCombatEffect} from '../src/combat-fx.js';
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
