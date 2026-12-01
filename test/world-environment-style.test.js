import test from 'node:test';
import assert from 'node:assert/strict';
import {createArenaBackdrop} from '../src/world-environment.js';
test('desk, chess and circuit build distinct indoor scenery without extra GPU draw-call kinds',()=>{
 const groups=['desk','chess','circuit'].map(id=>createArenaBackdrop(id,84,56));
 const counts=groups.map((group,i)=>{
  assert.equal(group.userData.theme,['desk','chess','circuit'][i]);
  assert.equal(group.userData.collidable,false);
  assert.equal(group.children.length,4,'four material batches only');
  assert.ok(group.children.every(mesh=>mesh.isInstancedMesh&&!mesh.castShadow),'static instanced decoration');
  const count=group.children.reduce((sum,mesh)=>sum+mesh.count,0);
  assert.ok(count>160,'room should have actual physical backdrop props');
  group.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose();}});
  return count;
 });
 assert.equal(new Set(counts).size,3,'each map must have distinct environmental layout');
});

test('the exterior fills the high skyline with map-specific upper geometry',()=>{
 for(const id of ['desk','chess','circuit']){
  const group=createArenaBackdrop(id,84,56);
  let tall=0;
  const matrix=new (group.matrix.constructor)();
  for(const mesh of group.children){
   for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);if(matrix.elements[13]>30)tall++;}
   mesh.geometry.dispose();mesh.material.dispose();
  }
  assert.ok(tall>=20,id+' high scenery too sparse');
 }
});
