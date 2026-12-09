import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArenaBackdrop} from '../src/world-environment.js';
function signature(root){
 const rows=[],m=new THREE.Matrix4(),c=new THREE.Color();
 for(const mesh of root.children){
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);
   rows.push([mesh.name.replace(/-side-\d+$/,''),mesh.geometry.type,mesh.geometry.index?.count||mesh.geometry.attributes.position.count,...m.elements,c.r,c.g,c.b].join(','));
  }
 }
 return rows.sort();
}
function visible(root,camera){
 camera.updateMatrixWorld(true);root.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 let triangles=0,calls=0;
 for(const m of root.children)if(frustum.intersectsObject(m)){calls++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*m.count;}
 return {triangles,calls};
}
for(const map of ['circuit','seoul'])test(map+' exact static scenery preserved with lower submitted triangles across battle viewpoints',()=>{
 const original=createArenaBackdrop(map,300,300,{partition:false}),optimized=createArenaBackdrop(map,300,300);
 try{
  assert.deepEqual(signature(optimized),signature(original),'every original matrix, tint and shape retained');
  const camera=new THREE.PerspectiveCamera(60,16/9,.1,570);
  let before=0,after=0;
  for(const [x,z] of [[20,20],[280,20],[20,280],[280,280],[150,150]]){
   for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
    camera.position.set(x,3.7,z);camera.lookAt(x+dx*30,4,z+dz*30);
    const a=visible(original,camera),b=visible(optimized,camera);
    assert.ok(b.triangles<=a.triangles,map+' submitted extra triangles');
    before+=a.triangles;after+=b.triangles;
   }
  }
  assert.ok(after<before*.75,map+' expected actual frustum triangle savings');
  console.log(map+' frustum triangle submissions across 20 views: '+before+' -> '+after);
 }finally{
  const geometries=new Set(),materials=new Set();for(const root of [original,optimized])root.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry)geometries.add(m.geometry);if(m.material)materials.add(m.material);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.bumpMap?.dispose();m.dispose();});
 }
});
