import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';
import {TANK_SIZE} from '../src/simulation.js';
import {createArenaBackdrop} from '../src/world-environment.js';
test('every production tank has geometry-aligned armor seams and original silhouette bound',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const root=createTankVisual(kind);let seams=0;
  try{
   root.traverse(node=>{
    if(node.name!=='armor-panel-seams')return;
    seams++;assert.ok(node.parent.isMesh);assert.equal(node.castShadow,false);
    const p=node.geometry.attributes.position,c=node.geometry.attributes.color;
    assert.ok(p.count>=24);assert.equal(c.count,p.count);
    node.parent.geometry.computeBoundingBox();
    const bounds=node.parent.geometry.boundingBox.clone().expandByScalar(.004);
    for(let i=0;i<p.count;i++)assert.ok(bounds.containsPoint(new THREE.Vector3().fromBufferAttribute(p,i)),kind+' seam outside armor');
   });
   assert.ok(seams>=1,kind+' missing armor seams');
   const size=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
   assert.ok(Math.max(size.x,size.z)<=TANK_SIZE+.02);
  }finally{disposeTankVisual(root);}
 }
});
// Exercise the actual production backdrop selection: the reference desk
// and chess maps intentionally use black negative space, not room walls.
import {createReferenceBackdrop} from '../src/reference-arena-art.js';
test('reference desk and chess keep the original dark exterior',()=>{
 for(const id of ['desk','chess']){
  const group=createReferenceBackdrop(id,300,300);
  assert.equal(group.userData.collidable,false);
  assert.equal(group.children.length,0);
 }
});
test('circuit exterior has themed batched geometry in four directions',()=>{
 const group=createArenaBackdrop('circuit',300,300),counts=[0,0,0,0],matrix=new THREE.Matrix4();
 try{
  assert.equal(group.userData.collidable,false);
  assert.ok(group.children.length>=4&&group.children.length<=30);
  for(const mesh of group.children){
   assert.ok(mesh.isInstancedMesh);assert.equal(mesh.castShadow,false);
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14];
    assert.ok(x<0||x>300||z<0||z>300,'exterior instance must be outside arena');
    if(y<40||y>53)continue;
    if(x<0)counts[0]++;else if(x>300)counts[1]++;else if(z<0)counts[2]++;else if(z>300)counts[3]++;
   }
  }
  assert.ok(counts.every(n=>n>=1),'missing exterior mid-height detail '+counts);
 }finally{for(const mesh of group.children){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}}
});
