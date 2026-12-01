import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {TANKS} from '../src/simulation.js';
import {createTankVisual,animateTankVisual,disposeTankVisual} from '../src/tank-visuals.js';

test('each of the eight kinds has distinct 3D geometry and functional power-unit glow',()=>{
 for(const kind of Object.keys(TANKS)){
  const tank=createTankVisual(kind);
  assert.equal(tank.userData.kind,kind);
  assert.equal(tank.userData.engineGlows.length,kind==='X'||kind==='A'||kind==='O'?3:2);
  let parts=0;tank.traverse(child=>{if(child.isMesh)parts++;});
  assert.ok(parts>15,kind+' should not be a single placeholder primitive');
  const size=new THREE.Box3().setFromObject(tank).getSize(new THREE.Vector3());
  assert.ok(Math.max(size.x,size.z)<=1.501,kind+' must respect 1.5 metre bounds');
  const glow=tank.userData.engineGlows[0];
  animateTankVisual(tank,{kind,vx:0,vz:0,yaw:0,cooldown:0},.05,1);
  const idle=glow.material.opacity;
  animateTankVisual(tank,{kind,vx:0,vz:-12,yaw:0,cooldown:0},.05,1.1);
  assert.ok(glow.material.opacity>idle,kind+' should brighten while moving');
  disposeTankVisual(tank);
 }
});

test('S invisibility dims the propulsion glow while keeping the owned model',()=>{
 const tank=createTankVisual('S');
 const t={kind:'S',vx:0,vz:-9,yaw:0,cooldown:0,abilityTime:0};
 animateTankVisual(tank,t,.1,2);
 const normal=tank.userData.engineGlows[0].material.opacity;
 animateTankVisual(tank,{...t,abilityTime:5},.1,2.1);
 assert.ok(tank.userData.engineGlows[0].material.opacity<normal*.2);
 disposeTankVisual(tank);
});
