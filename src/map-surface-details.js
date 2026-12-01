import * as THREE from 'three';

// Decorative floor microgeometry with no collision or gameplay effects.
// All details are original procedural art and are not represented as original
// 2002 X-TANK level assets. Fixed seeds keep frames visually reproducible.
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function batch(group,specs,color,{metalness=.25,roughness=.45,emissive=0}={}){
 if(!specs.length)return;
 const material=new THREE.MeshStandardMaterial({
  color,metalness,roughness,
  emissive:emissive||0x000000,emissiveIntensity:emissive?.38:0
 });
 const geometry=new THREE.BoxGeometry(1,1,1);
 const mesh=new THREE.InstancedMesh(geometry,material,specs.length);
 mesh.name='noncolliding-floor-markings';
 mesh.castShadow=false;mesh.receiveShadow=false;
 const transform=new THREE.Object3D();
 specs.forEach(([x,y,z,w,h,d,ry],i)=>{
  transform.position.set(x,y,z);
  transform.scale.set(w,h,d);
  transform.rotation.set(0,ry||0,0);
  transform.updateMatrix();
  mesh.setMatrixAt(i,transform.matrix);
 });
 mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
 mesh.computeBoundingSphere();
 group.add(mesh);
}

export function createMapSurfaceDetails(mapId,width,depth,obstacles=[]){
 if(!['desk','chess','circuit'].includes(mapId)||![width,depth].every(v=>Number.isFinite(v)&&v>0))
  throw Error('INVALID_MAP_SURFACE');
 const root=new THREE.Group();
 root.name='map-surface-'+mapId;
 root.userData.collidable=false;
 const random=rng(mapId==='desk'?11317:mapId==='chess'?67321:92671);
 const safe=(x,z,padding=1)=>{
  if(x<padding||z<padding||x>width-padding||z>depth-padding)return false;
  for(const o of obstacles){
   if(o.type==='box'){
    if(x>=o.x1-padding&&x<=o.x2+padding&&z>=o.z1-padding&&z<=o.z2+padding)return false;
   }else if(Math.hypot(x-o.x,z-o.z)<o.r+padding)return false;
  }
  return true;
 };
 if(mapId==='desk'){
  const hairlines=[],heads=[],accents=[];
  for(let i=0;i<850;i++){
   const x=4+random()*(width-8),z=4+random()*(depth-8);
   if(!safe(x,z,.75))continue;
   const length=C(1+random()*9,1,Math.min(width,depth)*.08);
   hairlines.push([x,.012,z,length,.010,.026,(random()-.5)*.12]);
  }
  for(let i=0;i<130;i++){
   const x=3+random()*(width-6),z=3+random()*(depth-6);
   if(!safe(x,z,1))continue;
   const a=(random()-.5)*.9;
   heads.push([x,.014,z,.23,.020,.23,a]);
   // Cross-slotted fastener heads, rather than undifferentiated metal pixels.
   accents.push([x,.028,z,.15,.010,.016,a],[x,.028,z,.15,.010,.016,a+Math.PI/2]);
  }
  batch(root,hairlines,0x835e45,{metalness:.13,roughness:.87});
  batch(root,heads,0x5a646b,{metalness:.75,roughness:.31});
  batch(root,accents,0x152433,{metalness:.19,roughness:.7});
 }else if(mapId==='chess'){
  // Brass rank / file registration marks are inside the existing board tiles.
  const registrations=[],corners=[],ticks=[];
  for(let i=0;i<8;i++){
   const x=(i+.5)*width/8,z=(i+.5)*depth/8;
   registrations.push([x,.067,1.8,width/48,.014,.16,0]);
   registrations.push([x,.067,depth-1.8,width/48,.014,.16,0]);
   registrations.push([1.8,.067,z,.16,.014,depth/48,0]);
   registrations.push([width-1.8,.067,z,.16,.014,depth/48,0]);
  }
  for(const [x,z] of [[3,3],[width-3,3],[3,depth-3],[width-3,depth-3]]){
   corners.push([x,.068,z,1.6,.016,.20,0]);
   corners.push([x,.068,z,.20,.016,1.6,0]);
  }
  for(let i=0;i<360;i++){
   const x=3+random()*(width-6),z=3+random()*(depth-6);
   if(!safe(x,z,1))continue;
   ticks.push([x,.068,z,.16,.008,.028,random()*Math.PI]);
  }
  // Brass corner inlays use existing batches; no additional draw calls.
  for(const [x,z,sx,sz] of [[4,4,1,1],[width-4,4,-1,1],[4,depth-4,1,-1],[width-4,depth-4,-1,-1]]){
   for(let i=0;i<3;i++){
    const offset=1.1+i*.55;
    corners.push([x+sx*offset,.068,z+sz*offset,.36,.016,.36,Math.PI/4]);
   }
  }
  batch(root,registrations,0xd5a854,{metalness:.56,roughness:.34});
  batch(root,corners,0x9e7138,{metalness:.67,roughness:.3});
  batch(root,ticks,0x7f6754,{metalness:.28,roughness:.57});
 }else{
  // Circuit solder vias and micro-routes with a bright copper treatment.
  const traces=[],vias=[],luminous=[],chipPins=[];
  for(let i=0;i<560;i++){
   const x=3+random()*(width-6),z=3+random()*(depth-6);
   if(!safe(x,z,.65))continue;
   const horizontal=random()>.5;
   const len=2+random()*7;
   traces.push([x,.026,z,horizontal?len:.045,.015,horizontal?.045:len,0]);
   if(i%3===0)luminous.push([x,.043,z,horizontal?len*.52:.025,.012,horizontal?.025:len*.52,0]);
  }
  for(let i=0;i<800;i++){
   const x=2+random()*(width-4),z=2+random()*(depth-4);
   if(!safe(x,z,.4))continue;
   vias.push([x,.034,z,.20,.02,.20,0]);
   // Small dark solder aperture layered over the existing metal pad.
   if(i%2===0)traces.push([x,.047,z,.082,.008,.082,0]);
  }
  // Connected PCB routes from pad to pad, with 45-degree corners.
  const route=(x1,z1,x2,z2)=>{
   const len=Math.hypot(x2-x1,z2-z1);if(len<.1)return false;
   for(let k=0;k<=8;k++)if(!safe(x1+(x2-x1)*k/8,z1+(z2-z1)*k/8,.30))return false;
   traces.push([(x1+x2)/2,.036,(z1+z2)/2,len,.015,.16,-Math.atan2(z2-z1,x2-x1)]);return true;
  };
  for(let i=0;i<200;i++){
   const x=4+random()*(width-8),z=4+random()*(depth-8),sx=random()>.5?1:-1,sz=random()>.5?1:-1;
   const a=3+random()*7,d=2+random()*4,c=3+random()*7;
   const x2=x+sx*a,z2=z+sz*d,x3=x2+sx*d,z3=z2+sz*c;
   if(!safe(x,z,.35)||!safe(x3,z3,.35))continue;
   const before=traces.length;
   if(route(x,z,x2,z)&&route(x2,z,x3,z2)&&route(x3,z2,x3,z3))vias.push([x,.043,z,.44,.025,.44,0],[x3,.043,z3,.44,.025,.44,0]);
   else traces.length=before;
  }
  // Pin rows around each real obstacle's chip footprint. These are thin
  // copper pads on the floor, not a new obstacle or invisible hitbox.
  for(const chip of obstacles.filter(o=>o.type==='box'&&o.name?.includes('chip'))){
   const count=Math.max(6,Math.min(40,Math.round((chip.x2-chip.x1)/1.8)));
   for(let n=0;n<count;n++){
    const x=chip.x1+(chip.x2-chip.x1)*(n+.5)/count;
    for(const z of [chip.z1-1.3,chip.z2+1.3])if(safe(x,z,.2)){
     chipPins.push([x,.035,z,.30,.018,1.1,0]);
     traces.push([x,.027,z+(z<chip.z1?-1.2:1.2),.062,.012,1.35,0]);
    }
   }
  }
  batch(root,traces,0x4d9d89,{metalness:.62,roughness:.35});
  batch(root,vias,0xc6a45b,{metalness:.75,roughness:.23});
  batch(root,chipPins,0xd5c69c,{metalness:.78,roughness:.24});
  batch(root,luminous,0x40d9bb,{metalness:.20,roughness:.3,emissive:0x0c735f});
 }
 return root;
}
