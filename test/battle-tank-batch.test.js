import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTankVisual,animateTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';
import {batchBattleTank} from '../src/battle-tank-batch.js';

const triangleCount=root=>{let count=0;root.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3*(o.isInstancedMesh?o.count:1);});return count;};
const countMeshes=root=>{let count=0;root.traverse(o=>{if(o.isMesh)count++;});return count;};
for(const kind of Object.keys(TANK_VISUALS))test(kind+' battle batch preserves geometry and animated parts',()=>{
 const root=createTankVisual(kind);
 try{
  const count=countMeshes(root),triangles=triangleCount(root);
  const before=new THREE.Box3().setFromObject(root,true);
  const {wheels,barrels,radar,fanRotor,engineGlows}=root.userData;
  const animated=[...wheels,...barrels,...barrels.flatMap(b=>b.userData.recoilParts),...engineGlows,radar,fanRotor].filter(Boolean);
  const parents=animated.map(n=>n.parent);
  const stats=batchBattleTank(root),after=new THREE.Box3().setFromObject(root,true);
  assert.ok(stats.before>stats.after,kind+' no useful batches');
  assert.equal(countMeshes(root),count-stats.before+stats.after);
  assert.equal(triangleCount(root),triangles);
  assert.ok(before.min.distanceTo(after.min)<1e-6&&before.max.distanceTo(after.max)<1e-6,kind+' silhouette changed');
  for(let i=0;i<animated.length;i++)assert.equal(animated[i].parent,parents[i]);
  animateTankVisual(root,{kind,vx:4,vz:3,yaw:.2,cooldown:.4,x:2},.05,1);
  for(const b of barrels)assert.ok(Math.abs(b.position.z-b.userData.baseZ-.1)<1e-8);
  for(let i=0;i<animated.length;i++)assert.equal(animated[i].parent,parents[i]);
  assert.deepEqual(batchBattleTank(root),{before:0,after:0},'already batched');
 }finally{disposeTankVisual(root);}
});
