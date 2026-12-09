import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {renderLegacySolid} from './legacy-map-render.js';
import {applyMapFinish} from './map-materials.js';

// Self-authored recognizable objects, built to the current collision envelope.
// Shape detail does not add obstacles, change height, or change ray rules.
const material=(color,roughness=.54,metalness=.05)=>applyMapFinish(new THREE.MeshStandardMaterial({color,roughness,metalness}),metalness>.35?'steel':'paint',{repeatX:3,repeatY:2,bump:.022});
function rootFor(o,type){
 const group=new THREE.Group();group.name='arena-prop-'+type;group.userData.collidable=false;
 group.position.set(o.type==='box'?(o.x1+o.x2)/2:o.x,0,o.type==='box'?(o.z1+o.z2)/2:o.z);
 return group;
}
function add(group,geometry,mat,x=0,y=0,z=0){
 const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
}
function box(group,mat,w,h,d,x,y,z,bevel=.06){
 return add(group,new RoundedBoxGeometry(w,h,d,2,Math.max(.001,Math.min(bevel,w*.2,h*.2,d*.2))),mat,x,y,z);
}
function lathe(group,mat,profile){
 return add(group,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),48),mat);
}
function ring(group,mat,r,t,y){const m=add(group,new THREE.TorusGeometry(r,t,8,48),mat,0,y,0);m.rotation.x=-Math.PI/2;return m;}
export function createDeskLamp(o){
 const g=rootFor(o,'lamp');
 return renderLegacySolid(g,o,{base:material(0x464b4f,.48,.65),trim:material(0x9b9f9e,.3,.78),shade:material(0x56787d,.38,.28),light:new THREE.MeshStandardMaterial({color:0xffd6a0,emissive:0xffd6a0,emissiveIntensity:.65,roughness:.55})});
}
export function createPencilVisual(o){
 return renderLegacySolid(rootFor(o,'pencil'),o,{body:material(0xe7b348,.39,.12),wood:material(0xc4a27b,.79),metal:material(0xb8bfc3,.29,.76),rubber:material(0xb76c76,.87)});
}
export function createChipVisual(o){
 const g=rootFor(o,'chip'),w=o.x2-o.x1,d=o.z2-o.z1,h=o.height,foot=Math.max(1.55,h*.32);
 const mold=applyMapFinish(new THREE.MeshStandardMaterial({color:0x3e4448,roughness:.81,metalness:.09}),'chip-mold',{bump:.035});
 renderLegacySolid(g,o,{base:material(0x273841,.7),body:material(0x25292c,.72,.09),metal:mold});
 // Electrical contact markings follow the actual solid base faces. They
 // are shallow surface inlays, never freestanding collidable-looking pins.
 const pin=material(0xc0a678,.32,.8),tmp=new THREE.Object3D();
 const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),pin,60);
 let index=0;
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const span=axis==='x'?d:w,out=axis==='x'?w:d,count=axis==='x'?16:14;
  for(let i=0;i<count;i++){
   const u=span*(-.43+.86*i/(count-1));
   tmp.position.set(axis==='x'?side*(out/2+.002):u,foot*.48,axis==='z'?side*(out/2+.002):u);
   tmp.scale.set(span*.025,foot*.72,1);
   tmp.rotation.set(0,axis==='x'?side*Math.PI/2:side>0?0:Math.PI,0);
   tmp.updateMatrix();m.setMatrixAt(index++,tmp.matrix);
  }
 }
 m.name='chip-contact-inlays';m.instanceMatrix.setUsage(THREE.StaticDrawUsage);m.computeBoundingBox();m.computeBoundingSphere();g.add(m);
 return g;
}
export function createCapacitorVisual(o){
 return renderLegacySolid(rootFor(o,'capacitor'),o,{body:material(0x263944,.58,.16),metal:material(0xaab4b9,.34,.76),trim:material(0x30343a,.72)});
}
