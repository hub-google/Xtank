import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WEAPONS,WIDTH,DEPTH} from '../src/simulation.js';
import {chessBoardTiles} from '../src/map-geometry.js';
import {createChessBoardVisual} from '../src/chess-board-visual.js';
import {createProjectileVisual,createProjectileAssetCache} from '../src/projectile-visuals.js';
const count=root=>{let meshes=0,triangles=0;root.traverse(m=>{if(m.isMesh){meshes++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;}});return {meshes,triangles};};
function dispose(root){const gs=new Set(),ms=new Set();root.traverse(m=>{if(m.geometry)gs.add(m.geometry);if(m.material)ms.add(m.material);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
test('all 64 chess squares retain original dimensions, UV turns and positions in four batches',()=>{
 const mats=[new THREE.MeshStandardMaterial(),new THREE.MeshStandardMaterial()],root=createChessBoardVisual(WIDTH,DEPTH,mats);
 const expected=chessBoardTiles(WIDTH,DEPTH),seen=new Set(),matrix=new THREE.Matrix4(),p=new THREE.Vector3();
 try{
  assert.equal(root.children.length,4);
  for(const mesh of root.children){
   assert.equal(mesh.count,16);assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,true);
   const [,color,turn]=mesh.name.match(/(\d+)-(\d+)$/).map(Number);
   assert.equal(mesh.material,mats[color]);
   const source=new THREE.BoxGeometry(expected[0].size-.04,.08,expected[0].size-.04);
   const actual=mesh.geometry.attributes.uv,uv=source.attributes.uv;
   for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);for(let k=0;k<turn;k++)[u,v]=[v,1-u];assert.equal(actual.getX(i),u);assert.equal(actual.getY(i),v);}
   source.dispose();
   for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);const cell=expected.find(c=>Math.abs(c.x-p.x)<1e-4&&Math.abs(c.z-p.z)<1e-4);assert.ok(cell);assert.ok(Math.abs(p.y-.01)<1e-6);assert.equal((cell.col+cell.row)%2,color);assert.equal((cell.col*3+cell.row*5)%4,turn);seen.add(cell.col+':'+cell.row);}
  }
  assert.equal(seen.size,64);
 }finally{dispose(root);}
});
test('all projectile batches preserve triangle count and world bounds, and reduce mesh count',()=>{
 let saved=0;
 for(const [id,weapon] of Object.entries(WEAPONS)){
  const original=createProjectileVisual(id,weapon,{batch:false}),batched=createProjectileVisual(id,weapon);
  try{
   const a=count(original),b=count(batched);assert.equal(a.triangles,b.triangles,id);
   assert.equal(a.meshes-b.meshes,batched.userData.batchDrawCallsSaved,id);
   const aa=new THREE.Box3().setFromObject(original,true),bb=new THREE.Box3().setFromObject(batched,true);
   assert.ok(aa.min.distanceTo(bb.min)<1e-5&&aa.max.distanceTo(bb.max)<1e-5,id+' geometry bounds changed');
   saved+=a.meshes-b.meshes;
  }finally{dispose(original);dispose(batched);}
 }
 assert.ok(saved>=25,'measurable asset draw-call reduction: '+saved);console.log('projectile asset draw calls saved across roster:',saved);
});
test('cached shots share immutable GPU assets but retain independent transforms; cleanup releases once',()=>{
 const cache=createProjectileAssetCache(),a=cache.create('hurricane',WEAPONS.hurricane),b=cache.create('hurricane',WEAPONS.hurricane);
 assert.equal(cache.size,1);assert.notEqual(a.userData.spinCore,b.userData.spinCore);
 a.userData.spinCore.rotation.y=1;a.position.x=4;
 assert.equal(b.userData.spinCore.rotation.y,0);assert.equal(b.position.x,0);
 const m=a.userData.spinCore.children[0],n=b.userData.spinCore.children[0];
 assert.equal(m.geometry,n.geometry);assert.equal(m.material,n.material);
 let geometryDisposals=0,materialDisposals=0;
 m.geometry.addEventListener('dispose',()=>geometryDisposals++);m.material.addEventListener('dispose',()=>materialDisposals++);
 cache.clear();cache.clear();assert.equal(cache.size,0);assert.equal(geometryDisposals,1);assert.equal(materialDisposals,1);
 const c=cache.create('hurricane',WEAPONS.hurricane);assert.notEqual(c.userData.spinCore.children[0].geometry,m.geometry);cache.clear();
});
