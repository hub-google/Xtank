import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Vector3} from 'three';
import {createMapSurfaceDetails} from '../../src/map-surface-details.js';
import {MAPS,WIDTH,DEPTH} from '../../src/simulation.js';

test('desk has two legible layered work groups without creating raised cover or a draw batch',()=>{
 const root=createMapSurfaceDetails('desk',WIDTH,DEPTH,MAPS.desk.obstacles);
 const unit=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)),matrix=new Matrix4();
 const boxes=[];
 try{
  assert.equal(root.userData.collidable,false);
  assert.equal(root.children.length,6);
  const sheets=root.getObjectByName('desk-notebook-sheets');
  for(let i=0;i<sheets.count;i++){
   sheets.getMatrixAt(i,matrix);
   const box=unit.clone().applyMatrix4(matrix);
   if(box.getSize(new Vector3()).x>20)boxes.push(box);
  }
  assert.equal(boxes.length,4,'two broad overlapping sheets on each approach');
  for(const x of [WIDTH*.17,WIDTH*.83])assert.equal(boxes.filter(b=>b.min.x<x&&b.max.x>x).length,2);
  for(const mesh of root.children)for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);const b=unit.clone().applyMatrix4(matrix);
   assert.ok(b.max.y<=.11,'procedural detail should remain at desktop height');
  }
  for(const b of boxes){
   assert.ok(b.min.x>=0&&b.max.x<=WIDTH&&b.min.z>=0&&b.max.z<=DEPTH);
   for(const o of MAPS.desk.obstacles){
    const hit=o.type==='box'?
      b.max.x>o.x1&&b.min.x<o.x2&&b.max.z>o.z1&&b.min.z<o.z2:
      Math.hypot(o.x-Math.min(b.max.x,Math.max(b.min.x,o.x)),o.z-Math.min(b.max.z,Math.max(b.min.z,o.z)))<o.r;
    assert.equal(hit,false,'sheet must not intersect '+o.name);
   }
  }
 }finally{root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
});
