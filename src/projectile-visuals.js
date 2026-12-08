import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// All projectile detail rotates as a single core. Merge identical opaque
// materials within that core, retaining their exact UVs/normals/positions.
// Transparent halos stay independent so their depth order cannot change.
export function batchProjectileCore(core){
 const buckets=new Map();
 for(const mesh of core.children){
  if(!mesh.isMesh||mesh.material.transparent||Array.isArray(mesh.material)||mesh.children.length)continue;
  const key=mesh.material.uuid;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(mesh);
 }
 let saved=0;
 for(const nodes of buckets.values()){
  if(nodes.length<2)continue;
  const geometries=nodes.map(node=>{
   node.updateMatrix();
   const copy=node.geometry.clone();copy.applyMatrix4(node.matrix);copy.clearGroups();
   if(!copy.index){
    const count=copy.getAttribute('position').count;
    copy.setIndex(new THREE.BufferAttribute(Uint32Array.from({length:count},(_,i)=>i),1));
   }
   return copy;
  });
  const merged=mergeGeometries(geometries,false);
  for(const g of geometries)g.dispose();
  if(!merged)continue;
  merged.computeBoundingBox();merged.computeBoundingSphere();
  const mesh=new THREE.Mesh(merged,nodes[0].material);
  mesh.castShadow=false;mesh.receiveShadow=false;
  for(const node of nodes){core.remove(node);node.geometry.dispose();}
  core.add(mesh);saved+=nodes.length-1;
 }
 return saved;
}

// New procedural projectile assets, not extracted from the historical game.
// Local +Y is the travel axis. Game snapshots rotate it toward the velocity.
// Geometry/material ownership remains with each projectile so it can be disposed.
const DEFAULT_COLORS={
 hurricane:0xffb45b,vulcan:0xe9efff,chemical:0x5de8b6,
 death_knight:0xff5476,plasma:0x82a9ff,ion_missile:0x62fff5,
 mine:0xc3bb4d,flak:0xffb24c,flak_2:0x57bfff,flak_3:0xff6540,
 tomahawk:0xff7357
};
const CAP=(v,a,b)=>Math.max(a,Math.min(b,v));
const mat=(color,metal=.30,rough=.32,glow=0)=>new THREE.MeshStandardMaterial({
 color,metalness:metal,roughness:rough,emissive:glow?color:0x000000,
 emissiveIntensity:glow
});
export function createProjectileVisual(kind,definition,{batch=true}={}){
 if(!definition)throw Error('UNKNOWN_PROJECTILE');
 const root=new THREE.Group();root.name='projectile-'+kind;
 const core=new THREE.Group();core.name='projectile-geometry';root.add(core);
 root.userData.spinCore=core;
 const accent=Number.isInteger(definition.color)?definition.color:(DEFAULT_COLORS[kind]||0xffce75);
 const bright=mat(accent,.21,.26,.22),shell=mat(0x82919a,.65,.32),black=mat(0x172531,.25,.62);
 const pale=mat(0xe1ebec,.65,.22),hot=mat(accent,.1,.24,.83);
 const r=CAP((definition.radius||.2)*1.6,.14,.75);
 function add(g,m,x=0,y=0,z=0){
  const object=new THREE.Mesh(g,m);
  object.position.set(x,y,z);object.castShadow=false;object.receiveShadow=false;
  core.add(object);return object;
 }
 const tube=(r1,r2,len,m,x=0,y=0,z=0)=>add(new THREE.CylinderGeometry(r1,r2,len,16),m,x,y,z);
 const ball=(radius,m,x=0,y=0,z=0)=>add(new THREE.SphereGeometry(radius,12,10),m,x,y,z);
 const band=(radius,thick,y,m)=>{const ring=add(new THREE.TorusGeometry(radius,thick,6,20),m,0,y,0);ring.rotation.x=Math.PI/2;return ring;};
 const fin=(ang,y,len,wid,m)=>{
  const mesh=add(new THREE.BoxGeometry(wid,len,.055),m,Math.cos(ang)*r*.72,y,Math.sin(ang)*r*.72);
  mesh.rotation.y=ang;return mesh;
 };
 const category=definition.mine?'mine':definition.beam?'beam':
  // Nuclear rounds airburst like flak but retain their distinct finned shell.
  kind==='nuke'?'artillery':definition.proximity?'flak':definition.homing?'homing':
  definition.arc?'artillery':'direct';
 if(category==='mine'){
  const hidden=kind==='cloaking_mine';
  tube(r*1.18,r*.97,.18,hidden?bright:black);
  tube(r*.64,r*.64,.04,hidden?hot:shell,0,.12,0);
  band(r*.93,.034,0,hidden?hot:bright);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   ball(.047,hidden?hot:pale,Math.cos(a)*r*.9,.14,Math.sin(a)*r*.9);
  }
  if(hidden){const halo=band(r*1.25,.018,.06,hot);halo.material.transparent=true;halo.material.opacity=.45;}
 }else if(['vulcan','blade'].includes(kind)){
  tube(r*.38,r*.38,kind==='blade'?.72:.55,shell);
  add(new THREE.ConeGeometry(r*.36,.28,12),bright,0,.42,0);
  for(const y of [-.19,.02,.19])band(r*.4,.027,y,black);
  if(kind==='blade'){
   const wheel=add(new THREE.TorusGeometry(r*.65,.08,6,10),hot,0,-.05,0);
   wheel.rotation.x=Math.PI/2;
   for(let i=0;i<8;i++){const a=i*Math.PI/4;fin(a,-.05,.16,r*.27,bright);}
  }
 }else if(['plasma','emp','ion_cannon','fireball'].includes(kind)){
  const isFire=kind==='fireball',isEMP=kind==='emp',isIon=kind==='ion_cannon';
  ball(r*(isFire?1.20:1.05),isFire?hot:bright);
  const halo=band(r*(isEMP?1.24:1.13),isIon?.055:.035,0,hot);
  halo.rotation.z=isEMP?Math.PI/5:Math.PI/2;
  const core=ball(r*.55,isEMP?black:pale,0,0,-r*.23);
  core.material.transparent=true;core.material.opacity=.72;
  if(isFire)for(let i=0;i<3;i++)ball(r*.27,hot,Math.sin(i*2.1)*r*.66,-r*(.7+i*.17),Math.cos(i*2.1)*r*.66);
  if(isEMP){band(r*.93,.04,-r*.34,hot);band(r*.93,.04,r*.34,hot);}
  if(isIon){const ring=band(r*1.37,.025,0,hot);ring.rotation.z=Math.PI/3;}
 }else if(category==='flak'&&kind!=='nuke'){
  add(new THREE.IcosahedronGeometry(r*1.12,1),shell);
  band(r*.84,.058,0,bright);
  const vanes=kind==='flak_3'?8:kind==='flak_2'?6:4;
  for(let i=0;i<vanes;i++){
   const a=i*Math.PI*2/vanes;
   const p=ball(.045,kind==='flak_3'?hot:bright,Math.cos(a)*r*.92,0,Math.sin(a)*r*.92);
   p.scale.set(.8,1.6,.8);
  }
  ball(r*.33,hot,0,r*.88,0);
  if(kind==='flak_3')band(r*.6,.075,-r*.77,black);
 }else if(kind==='roller'){
  const wheel=add(new THREE.TorusGeometry(r*1.1,r*.32,10,20),shell);
  wheel.rotation.x=Math.PI/2;
  tube(r*.37,r*.37,.32,black);
  band(r*.62,.06,.17,bright);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(.05,hot,Math.cos(a)*r*.98,.04,Math.sin(a)*r*.98);}
 }else if(['chemical','napalm','nitromethane'].includes(kind)){
  const length=kind==='napalm'?1.05:kind==='chemical'?.78:.88;
  tube(r*.67,r*.67,length,kind==='chemical'?bright:shell);
  tube(r*.59,r*.48,.18,hot,0,length*.54,0);
  for(const y of [-length*.29,length*.26])band(r*.69,.04,y,kind==='napalm'?hot:black);
  const side=kind==='napalm'?6:4;
  for(let i=0;i<side;i++){
   const a=i*Math.PI*2/side;
   fin(a,-length*.27,.22,r*.22,kind==='nitromethane'?bright:black);
  }
  if(kind==='napalm')ball(r*.42,hot,0,-length*.60,0);
 }else{
  // Every missile has a nose and tail, with uniquely countable fins,
  // contours and colored rings distinguishing the individual payloads.
  const nuclear=kind==='nuke',harpoon=kind==='harpoon_missile';
  const long=kind==='tomahawk'?1.48:kind==='assassin'?1.32:
   nuclear?1.40:harpoon?1.20:kind==='death_knight'?1.18:1.03;
  const nose=nuclear?.32:harpoon?.59:kind==='assassin'?.55:.42;
  tube(r*.60,r*.65,long*.68,nuclear?shell:kind==='death_knight'?black:shell);
  add(new THREE.ConeGeometry(r*(nuclear?.58:harpoon?.80:.62),nose,16),
   harpoon?pale:nuclear?bright:hot,0,long*.34+nose*.48,0);
  tube(r*.38,r*.51,long*.20,black,0,-long*.41,0);
  const fins=nuclear?4:kind==='ion_missile'?6:harpoon?4:kind==='humming_missile'?3:kind==='assassin'?3:4;
  for(let i=0;i<fins;i++){
   const a=i*Math.PI*2/fins;
   fin(a,-long*.35,nuclear?.42:kind==='humming_missile'?.22:.34,
    nuclear?r*.34:r*.24,kind==='death_knight'?bright:shell);
  }
  if(harpoon){
   // Four reverse-pointing barbs, not just a generic cone.
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const barb=add(new THREE.ConeGeometry(r*.18,.39,4),bright,
     Math.cos(a)*r*.7,long*.39,Math.sin(a)*r*.7);
    barb.rotation.z=Math.PI*.73;barb.rotation.y=a;
   }
   tube(r*.18,r*.16,.56,pale,0,long*.68,0);
  }
  if(nuclear){
   band(r*.64,.095,0,mat(0xf7c64b,.15,.31));
   band(r*.65,.055,long*.2,black);
   ball(r*.19,hot,0,-long*.56,0);
  }else if(kind==='tomahawk'){
   band(r*.62,.065,long*.13,bright);band(r*.62,.065,-long*.12,black);
  }else if(kind==='humming_missile'){
   band(r*.73,.035,long*.05,hot);band(r*.73,.035,-long*.15,hot);
  }else if(kind==='assassin'){
   band(r*.60,.03,long*.21,hot);
  }else if(kind==='ion_missile'){
   band(r*.72,.062,long*.18,hot);
  }else if(kind==='death_knight'){
   band(r*.65,.075,long*.13,hot);band(r*.65,.075,-long*.15,hot);
  }else band(r*.65,.045,-long*.1,bright);
 }
 root.userData.batchDrawCallsSaved=batch?batchProjectileCore(core):0;
 root.userData.projectileFamily=category;
 root.userData.weaponKind=kind;
 return root;
}


// One immutable asset per weapon per match. Projectiles get independent
// transforms, while geometry and material GPU buffers are shared. Call clear
// only after removing every live projectile from the scene.
export function createProjectileAssetCache(){
 const assets=new Map();
 return {
  create(kind,definition){
   if(!assets.has(kind))assets.set(kind,createProjectileVisual(kind,definition));
   const template=assets.get(kind),core=template.userData.spinCore.clone(true);
   const root=new THREE.Group();root.name=template.name;root.add(core);
   root.userData={weaponKind:kind,projectileFamily:template.userData.projectileFamily,spinCore:core,batchDrawCallsSaved:template.userData.batchDrawCallsSaved};
   return root;
  },
  get size(){return assets.size;},
  clear(){
   const geometries=new Set(),materials=new Set();
   for(const root of assets.values())root.traverse(mesh=>{if(mesh.geometry)geometries.add(mesh.geometry);if(mesh.material)materials.add(mesh.material);});
   for(const geometry of geometries)geometry.dispose();
   for(const material of materials)material.dispose();
   assets.clear();
  }
 };
}
