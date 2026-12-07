import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';
import {createClassicObstacle,createClassicFloor,createClassicBackdrop} from '../src/classic-map-art.js';
for(const id of ['seoul','railway']){
 test(id+' every solid visual fills exact authoritative box',()=>{
  for(const o of MAPS[id].obstacles){
   const model=createClassicObstacle(id,o),bb=new THREE.Box3().setFromObject(model);
   assert.equal(model.userData.collidable,true);assert.equal(model.userData.obstacleName,o.name);
   assert.ok(Math.abs(bb.min.x-o.x1)<.01&&Math.abs(bb.max.x-o.x2)<.01);
   assert.ok(Math.abs(bb.min.z-o.z1)<.01&&Math.abs(bb.max.z-o.z2)<.01);
   assert.ok(Math.abs(bb.min.y)<.01&&Math.abs(bb.max.y-o.height)<.01);
   const solid=model.children.filter(m=>m.geometry.type==='BoxGeometry');
   assert.equal(solid.length,3);
   let height=0;for(const m of solid){assert.equal(m.geometry.parameters.width,o.x2-o.x1);assert.equal(m.geometry.parameters.depth,o.z2-o.z1);height+=m.geometry.parameters.height;}
   assert.ok(Math.abs(height-o.height)<.001);
  }
 });
 test(id+' floor details are flat and background outside arena',()=>{
  const floor=createClassicFloor(id,WIDTH,DEPTH),back=createClassicBackdrop(id,WIDTH,DEPTH);
  for(const root of [floor,back])assert.equal(root.userData.collidable,false);
  assert.ok(floor.children.length>=3);assert.equal(back.children.length,4);
  const m=new THREE.Matrix4(),unit=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5));
  for(const obj of floor.children)for(let i=0;i<obj.count;i++){obj.getMatrixAt(i,m);const bb=unit.clone().applyMatrix4(m);assert.ok(bb.min.y>=0&&bb.max.y<.08);}
  for(const obj of back.children)for(let i=0;i<obj.count;i++){obj.getMatrixAt(i,m);const bb=unit.clone().applyMatrix4(m);assert.ok(bb.max.x<0||bb.min.x>WIDTH||bb.max.z<0||bb.min.z>DEPTH);}
 });
}
