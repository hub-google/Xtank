import * as THREE from 'three';

// Only radial tessellation changes in the software-GPU fallback. Every
// profile point, radius and collision solid stays identical. The high
// mesh is retained so the user can restore the original detail instantly.
const detail=new WeakMap();
export function setArenaProfileDetail(root,reduced){
 let changed=0;
 root.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return;
  let pair=detail.get(mesh);
  if(!pair){
   if(!reduced||mesh.geometry?.type!=='LatheGeometry'||mesh.geometry.parameters.segments<64||mesh.userData.solidPart?.type!=='profile')return;
   const high=mesh.geometry,{points,phiStart,phiLength}=high.parameters;
   const low=new THREE.LatheGeometry(points,48,phiStart,phiLength);
   low.computeBoundingBox();low.computeBoundingSphere();pair={high,low};detail.set(mesh,pair);
  }
  const next=reduced?pair.low:pair.high;
  if(mesh.geometry!==next){mesh.geometry=next;changed++;}
 });
 return changed;
}
export function arenaProfileGeometries(mesh){
 const pair=detail.get(mesh);
 return pair?[pair.high,pair.low]:[];
}
