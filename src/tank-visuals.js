import * as THREE from 'three';
import {TANKS} from './simulation.js';

// Original procedural P-designs. These are not extracted original models.
// H1: 2002 Sina preview distinguishes X/O hover, A radar, D heavy armour,
// M ram, H/R speed and S twin guns. Exact silhouettes await source review.
export const TANK_VISUALS=Object.freeze({
 X:{w:1.60,l:1.65,h:.43,shape:'hover',gun:1.16},
 D:{w:1.83,l:1.88,h:.57,shape:'heavy',gun:1.45},
 M:{w:1.70,l:1.80,h:.48,shape:'ram',gun:1.05},
 R:{w:1.20,l:1.87,h:.30,shape:'racer',gun:1.18},
 H:{w:1.34,l:1.68,h:.34,shape:'hunter',gun:1.36},
 A:{w:1.53,l:1.55,h:.42,shape:'radar',gun:1.07},
 O:{w:1.73,l:1.48,h:.29,shape:'hover-ring',gun:1.50},
 S:{w:1.55,l:1.70,h:.38,shape:'twin',gun:1.25}
});
function paint(color,metalness=.55,roughness=.38,emissive=0){
 return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.55:0});
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const box=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,m,r1,r2,h,x=0,y=0,z=0,n=12)=>mesh(p,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);
function hull(parent,material,w,l,h,y,shape){
 // Bevelled polygon plate, not a rectangular block; each silhouette differs.
 const outline=shape==='racer'||shape==='hunter'
  ?[[-w*.22,-l*.5],[w*.22,-l*.5],[w*.5,-l*.06],[w*.4,l*.5],[-w*.4,l*.5],[-w*.5,-l*.06]]
  :shape==='hover-ring'
   ?Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5)*w*.5,Math.sin(i*Math.PI/5)*l*.5])
   :[[-w*.32,-l*.5],[w*.32,-l*.5],[w*.5,-l*.28],[w*.5,l*.29],[w*.32,l*.5],[-w*.32,l*.5],[-w*.5,l*.29],[-w*.5,-l*.28]];
 const s=new THREE.Shape();outline.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();
 const geom=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:1,steps:1,bevelThickness:.055,bevelSize:.055});
 const m=mesh(parent,geom,material,0,y,0);m.rotation.x=Math.PI/2;return m;
}
export function createTankVisual(kind){
 const spec=TANK_VISUALS[kind]||TANK_VISUALS.X,{w,l,h,shape,gun}=spec;
 const root=new THREE.Group(),body=new THREE.Group(),turret=new THREE.Group();root.add(body);body.add(turret);
 const color=TANKS[kind]?.color||TANKS.X.color;
 const armor=paint(color),edge=paint(new THREE.Color(color).multiplyScalar(.52)),metal=paint(0x8093a3,.78,.3),dark=paint(0x182532,.45,.72);
 const light=paint(0x7bdfff,.25,.28,0x239fef),warm=paint(0xffad58,.3,.4,0xff762b);
 const hover=shape.startsWith('hover');
 const wheels=[],treads=[];
 hull(body,dark,w*.86,l*.93,.23,.37,shape);
 hull(body,armor,w,l,h,.68+h*.45,shape);
 // Inset plates, seams and vents give readable silhouettes from all directions.
 hull(body,edge,w*.68,l*.68,.09,.73+h*.42,shape);
 for(const side of [-1,1]){
  if(hover){
   const pod=cyl(body,edge,.27,.34,.19,side*w*.42,.23,.20,10);
   pod.rotation.z=side*.13;
   cyl(body,light,.23,.19,.08,side*w*.42,.12,.20,12);
   cyl(body,dark,.16,.21,.16,side*w*.40,.25,-.46,10);
   box(body,armor,.19,.15,l*.63,side*w*.43,.59,0);
  }else{
   const track=box(body,dark,.27,.30,l*.94,side*w*.47,.24,0);
   for(let k=0;k<4;k++){
    const wheel=cyl(body,metal,.15,.15,.08,side*(w*.47+.15),.23,(k-1.5)*l*.225,10);
    wheel.rotation.z=Math.PI/2;wheels.push(wheel);
   }
   // Segmented top tread, separate from the animated wheels.
   for(let k=0;k<5;k++)treads.push(box(body,edge,.29,.045,.11,side*w*.47,.413,(k-2)*l*.17));
  }
  box(body,metal,.16,.055,.38,side*w*.24,.79+h*.42,l*.28);
  box(body,warm,.13,.095,.06,side*w*.29,.52,l*.47);
  box(body,light,.12,.075,.06,side*w*.28,.54,-l*.45);
 }
 turret.position.set(0,.80+h*.42,shape==='ram'?.12:-.10);
 const tw=shape==='heavy'?.63:shape==='twin'?.53:shape==='racer'?.34:.44;
 cyl(turret,metal,tw*.93,tw,.10,0,-.025,0,12);
 if(shape==='heavy'){
  hull(turret,armor,1.04,.92,.30,.31,'heavy');box(turret,edge,.23,.16,.72,-.51,.13,0);box(turret,edge,.23,.16,.72,.51,.13,0);
 }else cyl(turret,armor,tw*.70,tw,.29,0,.15,0,shape==='racer'?6:10);
 cyl(turret,edge,tw*.40,tw*.45,.065,0,.33,.12,10);
 const barrels=[];
 for(const x of shape==='twin'?[-.30,.30]:[0]){
  const collar=cyl(turret,edge,.14,.17,.29,x,.20,-.30);collar.rotation.x=Math.PI/2;
  const barrel=cyl(turret,metal,shape==='heavy'?.105:.075,.10,gun,x,.20,-.37-gun/2);barrel.rotation.x=Math.PI/2;
  const muzzle=cyl(turret,dark,.12,.14,.13,x,.20,-.37-gun);muzzle.rotation.x=Math.PI/2;
  barrels.push(barrel);
 }
 if(shape==='radar'){
  const dish=new THREE.Group();dish.position.set(.30,.48,.22);turret.add(dish);
  cyl(dish,metal,.045,.07,.37,0,.17,0);
  const face=mesh(dish,new THREE.SphereGeometry(.24,12,8,0,Math.PI*2,0,Math.PI*.45),light,0,.39,0);face.rotation.x=-.80;
  root.userData.radar=dish;
 }
 if(shape==='ram'){
  hull(body,metal,w*.94,.47,.23,.53,'heavy').position.z=-l*.52;
  for(const side of [-1,1])box(body,edge,.16,.24,.36,side*w*.36,.38,-l*.51);
 }
 if(shape==='racer'||shape==='hunter')for(const side of [-1,1]){
  const fin=box(body,edge,.13,.20,.64,side*w*.40,.79,l*.22);fin.rotation.z=side*.20;
  if(shape==='hunter')box(body,light,.075,.12,.54,side*w*.38,.64,-.12);
 }
 if(shape==='hover-ring'){
  const ring=mesh(body,new THREE.TorusGeometry(w*.43,.045,6,24),light,0,.23,0);ring.rotation.x=Math.PI/2;
 }
 Object.assign(root.userData,{body,turret,wheels,treads,barrels,hover,kind});
 return root;
}
export function animateTankVisual(root,t,dt,time){
 const {body,wheels,hover,radar,barrels}=root.userData;
 if(!body)return;
 const speed=Math.hypot(t.vx||0,t.vz||0);
 for(const wheel of wheels)wheel.rotation.x+=speed*dt*4;
 if(hover)body.position.y=.09+Math.sin(time*5+(t.x||0))*.045;
 if(radar)radar.rotation.y+=dt*2.4;
 const recoil=Math.max(0,Math.min(1,(t.cooldown||0)/.4));
 for(const b of barrels){if(b.userData.baseZ===undefined)b.userData.baseZ=b.position.z;b.position.z=b.userData.baseZ+recoil*.10;}
}
export function disposeTankVisual(root){
 const geometries=new Set(),materials=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
 geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());
}
