import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {createArenaContactShadows} from '../src/arena-contact-shadows.js';
import {hasContinuousRoof,continuousRoofRings,intersectsClassicRoof} from '../src/classic-map-volumes.js';
for(const id of ['railway','chess','desk','circuit','seoul'])test(id+' baked ground contact shade uses at most two flat non-colliding batches',()=>{
 const obstacles=MAPS[id].obstacles,root=createArenaContactShadows(id,obstacles);
 try{
  assert.equal(root.userData.collidable,false);
  assert.ok(root.children.length>=1&&root.children.length<=2);
  assert.equal(root.children.reduce((n,m)=>n+m.count,0),obstacles.length);
  const m=new THREE.Matrix4(),p=new THREE.Vector3();
  for(const mesh of root.children){
   assert.ok(mesh.isInstancedMesh);
   assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,false);
   assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.transparent,true);
   assert.equal(mesh.geometry.index.count,6);
   const matches=obstacles.filter(o=>mesh.name==='arena-contact-'+o.type);
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);const o=matches[i];
    assert.ok(Math.abs(p.x-(o.type==='circle'?o.x:(o.x1+o.x2)/2))<1e-4);
    assert.ok(Math.abs(p.z-(o.type==='circle'?o.z:(o.z1+o.z2)/2))<1e-4);
    assert.ok(p.y>=0&&p.y<.06);
   }
  }
 }finally{root.traverse(m=>{if(m.isMesh){m.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose();}});}
});
test('continuous Seoul ridge is narrow and no longer blocks air above old plateau',()=>{
 for(const o of MAPS.seoul.obstacles.filter(hasContinuousRoof)){
  const rings=continuousRoofRings(o),first=rings[0],last=rings.at(-1);
  assert.ok(Math.min(last.w,last.d)<=Math.min(first.w,first.d)*.08);
  const cx=(o.x1+o.x2)/2,cz=(o.z1+o.z2)/2,alongX=first.w>=first.d;
  assert.ok(intersectsClassicRoof(o,cx,last.y,cz,.001));
  const delta=Math.min(first.w,first.d)*.14;
  assert.equal(intersectsClassicRoof(o,cx+(alongX?0:delta),last.y,cz+(alongX?delta:0),.001),false);
 }
});
