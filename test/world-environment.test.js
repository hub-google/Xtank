import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArenaBackdrop} from '../src/world-environment.js';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';
test('all five themes keep every actual scenery instance outside the authoritative battlefield',()=>{
 for(const id of Object.keys(MAPS)){
  const group=createArenaBackdrop(id,WIDTH,DEPTH);
  assert.equal(group.userData.collidable,false);assert.equal(group.userData.theme,id);
  const matrix=new THREE.Matrix4();
  for(const mesh of group.children){
   assert.ok(mesh.isInstancedMesh&&!mesh.castShadow);
   mesh.geometry.computeBoundingBox();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    const bb=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
    assert.ok(bb.max.x<0||bb.min.x>WIDTH||bb.max.z<0||bb.min.z>DEPTH,id+' '+mesh.name+' scenery intrudes into battle');
   }
  }
 }
});
test('invalid arena or theme refuses ambiguous procedural geometry',()=>{
 assert.throws(()=>createArenaBackdrop('unverified',84,56),/INVALID_BACKDROP_MAP/);
 assert.throws(()=>createArenaBackdrop('chess',0,56),/INVALID_BACKDROP_MAP/);
});
