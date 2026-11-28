import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArenaBackdrop} from '../src/world-environment.js';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';
test('all three themes have detailed world scenery strictly outside collision arena',()=>{
 for(const id of Object.keys(MAPS)){
  const backdrop=createArenaBackdrop(id,WIDTH,DEPTH);
  const meshes=backdrop.children.filter(v=>v.isInstancedMesh);
  assert.equal(meshes.length,4,id+' should be batched by material');
  assert.ok(meshes.reduce((total,mesh)=>total+mesh.count,0)>=70,id+' needs substantial backdrop detail');
  const matrix=new THREE.Matrix4(),unit=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
  for(const mesh of meshes){
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    const bb=unit.clone().applyMatrix4(matrix);
    assert.ok(bb.max.x<0||bb.min.x>WIDTH||bb.max.z<0||bb.min.z>DEPTH,id+' scenery intrudes into battle');
   }
   mesh.geometry.dispose();mesh.material.dispose();
  }
 }
});
test('invalid arena or theme refuses ambiguous procedural geometry',()=>{
 assert.throws(()=>createArenaBackdrop('unverified',84,56),/INVALID_BACKDROP_MAP/);
 assert.throws(()=>createArenaBackdrop('chess',0,56),/INVALID_BACKDROP_MAP/);
});
