import * as THREE from 'three';
import {legacySolidParts} from './legacy-map-volumes.js';
// Render precisely the same solid parts that the headless engine uses.
export function renderLegacySolid(root,o,palette){
 for(const p of legacySolidParts(o)){
  const geo=p.type==='profile'?new THREE.LatheGeometry(p.points.map(([r,y])=>new THREE.Vector2(r,y)),128):new THREE.BoxGeometry(p.w,p.h,p.d);
  const mesh=new THREE.Mesh(geo,palette[p.role]||palette.body);
  if(p.type==='box')mesh.position.set(p.x,p.y,p.z);
  mesh.name='physical-'+p.role;mesh.userData.solidPart=p;
  mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
 }
 root.userData.collidable=true;root.userData.obstacleName=o.name;
 return root;
}
