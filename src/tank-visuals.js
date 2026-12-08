import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TANK_SIZE} from './simulation.js';
import {textureTankGeometry} from './tank-surface.js';
import {finishTankVisual} from './tank-finish.js';
import {addWedgePanelSeams,addCylinderPanelSeams} from './armor-panels.js';

// Hand-built low-poly meshes based on the eight 2002 vehicle images supplied by the player.
// Small source images do not establish unseen rear details; these are reconstructions.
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
// Layered automotive-style paint and soft bevels rather than flat toy blocks.
function paint(color,metalness=.30,roughness=.40,emissive=0){
 return new THREE.MeshPhysicalMaterial({
  color,metalness,roughness:Math.max(.24,Math.min(.86,roughness)),
  clearcoat:metalness>.5?.025:.045,clearcoatRoughness:metalness>.5?.48:.68,
  emissive,emissiveIntensity:emissive?.35:0
 });
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);
 m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function box(p,m,w,h,d,x=0,y=0,z=0){
 const r=Math.max(.001,Math.min(.048,Math.min(w,h,d)*.19));
 return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
}
function cyl(p,m,r1,r2,h,x=0,y=0,z=0,n=20){
 const host=mesh(p,new THREE.CylinderGeometry(r1,r2,h,Math.max(32,n),1,false),m,x,y,z);
 if(Math.max(r1,r2)>=.28&&h>=.18)addCylinderPanelSeams(host,r1,r2,h,Math.max(32,n));
 return host;
}
function hull(parent,material,w,l,h,y,shape){
 // Bevelled polygon plate, not a rectangular block; each silhouette differs.
 const outline=shape==='racer'||shape==='hunter'
  ?[[-w*.22,-l*.5],[w*.22,-l*.5],[w*.5,-l*.06],[w*.4,l*.5],[-w*.4,l*.5],[-w*.5,-l*.06]]
  :shape==='hover-ring'
   ?Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5)*w*.5,Math.sin(i*Math.PI/5)*l*.5])
   :[[-w*.32,-l*.5],[w*.32,-l*.5],[w*.5,-l*.28],[w*.5,l*.29],[w*.32,l*.5],[-w*.32,l*.5],[-w*.5,l*.29],[-w*.5,-l*.28]];
 const s=new THREE.Shape();outline.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();
 const geom=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelThickness:.055,bevelSize:.055});
 const m=mesh(parent,geom,material,0,y,0);m.rotation.x=Math.PI/2;return m;
}
function placeTrackLink(link,travel){
 const half=link.userData.trackHalf,r=link.userData.trackRadius,span=link.userData.trackSpan;
 let s=((link.userData.trackOrigin-travel)%span+span)%span;
 let y,z,angle;
 if(s<2*half){y=r;z=-half+s;angle=0;}
 else if((s-=2*half)<Math.PI*r){const a=s/r;y=r*Math.cos(a);z=half+r*Math.sin(a);angle=a;}
 else if((s-=Math.PI*r)<2*half){y=-r;z=half-s;angle=Math.PI;}
 else{const a=(s-2*half)/r;y=-r*Math.cos(a);z=-half-r*Math.sin(a);angle=Math.PI+a;}
 link.position.y=.23+y;link.position.z=z;link.rotation.x=angle;
}
export function createTankVisual(kind){
 const spec=TANK_VISUALS[kind]||TANK_VISUALS.X,{w,l,h,shape,gun}=spec;
 const root=new THREE.Group(),body=new THREE.Group(),turret=new THREE.Group();root.add(body);body.add(turret);
 // Visual colours follow the eight small 2002 Sina photographs (REF-H1-01a–h).
 // This is a procedural reconstruction, not the original asset or original stats.
 const colors={X:0xbfc9ca,A:0x7136a8,H:0xd72d30,M:0x246ab8,D:0xc6a252,O:0x39834e,R:0x3983b9,S:0xdd342f};
 const color=colors[kind]||colors.X;
 const armor=paint(color,.48,.44),edge=paint(new THREE.Color(color).multiplyScalar(.70),.43,.52),metal=paint(0xb9c3c9,.75,.31),dark=paint(0x111923,.24,.67);
 const light=paint(0x96e7ff,.25,.28,0x278fe9),warm=paint(0xe9972a,.3,.4,0xe87724);
 const white=paint(0xd5dbdc,.49,.43),black=paint(0x151b23,.19,.63),wheels=[],treads=[],barrels=[],engineGlows=[];
 const hover=kind==='X'||kind==='A'||kind==='O';
 let radar=null; // A-TANK moving sensor: self-made P-design, not confirmed historical motion.
 function track(x,length,width=.29){
  box(body,black,width,.31,length,x,.23,0);
  for(let i=0;i<4;i++){
   const wheel=cyl(body,metal,.14,.14,.08,x+(x<0?-.13:.13),.22,(i-1.5)*length*.22,10);
   wheel.rotation.z=Math.PI/2;
   const side=x<0?1:-1;
   cyl(wheel,dark,.105,.105,.022,0,side*.050,0,18);
   cyl(wheel,metal,.069,.069,.018,0,side*.067,0,16);
   cyl(wheel,black,.026,.026,.025,0,side*.079,0,10);
   wheels.push(wheel);
  }
  // A continuous, segmented track around two rounded end drums; the shoes
  // move around the whole loop instead of sliding only across the top.
  const half=length*.39,rad=.145,perimeter=4*half+2*Math.PI*rad;
  const sole=new RoundedBoxGeometry(width+.015,.038,perimeter/24*.88,2,.006);
  const cleat=new RoundedBoxGeometry(width*.91,.019,perimeter/24*.33,2,.003);cleat.translate(0,.025,0);
  const shoeGeometry=mergeGeometries([sole,cleat]);sole.dispose();cleat.dispose();
  const batch=new THREE.InstancedMesh(shoeGeometry,black,24);
  batch.name='D-track-batch';batch.castShadow=true;batch.receiveShadow=true;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);body.add(batch);
  for(let i=0;i<24;i++){
   const link=new THREE.Object3D();link.position.set(x,.407,0);
   link.userData.batch=batch;link.userData.instanceIndex=i;
   link.name='D-track-shoe';link.userData.trackOrigin=i*perimeter/24;
   link.userData.trackHalf=half;link.userData.trackRadius=rad;link.userData.trackSpan=perimeter;
   treads.push(link);placeTrackLink(link,0);
   link.updateMatrix();batch.setMatrixAt(i,link.matrix);
  }
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();
  // Bound the full moving loop, not just the initial shoe alignment.
  batch.boundingBox.expandByScalar(.06);batch.boundingSphere.radius+=.06;
 }
 function barrel(x,y,z,length,material=metal,r=.09){
  // Correct gun bore: metallic barrel, collar, black recessed muzzle, bright thin rim.
  const b=cyl(turret,material,r,r*.94,length,x,y,z-length/2,24);
  b.rotation.x=Math.PI/2;barrels.push(b);
  const collar=cyl(turret,edge,r*1.32,r*1.34,.095,x,y,z-.045,20);
  collar.rotation.x=Math.PI/2;
  const muzzle=cyl(turret,metal,r*1.19,r*1.15,.09,x,y,z-length+.005,24);
  muzzle.rotation.x=Math.PI/2;
  const bore=mesh(turret,new THREE.CircleGeometry(r*.78,24),dark,x,y,z-length-.049);
  bore.rotation.y=Math.PI;
  const lip=mesh(turret,new THREE.TorusGeometry(r*.89,r*.145,7,24),black,x,y,z-length-.052);
  lip.rotation.y=Math.PI;
  // Keep the barrel, muzzle, bore and rim physically joined during recoil.
  // Machined stepped sleeves and longitudinal cooling rings follow recoil.
  const sleeves=[];
  for(const [fraction,mult,span] of [[.23,1.16,.12],[.57,1.09,.10],[.83,1.13,.07]]){
   const sleeve=cyl(turret,metal,r*mult,r*mult,Math.min(.12,length*span),x,y,z-length*fraction,24);sleeve.rotation.x=Math.PI/2;sleeves.push(sleeve);
  }
  // Keep the lip as final entry: combat FX use it as the real muzzle mount.
  b.userData.recoilParts=[muzzle,bore,...sleeves,lip];
  return b;
 }
 function pod(x,z,material=dark){cyl(body,material,.17,.20,.25,x,.23,z,8);cyl(body,metal,.12,.16,.09,x,.34,z,8)}
 const orange=paint(0xe88b26,.4,.43),gold=paint(0xc7a15e,.4,.42);
 // Sloped solid armor: top and bottom rectangular sections with independent dimensions.
 // Rounded chamfered tapered armor: eight-point corner-cut rings with a bevel
 // along BOTH top and bottom edges, so silhouette still matches the original.
 function wedge(p,m,x,y,z,bw,bd,tw,td,height,shift=0){
  const bevel=Math.min(.055,height*.24);
  const corner=Math.min(.065,bw*.13,bd*.13,tw*.13,td*.13);
  const rings=[
   [bw-.038,bd-.038,0,0],
   [bw,bd,bevel,0],
   [tw,td,height-bevel,shift],
   [tw-.038,td-.038,height,shift]
  ];
  const pts=[];
  for(const [w,d,yy,zz] of rings){
   const hx=w/2,hz=d/2,c=Math.min(corner,hx*.45,hz*.45);
   const outline=[
    [-hx+c,-hz],[hx-c,-hz],[hx,-hz+c],[hx,hz-c],
    [hx-c,hz],[-hx+c,hz],[-hx,hz-c],[-hx,-hz+c]
   ];
   for(const [px,pz] of outline)pts.push(px,yy,pz+zz);
  }
  // Two cap centers allow the top face to stay broad and perfectly flat.
  pts.push(0,0,0, 0,height,shift);
  const ids=[];
  for(let ring=0;ring<3;ring++)for(let i=0;i<8;i++){
   const j=(i+1)%8,a=ring*8+i,b=ring*8+j,c=(ring+1)*8+i,d=(ring+1)*8+j;
   ids.push(a,c,d,a,d,b);
  }
  for(let i=0;i<8;i++){
   ids.push(32,i,(i+1)%8);
   ids.push(33,24+(i+1)%8,24+i);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  geo.setIndex(ids);
  geo.computeVertexNormals();
  const finished=geo.toNonIndexed();geo.dispose();finished.computeVertexNormals();
  // Dominant-plane UVs keep vertical armor faces from collapsing.
  const vertices=finished.getAttribute('position');
  const uv=new Float32Array(vertices.count*2);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<vertices.count;i+=3){
   a.fromBufferAttribute(vertices,i);b.fromBufferAttribute(vertices,i+1);c.fromBufferAttribute(vertices,i+2);
   n.subVectors(b,a).cross(c.sub(a));
   const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
   for(let j=i;j<i+3;j++){
    const px=vertices.getX(j),py=vertices.getY(j),pz=vertices.getZ(j);
    if(y>=x&&y>=z){uv[j*2]=(px+bw*.5)/bw;uv[j*2+1]=(pz+bd*.5)/bd;}
    else if(x>=z){uv[j*2]=(pz+bd*.5)/bd;uv[j*2+1]=py/height;}
    else{uv[j*2]=(px+bw*.5)/bw;uv[j*2+1]=py/height;}
   }
  }
  finished.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  finished.userData.slopedArmor=true;
  // Faceted chamfers, smoothly shaded large body panels.
  const host=mesh(p,finished,m,x,y,z);
  if(bw>=.45&&bd>=.55&&height>=.17)addWedgePanelSeams(host,pts);
  return host;
 }
 if(kind==='X'){
  // Silver faceted magnetic-hover cone, orange crown and right/left armor accents.
  cyl(body,black,.60,.68,.16,0,.20,0,8);
  cyl(body,white,.55,.78,.32,0,.43,0,10).name='X-wide-main-armor';
  cyl(body,metal,.36,.55,.18,0,.676,0,10);
  cyl(body,orange,.30,.37,.075,0,.803,0,12);
  cyl(body,black,.10,.10,.035,0,.854,0,14);
  for(const side of [-1,1]){
   wedge(body,black,side*.738,.12,.10,.34,.58,.224,.40,.23).name='X-maglev-support';
   wedge(body,orange,side*.61,.43,.08,.26,.39,.15,.28,.125);
  }
  wedge(body,metal,0,.13,-.63,.35,.42,.25,.31,.32);
  turret.position.set(0,.73,0);
  box(turret,black,.27,.21,.19,0,0,-.37);
  barrel(0,0,-.43,.23,black,.075);
 }else if(kind==='A'){
  // Purple flared skirt, silver cone above, three splayed black supports.
  cyl(body,edge,.60,.67,.16,0,.38,0,10);
  cyl(body,armor,.36,.64,.34,0,.61,0,10);
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3;const leg=wedge(body,black,Math.sin(a)*.54,.11,Math.cos(a)*.54,.24,.49,.17,.36,.22);leg.rotation.y=a;
   box(body,metal,.055,.055,.30,Math.sin(a)*.63,.19,Math.cos(a)*.63).rotation.y=a;
  }
  turret.position.set(0,.79,0);
  // Keep the reference cone silhouette: the existing sensor housing rotates,
  // rather than adding an unverified external radar dish.
  radar=new THREE.Group();radar.name='A-radar-scanner-P';turret.add(radar);
  cyl(radar,white,.15,.32,.36,0,.17,0,12);
  cyl(radar,armor,.17,.20,.055,0,.37,0,10);
  cyl(radar,metal,.065,.065,.02,0,.35,0,12);
  box(turret,black,.25,.19,.17,0,.13,-.25);
  barrel(0,.13,-.31,.22,black,.066);
  // Radar ability is functional; scanner motion is a reconstruction, not a verified original animation.
 }else if(kind==='H'){
  // A continuous red forward shell ties the two high-speed runners together.
  wedge(body,black,0,.12,.15,.92,1.12,.78,.95,.23);
  wedge(body,armor,0,.20,-.30,1.18,1.02,.82,.57,.32,.23).name='H-continuous-forward-shell';
  for(const side of [-1,1]){
   wedge(body,armor,side*.43,.13,-.10,.48,1.52,.32,1.10,.44,.18);
   wedge(body,edge,side*.44,.13,.42,.42,.48,.30,.34,.23);
   for(let i=0;i<3;i++)box(body,edge,.25,.035,.07,side*.43,.49,-.55+i*.13);
  }
  wedge(body,metal,0,.49,.035,.79,.78,.65,.62,.15).name='H-inset-silver-deck';
  turret.position.set(0,.70,.12);
  const shell=cyl(turret,armor,.22,.22,.36,0,.17,.03,12);shell.rotation.z=Math.PI/2;
  const cap=cyl(turret,metal,.17,.17,.04,.20,.17,.03,12);cap.rotation.z=Math.PI/2;
  barrel(0,.17,-.17,.42,metal,.073);
 }else if(kind==='M'){
  // Blue twin ram blocks, wide silver shoulders, compact blue/black gun housing.
  wedge(body,black,0,.11,.06,1.34,1.36,1.20,1.22,.23);
  for(const side of [-1,1]){
   wedge(body,armor,side*.46,.12,-.20,.50,1.36,.40,1.18,.43,.14);
   wedge(body,metal,side*.47,.42,.28,.49,.83,.40,.72,.17);
   box(body,white,.09,.10,.44,side*.22,.45,-.40);
   wedge(body,edge,side*.47,.11,-.72,.42,.24,.36,.18,.18);
  }
  turret.position.set(0,.61,.11);
  wedge(turret,armor,0,0,0,.57,.69,.42,.45,.29,.11);
  wedge(turret,black,0,.24,0,.40,.43,.27,.30,.13);
  barrel(0,.19,-.29,.37,black,.09);
 }else if(kind==='D'){
  // Sand-gold tracked tank; original sloping monocoque and blue-gray center plate.
  // Exposed wheels and segmented track links now move with the vehicle instead
  // of staying as fixed painted armor. The final visual remains 1.5 m wide.
  track(-.68,1.55,.31);
  track(.68,1.55,.31);
  for(const side of [-1,1]){
   wedge(body,black,side*.53,.09,0,.37,1.65,.33,1.52,.25);
   wedge(body,gold,side*.53,.32,0,.32,1.49,.27,1.29,.33,.12);
   box(body,gold,.20,.07,.21,side*.55,.24,-.77);
  }
  wedge(body,gold,0,.22,.04,.99,1.59,.78,1.01,.43,.22);
  // One uninterrupted descending steel glacis between the gold side shoulders.
  const glacis=wedge(body,metal,0,.455,-.49,.59,.74,.52,.71,.075);
  glacis.name='D-front-glacis';glacis.rotation.x=-Math.PI/8;
  turret.position.set(0,.64,.20);
  wedge(turret,gold,0,0,0,.83,.94,.58,.65,.37,.15);
  box(turret,metal,.42,.035,.40,0,.39,-.03);
  box(turret,gold,.31,.045,.28,0,.42,.04);
  barrel(0,.19,-.43,.70,gold,.088);
 }else if(kind==='O'){
  // Black rounded flotation skirt, white deck, silver horizontal gun housing,
  // green vertical rear annulus visible in the original.
  hull(body,black,1.27,1.51,.24,.36,'hover-ring');
  hull(body,white,1.10,1.30,.16,.54,'hover-ring');
  turret.position.set(0,.60,.10);
  const housing=cyl(turret,metal,.29,.29,.53,0,.26,.02,24);housing.rotation.x=Math.PI/2;
  const ring=mesh(turret,new THREE.TorusGeometry(.30,.075,8,16),armor,0,.51,.35);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const spoke=box(turret,armor,.065,.25,.07,Math.sin(a)*.14,.51+Math.cos(a)*.14,.35);spoke.rotation.z=-a;}
  cyl(turret,edge,.08,.08,.09,0,.51,.35,8).rotation.x=Math.PI/2;
  const collar=cyl(turret,armor,.23,.23,.17,0,.26,-.29,12);collar.rotation.x=Math.PI/2;
  barrel(0,.26,-.36,.37,black,.09);
 }else if(kind==='R'){
  // Compact blue raised core framed by tall white sloped rails and rear wing.
  wedge(body,edge,0,.12,0,1.15,1.28,.92,1.08,.30);
  for(const side of [-1,1]){
   wedge(body,white,side*.44,.18,.02,.42,1.39,.30,1.03,.57,.34).name='R-white-continuous-rail';
   wedge(body,armor,side*.58,.22,.19,.18,.86,.14,.65,.36);
   box(body,white,.09,.40,.11,side*.33,.79,.43);
  }
  turret.position.set(0,.42,-.13);
  wedge(turret,armor,0,0,.03,.51,.91,.40,.46,.35,.18);
  box(turret,black,.32,.13,.16,0,.12,-.39);
  barrel(0,.12,-.43,.23,black,.063);
  box(body,armor,1.02,.085,.27,0,1.00,.44);
  box(body,armor,.13,.12,.32,-.50,1.02,.44);
  box(body,armor,.13,.12,.32,.50,1.02,.44);
 }else if(kind==='S'){
  // Red paired longitudinal bodies, black twin guns, silver side cylinders,
  // white raised center fin. No generic round turret or flattened plate.
  wedge(body,edge,0,.18,.12,.80,1.23,.69,1.03,.33);
  for(const side of [-1,1]){
   wedge(body,armor,side*.39,.12,-.06,.46,1.42,.34,1.08,.47,.11);
   const sidePod=cyl(body,metal,.18,.18,.78,side*.59,.34,.26,12);sidePod.rotation.x=Math.PI/2;
   const nose=cyl(body,armor,.16,.20,.14,side*.59,.34,-.19,10);nose.rotation.x=Math.PI/2;
   box(body,white,.11,.19,.30,side*.39,.52,.39);
  }
  turret.position.set(0,.59,.04);
  wedge(turret,armor,0,0,.05,.83,.80,.65,.52,.20,.10);
  wedge(turret,white,0,.13,.29,.22,.53,.11,.18,.41,.19);
  for(const side of [-1,1]){
   box(turret,edge,.26,.20,.31,side*.31,.10,.01);
   barrel(side*.31,.18,-.14,.53,black,.112);
  }
 }else{hull(body,armor,w,l,h,.65,shape);turret.position.y=.68;barrel(0,.15,-.23,gun);}
 // Add velocity-reactive nozzle glows without altering the 1.5 m hitbox.
 const glowColors={X:0x9ddcff,D:0xffc075,M:0x9dc6ff,R:0x8fdcff,H:0xffa57d,A:0xbb9cff,O:0x6af3b9,S:0xff7888};
 const glowColor=glowColors[kind]||glowColors.X;
 for(const x of (kind==='D'||kind==='R'?[.42,-.42]:[-.39,.39])){
  const rearZ=kind==='D'?.78:kind==='S'?.72:.66;
  const rearY=kind==='R'?.31:kind==='A'?.26:.22;
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.085,.024,6,16),dark);
  rim.position.set(x,rearY,rearZ);body.add(rim);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.057,12,8),
    new THREE.MeshPhysicalMaterial({color:glowColor,roughness:.28,metalness:.08,emissive:glowColor,emissiveIntensity:.66,transparent:true,opacity:.22,depthWrite:false}));
  core.position.set(x,rearY,rearZ+.012);
  core.scale.set(1,1,.45);body.add(core);engineGlows.push(core);
 }
 if(hover){
  const halo=new THREE.Mesh(new THREE.RingGeometry(.28,.52,32),
    new THREE.MeshPhysicalMaterial({color:glowColor,roughness:.32,metalness:.12,emissive:glowColor,emissiveIntensity:.60,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide}));
  halo.rotation.x=-Math.PI/2;halo.position.y=.09;body.add(halo);
  halo.userData.isHoverHalo=true;engineGlows.push(halo);
 }
 // Build the complete high-detail renderable asset before measuring/scaling it.
 finishTankVisual(kind,{body,turret});
 textureTankGeometry(root,kind);
 Object.assign(root.userData,{body,turret,wheels,treads,barrels,radar,hover,kind,engineGlows,fanRotor:turret.getObjectByName('O-fan-rotor')||null});
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
 const scale=TANK_SIZE/Math.max(size.x,size.z);
 root.scale.setScalar(scale);
 return root;
}
export function animateTankVisual(root,t,dt,time){
 const {body,wheels,treads,hover,radar,barrels,engineGlows}=root.userData;
 if(!body)return;
 const speed=Math.hypot(t.vx||0,t.vz||0);
 const forward=-(t.vx||0)*Math.sin(t.yaw||0)-(t.vz||0)*Math.cos(t.yaw||0);
 for(const wheel of wheels)wheel.rotateY(forward*dt*4);
 if(treads?.length){
  // Each link advances along a small closed path on top of the track.
  // It wraps at the underside near the nose/tail; reverse driving reverses it.
  root.userData.trackTravel=(root.userData.trackTravel||0)+forward*dt*.24;
  for(const link of treads){
   placeTrackLink(link,root.userData.trackTravel);
   link.updateMatrix();link.userData.batch.setMatrixAt(link.userData.instanceIndex,link.matrix);
  }
  for(const batch of new Set(treads.map(l=>l.userData.batch)))batch.instanceMatrix.needsUpdate=true;
 }
 if(hover)body.position.y=.09+Math.sin(time*5+(t.x||0))*.045;
 const intensity=Math.min(1,speed/12);
 for(const glow of engineGlows||[]){
  const halo=glow.userData.isHoverHalo===true;
  glow.material.opacity=(halo?.11:.17)+(halo?.25:.65)*intensity;
  if(!halo)glow.scale.z=.45+intensity*1.8;
  if(t.kind==='S'&&t.abilityTime>0)glow.material.opacity*=.12;
 }
 if(radar)radar.rotation.y+=dt*2.4;
 if(root.userData.fanRotor)root.userData.fanRotor.rotation.z+=dt*(5+intensity*12);
 const recoil=Math.max(0,Math.min(1,(t.cooldown||0)/.4));
 for(const b of barrels){
  for(const part of [b,...(b.userData.recoilParts||[])]){
   if(part.userData.baseZ===undefined)part.userData.baseZ=part.position.z;
   part.position.z=part.userData.baseZ+recoil*.10;
  }
 }
}
export function disposeTankVisual(root){
 const geometries=new Set(),materials=new Set();
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
 geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());
 for(const texture of new Set([root.userData.surfaceMap,root.userData.surfaceDataMap]))texture?.dispose();
}
