import * as THREE from 'three';
import {isClassicMap} from './classic-maps.js';
const mat=(color,roughness=.72,metalness=.04)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function mesh(group,geometry,material,x,y,z,shadow=true){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=shadow;group.add(m);return m;
}
const box=(g,m,w,h,d,x,y,z,shadow=true)=>mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z,shadow);
function batches(group,entries,palette){
 const temp=new THREE.Object3D();
 palette.forEach((material,i)=>{
  const list=entries.filter(e=>e[0]===i);if(!list.length){material.dispose();return;}
  const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,list.length);
  list.forEach(([,x,y,z,w,h,d],j)=>{temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();inst.setMatrixAt(j,temp.matrix);});
  inst.castShadow=false;inst.receiveShadow=false;inst.computeBoundingBox();inst.computeBoundingSphere();group.add(inst);
 });
}
export function createClassicObstacle(mapId,o){
 if(!isClassicMap(mapId)||o.type!=='box')throw Error('INVALID_CLASSIC_OBSTACLE');
 const g=new THREE.Group(),w=o.x2-o.x1,d=o.z2-o.z1,h=o.height;
 g.name=o.name;g.position.set((o.x1+o.x2)/2,0,(o.z1+o.z2)/2);
 g.userData.collidable=true;g.userData.obstacleName=o.name;
 // Three contiguous full-width slabs fill the exact collision envelope.
 // Fine panels are surface markings (planes), never detached solid props.
 const seoul=mapId==='seoul',wall=o.style==='wall',wagon=o.style==='wagon';
 const lower=mat(seoul?0x8d877a:0x333b40),body=mat(seoul?(wall?0xb9b0a0:0xd2b788):wagon?0x466b64:0x9d8f74,.72,seoul?.03:.32);
 const top=mat(seoul?0x37444b:0x4b565e,.52,seoul?.05:.42);
 const trim=mat(seoul?0x883b2a:0xcab585,.64,.16),windowMat=mat(seoul?0x2b5148:0x233948,.45,.15);
 const base=h*.17,roof=h*.14,markings=new Map();
 function mark(material,x,y,z,width,height,rx,ry){
  if(!markings.has(material))markings.set(material,[]);
  markings.get(material).push({x,y,z,width,height,rx,ry});
 }
 box(g,lower,w,base,d,0,base/2,0);
 box(g,body,w,h-base-roof,d,0,(base+h-roof)/2,0);
 box(g,top,w,roof,d,0,h-roof/2,0);
 function face(axis,sign,offset,y,ww,hh,material){
  const isZ=axis==='z';mark(material,isZ?offset:sign*(w/2+.002),y,isZ?sign*(d/2+.002):offset,ww,hh,0,isZ?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2));
 }
 for(const axis of ['x','z'])for(const sign of [-1,1]){
  const span=axis==='z'?w:d;
  face(axis,sign,0,base+.06*h,span*.98,.07*h,trim);
  face(axis,sign,0,h-roof-.055*h,span*.98,.085*h,trim);
  const n=Math.max(2,Math.round(span/(seoul?7:5)));
  for(let j=0;j<n;j++){
   const x=span*((j+.5)/n-.5),panelW=span/n*.55;
   if(wall){face(axis,sign,x,h*.48,panelW,h*.43,lower);}
   else{
    face(axis,sign,x,h*.56,panelW,h*.30,trim);
    face(axis,sign,x,h*.56,panelW*.78,h*.22,windowMat);
    if(seoul)face(axis,sign,x,h*.56,panelW*.035,h*.22,lower);
    if(wagon)face(axis,sign,x,h*.30,panelW,h*.045,lower);
   }
  }
 }
 // Flush, contrasting roof seam/tile courses stay within the physical roof.
 const n=Math.max(5,Math.round(d/1.7));
 for(let j=0;j<n;j++){
  mark(lower,0,h+.002,d*((j+.5)/n-.5),w*.96,.075,-Math.PI/2,0);
 }
 // Surface markings are batched into a few draw calls per obstacle.
 const tmp=new THREE.Object3D();
 for(const [material,list] of markings){
  const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,list.length);
  list.forEach((v,i)=>{tmp.position.set(v.x,v.y,v.z);tmp.rotation.set(v.rx,v.ry,0);tmp.scale.set(v.width,v.height,1);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);});
  m.castShadow=false;m.receiveShadow=false;m.computeBoundingBox();m.computeBoundingSphere();g.add(m);
 }
 return g;
}
export function createClassicFloor(mapId,width,depth){
 const g=new THREE.Group();g.name='map-surface-'+mapId;g.userData.collidable=false;
 const entries=[],put=(i,x,z,w,d)=>entries.push([i,x,.008,z,w,.008,d]);
 if(mapId==='seoul'){
  // Stone paving, courtyard joints and central avenues: every element flat.
  for(let x=4;x<width;x+=6)for(let z=4;z<depth;z+=6)put((Math.round((x-4)/6)+2*Math.round((z-4)/6))%3,x,z,5.8,5.8);
  for(const z of [37,105,150,195,263])for(let x=3;x<width;x+=6)entries.push([2,x,.019,z,4,.006,.2]);
 }else{
  // Tracks are inlaid painted rails/sleepers. Physical wagons themselves
  // are obstacles; no fake wheel, pipe or raised non-collidable building.
  for(const x of [90,210]){
   for(const side of [-1,1])put(1,x+side*6,depth/2,.18,depth-2);
   for(let k=6;k<depth;k+=3)put(0,x,k,15,.55);
  }
  for(let x=4;x<width;x+=8){put(2,x,36,5,.17);put(2,x,depth-36,5,.17);}
  for(let z=5;z<depth;z+=8){put(2,width/2,z,.20,4);put(0,width/2-21,z,.14,4);put(0,width/2+21,z,.14,4);}
 }
 batches(g,entries,mapId==='seoul'?[mat(0x9a9382),mat(0xa29a87),mat(0xaca38f)]:[mat(0x665f50),mat(0xb0b7b9,.48,.63),mat(0xb6a764)]);
 return g;
}
export function createClassicBackdrop(mapId,width,depth){
 if(!isClassicMap(mapId)||![width,depth].every(v=>Number.isFinite(v)&&v>0))throw Error('INVALID_BACKDROP_MAP');
 const g=new THREE.Group();g.name='noncolliding-exterior-scenery';g.userData.collidable=false;g.userData.theme=mapId;
 const seoul=mapId==='seoul',entries=[],put=(i,x,y,z,w,h,d)=>entries.push([i,x,y,z,w,h,d]);
 // Only exterior silhouettes beyond the arena boundary. Four batches,
 // varied skyline and roof lines; no solid meshes above the playable area.
 for(const side of [-1,1]){
  const z=side<0?-13:depth+13,x=side<0?-13:width+13;
  for(let n=0;n<12;n++){
   const u=(n+.5)*width/12,v=(n+.5)*depth/12,h=(seoul?16:13)+(n%4)*4,sw=width/12*.82,sd=depth/12*.82;
   put(0,u,h/2,z,sw,h,12);put(1,u,h+1,z,sw+1,2,13);
   put(2,u,h*.64,z+(side<0?6.01:-6.01),sw*.68,h*.26,.1);
   put(3,u,h*.30,z+(side<0?6.08:-6.08),sw*.76,.5,.1);
   put(0,x,h/2,v,12,h,sd);put(1,x,h+1,v,13,2,sd+1);
   put(2,x+(side<0?6.01:-6.01),h*.64,v,.1,h*.26,sd*.68);
   put(3,x+(side<0?6.08:-6.08),h*.30,v,.1,.5,sd*.76);
  }
 }
 batches(g,entries,seoul?[mat(0xb1a48e),mat(0x414d55),mat(0x5c756b),mat(0x985740)]:[mat(0x726d61),mat(0x414e57),mat(0x526d72),mat(0xbcaa76)]);
 return g;
}
