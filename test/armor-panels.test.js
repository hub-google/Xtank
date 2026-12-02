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
test('all map wall middle bands have themed geometry outside arena',()=>{
 for(const id of ['desk','chess','circuit']){
  const group=createArenaBackdrop(id,300,300),counts=[0,0,0,0],matrix=new THREE.Matrix4();
  try{
   for(const mesh of group.children)for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14];
    if(y<40||y>53)continue;
    if(x<0)counts[0]++;else if(x>300)counts[1]++;else if(z<0)counts[2]++;else if(z>300)counts[3]++;
   }
   assert.equal(group.children.length,4);
   assert.ok(counts.every(n=>n>=5),id+' empty middle band '+counts);
  }finally{for(const mesh of group.children){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}}
 }
});
