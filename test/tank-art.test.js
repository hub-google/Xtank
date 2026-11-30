import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {TANK_SIZE} from '../src/simulation.js';
import {createTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';

test('all eight tanks create valid production geometry and retain their barrels',()=>{
 const names=['X','A','H','M','D','O','R','S'];
 assert.deepEqual(Object.keys(TANK_VISUALS).sort(),[...names].sort());
 for(const kind of names){
  const model=createTankVisual(kind);
  try{
   let parts=0;
   model.traverse(node=>{
    if(!node.isMesh)return;
    parts++;
    assert.ok(node.material.isMeshPhysicalMaterial,`${kind}: unlit block material`);
    assert.ok(node.geometry.getAttribute('position').count>0,`${kind}: empty geometry`);
    const position=node.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++)for(let axis=0;axis<3;axis++)
     assert.ok(Number.isFinite(position.array[i*3+axis]),`${kind}: invalid vertex`);
   });
   assert.ok(parts>=12,`${kind}: missing visible detail`);
   assert.equal(model.userData.barrels.length,kind==='S'?2:1,`${kind}: wrong gun count`);
   const bounds=new THREE.Box3().setFromObject(model);
   const size=bounds.getSize(new THREE.Vector3());
   assert.ok(size.x>0&&size.y>0&&size.z>0,`${kind}: missing 3D volume`);
   assert.ok(Math.max(size.x,size.z)<=TANK_SIZE+.02,`${kind}: oversized silhouette`);
  }finally{disposeTankVisual(model);}
 }
});
