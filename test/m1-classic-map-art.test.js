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

test('railway sleepers and rails have distinct physical surface layers',()=>{
 const root=createClassicFloor('railway',WIDTH,DEPTH),matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();
 const layers=new Map();
 for(const mesh of root.children)for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);
  if(Math.abs(p.x-90)<.001&&scale.x>14&&scale.z<1)layers.set('sleeper',p.y);
  if(Math.abs(p.x-84)<.001&&scale.z>DEPTH-3)layers.set('rail',p.y);
  if(Math.abs(p.x-90)<.001&&scale.z>DEPTH-3)layers.set('bed',p.y);
 }
 assert.equal(layers.size,3);assert.ok(layers.get('rail')>layers.get('sleeper')&&layers.get('sleeper')>layers.get('bed'));
});
test('classic facade inlays have separated depth bands and stay on collision surfaces',()=>{
 for(const id of ['seoul','railway'])for(const o of MAPS[id].obstacles){
  const model=createClassicObstacle(id,o),matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),normal=new THREE.Vector3();
  const layers=new Set();
  for(const mesh of model.children.filter(m=>m.isInstancedMesh))for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);normal.set(0,0,1).applyQuaternion(q);
   const gap=Math.abs(normal.y)>.9?p.y-o.height:Math.abs(normal.x)>.9?Math.abs(p.x)-(o.x2-o.x1)/2:Math.abs(p.z)-(o.z2-o.z1)/2;
   assert.ok(gap>.0005&&gap<.009,'surface inlay outside valid layer '+o.name+' '+gap);
   layers.add(Math.round(gap*10000));
  }
  assert.ok(layers.size>=2,'layered artwork '+o.name);
 }
});

test('exterior skyline uses genuine pitched roof geometry, still outside the arena',()=>{
 for(const id of ['seoul','railway']){
  const back=createClassicBackdrop(id,WIDTH,DEPTH);
  const roof=back.children.find(m=>m.geometry.type==='BufferGeometry');
  assert.ok(roof&&roof.count===48);
  const pos=roof.geometry.getAttribute('position'),ridge=new Set();
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>.49)ridge.add(pos.getZ(i));
  assert.equal(ridge.size,1,'roof has a narrow ridge rather than a flat slab');
 }
});
