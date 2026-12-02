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

test('all four high walls receive substantial thematic structures',()=>{
 for(const id of ['desk','chess','circuit']){
  const width=300,depth=300,group=createArenaBackdrop(id,width,depth),counts=[0,0,0,0];
  const matrix=new (group.matrix.constructor)();
  for(const mesh of group.children){
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14];
    if(y<50)continue;
    if(x<0)counts[0]++;else if(x>width)counts[1]++;
    else if(z<0)counts[2]++;else if(z>depth)counts[3]++;
   }
   mesh.geometry.dispose();mesh.material.dispose();
  }
  assert.ok(counts.every(n=>n>=40),id+' facade sparse: '+counts);
 }
});

test('map facades use authored variation without increasing material batches',()=>{
 for(const id of ['desk','chess','circuit']){
  const group=createArenaBackdrop(id,300,300),colors=new Set();
  for(const mesh of group.children){
   assert.ok(mesh.instanceColor,id+' requires per-instance colors');
   const a=mesh.instanceColor.array;
   for(let i=0;i<a.length;i+=3)colors.add([a[i],a[i+1],a[i+2]].map(x=>x.toFixed(4)).join(','));
   mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  assert.ok(colors.size>=3,id+' exterior is too uniform');
  assert.equal(group.children.length,4);
 }
});
