import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchStaticBoxes} from '../src/static-box-batch.js';
test('static decorative instancing retains geometry transforms and shadow eligibility',()=>{
 const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial();
 const originals=[];
 for(let i=0;i<9;i++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(.2+i*.1,.3,1.4),mat);
  m.position.set(i*2,1,3);m.rotation.y=i*.2;m.scale.set(1,2,1);
  m.castShadow=false;m.receiveShadow=true;group.add(m);originals.push(new THREE.Box3().setFromObject(m));
 }
 const obstacle=new THREE.Mesh(new THREE.BoxGeometry(2,3,4),mat);obstacle.castShadow=true;group.add(obstacle);
 assert.deepEqual(batchStaticBoxes(group),{before:9,after:1});
 assert.equal(group.children.length,2);assert.ok(group.children.includes(obstacle));
 const batch=group.children.find(m=>m.isInstancedMesh);assert.equal(batch.count,9);assert.equal(batch.material,mat);
 const matrix=new THREE.Matrix4();
 for(let i=0;i<9;i++){
  batch.getMatrixAt(i,matrix);
  const bounds=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5)).applyMatrix4(matrix);
  assert.ok(bounds.min.distanceTo(originals[i].min)<1e-5);
  assert.ok(bounds.max.distanceTo(originals[i].max)<1e-5);
 }
});

test('rotated marble UVs survive instancing without adding one draw per tile',()=>{
 const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial(),expected=new Map();
 for(let i=0;i<8;i++){
  const geo=new THREE.BoxGeometry(8,.08,8),uv=geo.getAttribute('uv'),turn=i%2;
  if(turn)for(let j=0;j<uv.count;j++){const u=uv.getX(j),v=uv.getY(j);uv.setXY(j,v,1-u);}
  const mesh=new THREE.Mesh(geo,mat);mesh.position.x=i*8;mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
  expected.set(Array.from(uv.array).join(','),4);
 }
 assert.deepEqual(batchStaticBoxes(group),{before:8,after:2});
 for(const mesh of group.children){assert.ok(mesh.isInstancedMesh);const key=Array.from(mesh.geometry.getAttribute('uv').array).join(',');assert.equal(mesh.count,expected.get(key));expected.delete(key);}
 assert.equal(expected.size,0);
});
