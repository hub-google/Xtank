import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {createChessPieceVisual} from '../src/chess-piece-visuals.js';
import {createDeskLamp,createCapacitorVisual} from '../src/arena-props.js';
import {setArenaProfileDetail,arenaProfileGeometries} from '../src/arena-profile-detail.js';

for(const [id,select,make] of [
 ['chess',o=>o.type==='circle',createChessPieceVisual],
 ['desk',o=>o.name==='lamp',createDeskLamp],
 ['circuit',o=>o.name.startsWith('capacitor-'),createCapacitorVisual]
])test(id+' software radial detail reduces triangles, preserves bounds and restores original',()=>{
 const root=new THREE.Group();for(const o of MAPS[id].obstacles.filter(select))root.add(make(o));
 const meshes=[];root.traverse(m=>{if(m.isMesh&&m.geometry.type==='LatheGeometry')meshes.push(m)});
 assert.ok(meshes.length>0);
 const before=meshes.map(m=>({geometry:m.geometry,triangles:m.geometry.index.count/3,bounds:new THREE.Box3().setFromObject(m),part:m.userData.solidPart,material:m.material}));
 try{
  assert.equal(setArenaProfileDetail(root,true),meshes.length);
  for(let i=0;i<meshes.length;i++){
   const m=meshes[i],b=before[i],box=new THREE.Box3().setFromObject(m);
   assert.equal(m.geometry.parameters.segments,48);
   assert.equal(m.geometry.index.count/3,b.triangles*48/128);
   assert.ok(box.min.distanceTo(b.bounds.min)<1e-5&&box.max.distanceTo(b.bounds.max)<1e-5);
   assert.equal(m.userData.solidPart,b.part);assert.equal(m.material,b.material);
   assert.equal(arenaProfileGeometries(m)[0],b.geometry);
  }
  assert.equal(setArenaProfileDetail(root,true),0);
  assert.equal(setArenaProfileDetail(root,false),meshes.length);
  for(let i=0;i<meshes.length;i++)assert.equal(meshes[i].geometry,before[i].geometry);
 }finally{
  const geos=new Set(),materials=new Set();root.traverse(m=>{if(!m.isMesh)return;geos.add(m.geometry);for(const g of arenaProfileGeometries(m))geos.add(g);materials.add(m.material)});
  for(const g of geos)g.dispose();for(const m of materials)m.dispose();
 }
});
