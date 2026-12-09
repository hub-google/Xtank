import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {createDeskLamp,createPencilVisual,createChipVisual,createCapacitorVisual} from '../src/arena-props.js';
import {createTankVisual,animateTankVisual,disposeTankVisual} from '../src/tank-visuals.js';
test('new desk and circuit models remain within actual obstacle envelopes',()=>{
 for(const [map,constructors] of [['desk',{lamp:createDeskLamp,pencil:createPencilVisual}],['circuit',{chip:createChipVisual,capacitor:createCapacitorVisual}]]){
  for(const o of MAPS[map].obstacles){
   const factory=Object.entries(constructors).find(([key])=>o.name.includes(key))?.[1];if(!factory)continue;
   const g=factory(o),bb=new THREE.Box3().setFromObject(g),circle=o.type==='circle';
   const x=circle?o.x:(o.x1+o.x2)/2,z=circle?o.z:(o.z1+o.z2)/2,rx=circle?o.r:(o.x2-o.x1)/2,rz=circle?o.r:(o.z2-o.z1)/2;
   assert.ok(bb.min.x>=x-rx-.025&&bb.max.x<=x+rx+.025,o.name+' x');
   assert.ok(bb.min.z>=z-rz-.025&&bb.max.z<=z+rz+.025,o.name+' z');
   assert.ok(bb.min.y>=-.025&&bb.max.y<=o.height+.025,o.name+' height');
   assert.ok(bb.max.y>=o.height*.95);
   if(o.name.includes('chip')){
    const batches=g.children.filter(m=>m.isInstancedMesh);
    assert.equal(batches.length,1);assert.equal(batches[0].count,60);
    const matrix=new THREE.Matrix4(),p=new THREE.Vector3(),normal=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3();
    let i=0;const w=o.x2-o.x1,d=o.z2-o.z1,foot=Math.max(1.55,o.height*.32);
    for(const axis of ['x','z'])for(const side of [-1,1]){
     const span=axis==='x'?d:w,out=axis==='x'?w:d,count=axis==='x'?16:14;
     for(let n=0;n<count;n++){
      batches[0].getMatrixAt(i++,matrix);matrix.decompose(p,q,scale);
      const u=span*(-.43+.86*n/(count-1));
      const expected=new THREE.Vector3(axis==='x'?side*(out/2+.002):u,foot*.48,axis==='z'?side*(out/2+.002):u);
      assert.ok(p.distanceTo(expected)<1e-5);assert.ok(Math.abs(scale.x-span*.025)<1e-5&&Math.abs(scale.y-foot*.72)<1e-5);
      normal.set(0,0,1).applyQuaternion(q);assert.ok(normal.distanceTo(new THREE.Vector3(axis==='x'?side:0,0,axis==='z'?side:0))<1e-5);
     }
    }
   }
   const geo=new Set(),mat=new Set();g.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry)geo.add(m.geometry);if(m.material)mat.add(m.material);});geo.forEach(x=>x.dispose());mat.forEach(x=>x.dispose());
  }
 }
});
test('D track shoes circulate over both faces and return on reverse travel',()=>{
 const tank=createTankVisual('D'),links=tank.userData.treads;
 try{
  assert.equal(links.length,48);
  const batches=new Set(links.map(l=>l.userData.batch));assert.equal(batches.size,2);
  assert.ok([...batches].every(b=>b.isInstancedMesh&&b.count===24));
  assert.ok(links.some(l=>l.position.y<.12)&&links.some(l=>l.position.y>.34));
  const before=links.map(l=>l.position.clone());
  animateTankVisual(tank,{vx:0,vz:-10,yaw:0},.1,1);
  assert.ok(links.some((l,i)=>l.position.distanceTo(before[i])>.05));
  const matrix=new THREE.Matrix4();for(const link of links){link.userData.batch.getMatrixAt(link.userData.instanceIndex,matrix);assert.ok(new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(link.position)<1e-6);}
  animateTankVisual(tank,{vx:0,vz:10,yaw:0},.1,1.1);
  assert.ok(links.every((l,i)=>l.position.distanceTo(before[i])<1e-7));
 }finally{disposeTankVisual(tank);}
});
