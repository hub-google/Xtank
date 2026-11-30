import * as THREE from 'three';
import {TANKS,TANK_SIZE} from './simulation.js';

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
 // Visual colours follow the eight small 2002 Sina photographs (REF-H1-01a–h).
 // This is a procedural reconstruction, not the original asset or original stats.
 const colors={X:0xbfc9ca,A:0x7541b7,H:0xcc242d,M:0x246ab8,D:0xc6a252,O:0x55945d,R:0x3983b9,S:0xdd342f};
 const color=colors[kind]||colors.X;
 const armor=paint(color),edge=paint(new THREE.Color(color).multiplyScalar(.62)),metal=paint(0xb8c7ce,.72,.34),dark=paint(0x17222d,.40,.72);
 const light=paint(0x96e7ff,.25,.28,0x278fe9),warm=paint(0xe9972a,.3,.4,0xe87724);
 const white=paint(0xe2e6dc,.48,.43),black=paint(0x1c222b,.32,.55),wheels=[],treads=[],barrels=[];
 const hover=kind==='X'||kind==='A'||kind==='O';
 let radar=null; // A-TANK moving sensor: self-made P-design, not confirmed historical motion.
 function track(x,length,width=.29){
  box(body,black,width,.31,length,x,.23,0);
  for(let i=0;i<4;i++){
   const wheel=cyl(body,metal,.14,.14,.08,x+(x<0?-.13:.13),.22,(i-1.5)*length*.22,10);
   wheel.rotation.z=Math.PI/2;wheels.push(wheel);
  }
  for(let i=0;i<5;i++)treads.push(box(body,edge,width+.015,.043,.11,x,.407,(i-2)*length*.17));
 }
 function barrel(x,y,z,length,material=metal,r=.09){
  const b=cyl(turret,material,r,r*.95,length,x,y,z-length/2,12);b.rotation.x=Math.PI/2;barrels.push(b);
  const ring=cyl(turret,black,r*1.22,r*1.18,.11,x,y,z-length,12);ring.rotation.x=Math.PI/2;return b;
 }
 function pod(x,z,material=dark){cyl(body,material,.17,.20,.25,x,.23,z,8);cyl(body,metal,.12,.16,.09,x,.34,z,8)}
 if(kind==='X'){
  // Angular silver magnetic-hover body and orange top/side panels.
  cyl(body,black,.69,.79,.18,0,.22,0,8);cyl(body,armor,.46,.75,.49,0,.52,0,8);
  cyl(body,edge,.36,.47,.19,0,.83,0,8);
  for(const side of [-1,1]){pod(side*.68,.09);box(body,warm,.15,.12,.23,side*.57,.54,.13);box(body,black,.16,.14,.18,side*.48,.73,-.26);}
  pod(0,.66);box(body,armor,.37,.18,.27,0,.39,-.70);
  turret.position.set(0,.91,0);cyl(turret,warm,.26,.31,.10,0,.07,0,8);cyl(turret,black,.10,.10,.04,0,.13,0,12);barrel(0,.035,-.16,.48,metal,.075);
 }else if(kind==='A'){
  // Three-foot purple radar silhouette; silver sensor crown in the reference.
  cyl(body,edge,.46,.69,.20,0,.36,0,9);cyl(body,armor,.36,.66,.37,0,.56,0,9);
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3+Math.PI/3;const leg=box(body,black,.27,.18,.60,Math.sin(a)*.57,.22,Math.cos(a)*.57);leg.rotation.y=a;
   box(body,edge,.17,.10,.32,Math.sin(a)*.69,.32,Math.cos(a)*.69).rotation.y=a;
  }
  turret.position.set(0,.81,0);cyl(turret,armor,.28,.41,.21,0,.08,0,9);
  cyl(turret,white,.16,.26,.27,0,.32,0,12);cyl(turret,metal,.10,.16,.08,0,.49,0,12);barrel(0,.09,-.19,.52,black,.06);
  // The silver crown is historically visible; rotation and asymmetric scanner are P.
  radar=new THREE.Group();radar.name='A-radar-scanner-P';radar.position.set(0,.58,0);turret.add(radar);
  box(radar,white,.48,.055,.07,0,.02,0);
  box(radar,metal,.095,.045,.29,0,.02,0);
  cyl(radar,metal,.075,.10,.05,0,.045,0,12);
  box(radar,light,.08,.065,.10,.23,.055,0);
 }else if(kind==='H'){
  // Red fast vehicle with long paired nose runners and silver central shield.
  hull(body,edge,w*.83,l*.9,.24,.49,'hunter');
  for(const side of [-1,1]){
   hull(body,armor,.46,l*.98,.24,.51,'hunter').position.x=side*.48;
   box(body,black,.27,.25,l*.67,side*.45,.21,.19);
   box(body,metal,.29,.11,.61,side*.42,.61,-.13).rotation.y=side*.17;
   box(body,light,.08,.08,.26,side*.31,.65,-.41);
  }
  turret.position.set(0,.60,.04);hull(turret,metal,.79,.72,.22,.34,'hunter');
  box(turret,black,.34,.13,.35,0,.34,-.04);barrel(0,.19,-.26,.66,metal,.076);
 }else if(kind==='M'){
  // Low blue broad ram vehicle with two unmistakable blue front wedges.
  hull(body,metal,w,l*.93,.31,.55,'ram');
  for(const side of [-1,1]){
   track(side*.70,l*.79,.25);
   hull(body,armor,.56,.86,.36,.61,'racer').position.set(side*.47,.61,-.50);
   box(body,edge,.44,.085,.37,side*.45,.65,-.61);
  }
  turret.position.set(0,.66,.26);cyl(turret,armor,.37,.47,.25,0,.11,0,8);
  cyl(turret,black,.23,.30,.23,0,.31,0,12);box(turret,metal,.25,.10,.35,0,.23,-.24);
  barrel(0,.15,-.28,.64,metal,.093);
 }else if(kind==='D'){
  // Heavy ochre armour; wide dark track assemblies and sloped frontal plates.
  hull(body,armor,w*.84,l,.45,.76,'heavy');track(-w*.45,l,.33);track(w*.45,l,.33);
  for(const side of [-1,1]){
   box(body,armor,.38,.23,l*.87,side*.67,.51,0);
   box(body,black,.24,.07,.19,side*.65,.45,-l*.48);
   box(body,metal,.13,.07,.40,side*.44,.79,.12);
  }
  turret.position.set(0,.82,.14);hull(turret,armor,1.08,.99,.33,.40,'heavy');
  box(turret,edge,.68,.14,.68,0,.45,.13);barrel(0,.26,-.40,1.05,metal,.13);
 }else if(kind==='O'){
  // Green/white hover platform, large dark rounded flotation skirt and green gun housing.
  hull(body,black,1.74,1.46,.25,.32,'hover-ring');
  hull(body,white,1.53,1.31,.20,.58,'hover-ring');
  cyl(body,light,.37,.50,.045,0,.10,0,12);
  turret.position.set(0,.60,.10);const dome=mesh(turret,new THREE.SphereGeometry(.42,16,10,0,Math.PI*2,0,Math.PI*.62),armor,0,.24,.08);dome.scale.set(1,.90,1.12);
  cyl(turret,edge,.26,.30,.18,0,.18,0,12);
  barrel(0,.28,-.26,.78,armor,.145);barrel(0,.28,-.92,.24,metal,.09);
 }else if(kind==='R'){
  // Blue and silver forward-sloping speed chassis with elevated rear spoiler.
  hull(body,edge,w*1.12,l*.91,.25,.46,'racer');
  for(const side of [-1,1]){
   const rail=box(body,white,.29,.27,l*.87,side*.49,.43,0);rail.rotation.x=-.09;
   box(body,armor,.30,.17,.66,side*.55,.58,.25);box(body,black,.28,.19,l*.75,side*.43,.19,0);
  }
  turret.position.set(0,.56,-.10);hull(turret,armor,.65,.77,.23,.31,'racer');
  box(turret,black,.35,.13,.29,0,.28,-.13);barrel(0,.16,-.27,.61,metal,.069);
  for(const side of [-1,1])box(body,white,.10,.42,.10,side*.34,.71,.56);
  box(body,armor,1.27,.11,.25,0,.92,.55);
 }else if(kind==='S'){
  // Two real barrel assemblies only; red chassis, white center strut, silver side pods.
  hull(body,armor,w*.78,l*.87,.28,.54,'twin');
  for(const side of [-1,1]){
   const pod=cyl(body,metal,.22,.22,.98,side*.58,.28,.09,12);pod.rotation.x=Math.PI/2;
   box(body,armor,.27,.20,.79,side*.47,.48,.11);
  }
  turret.position.set(0,.58,0);hull(turret,armor,1.03,.78,.21,.32,'twin');
  box(turret,white,.24,.30,.68,0,.31,.03);
  for(const side of [-1,1])barrel(side*.34,.25,-.26,.73,black,.125);
 }else{hull(body,armor,w,l,h,.65,shape);turret.position.y=.68;barrel(0,.15,-.23,gun);}
 Object.assign(root.userData,{body,turret,wheels,treads,barrels,radar,hover,kind});
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
 root.scale.set(TANK_SIZE/size.x,1,TANK_SIZE/size.z);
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
