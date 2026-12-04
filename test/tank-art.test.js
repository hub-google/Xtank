import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {TANK_SIZE} from '../src/simulation.js';
import {createTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';

test('all eight tanks create valid production geometry and retain their barrels',()=>{
 const names=['X','A','H','M','D','O','R','S'];
 assert.deepEqual(Object.keys(TANK_VISUALS).sort(),[...names].sort());
 for(const kind of names){
  const model=createTankVisual(kind);
  try{
   let parts=0;
   model.traverse(node=>{
    if(!node.isMesh)return;
    parts++;
    assert.ok(node.material.isMeshPhysicalMaterial,`${kind}: unlit block material`);
    assert.ok(node.geometry.getAttribute('position').count>0,`${kind}: empty geometry`);
    const position=node.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++)for(let axis=0;axis<3;axis++)
     assert.ok(Number.isFinite(position.array[i*3+axis]),`${kind}: invalid vertex`);
   });
   assert.ok(parts>=12,`${kind}: missing visible detail`);
   assert.equal(model.userData.barrels.length,kind==='S'?2:1,`${kind}: wrong gun count`);
   const bounds=new THREE.Box3().setFromObject(model);
   const size=bounds.getSize(new THREE.Vector3());
   assert.ok(size.x>0&&size.y>0&&size.z>0,`${kind}: missing 3D volume`);
   assert.ok(Math.max(size.x,size.z)<=TANK_SIZE+.02,`${kind}: oversized silhouette`);
  }finally{disposeTankVisual(model);}
 }
});

test('O rear fan detail rings face rear and do not lie flat',()=>{
 const model=createTankVisual('O');
 try{
  for(const name of ['O-fan-outer-ring','O-fan-inner-ring']){
   const ring=model.getObjectByName(name);
   assert.ok(ring?.isMesh,name);
   const bounds=new THREE.Box3().setFromObject(ring);
   const size=bounds.getSize(new THREE.Vector3());
   assert.ok(size.x>size.z*8&&size.y>size.z*8,name+' must lie in XY');
  }
 }finally{disposeTankVisual(model);}
});
test('eight models distinguish polished metal from matte seams',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=createTankVisual(kind);
  try{
   const materials=new Set();
   model.traverse(n=>{if(n.isMesh)materials.add(n.material);});
   assert.ok([...materials].some(m=>m.metalness>=.5&&m.roughness<=.33),kind+' metallic highlights');
   assert.ok([...materials].some(m=>m.roughness>=.59),kind+' matte seams');
  }finally{disposeTankVisual(model);}
 }
});

test('sloped armor has non-collapsed UVs on all faces',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=createTankVisual(kind);
  try{model.traverse(node=>{
   if(!node.geometry?.userData.slopedArmor)return;
   const uv=node.geometry.getAttribute('uv');
   for(let i=0;i<uv.count;i+=3){
    const a=uv.getX(i+1)-uv.getX(i),b=uv.getY(i+1)-uv.getY(i);
    const c=uv.getX(i+2)-uv.getX(i),d=uv.getY(i+2)-uv.getY(i);
    assert.ok(Math.abs(a*d-b*c)>1e-8,kind+' collapsed armor texture coordinates');
   }
  });}finally{disposeTankVisual(model);}
 }
});

test('X supports, H central nose and R rails are full three-dimensional silhouette pieces',()=>{
 for(const [kind,name,expected] of [
  ['X','X-maglev-support',2],['H','H-continuous-forward-shell',1],
  ['H','H-inset-silver-deck',1],['R','R-white-continuous-rail',2]
 ]){
  const model=createTankVisual(kind),pieces=[];
  try{
   model.traverse(object=>{if(object.name===name)pieces.push(object)});
   assert.equal(pieces.length,expected,name);
   for(const part of pieces){
    const size=new THREE.Box3().setFromObject(part).getSize(new THREE.Vector3());
    assert.ok(size.x>.15&&size.y>.07&&size.z>.20,name+' is not a flat overlay');
   }
   assert.equal(model.userData.barrels.length,1);
  }finally{disposeTankVisual(model);}
 }
});
