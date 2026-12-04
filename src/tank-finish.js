import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Eight different detail packages matching the accepted X/A/H/M/D/O/R/S art.
// All pieces are physical, lit, rotatable geometry; there are no flat image stand-ins.
// Forward is -Z. Decoration has no effect on hitboxes, movement, weapon counts or stats.
const material=(color,metalness=.5,roughness=.33,glow=false)=>new THREE.MeshPhysicalMaterial({
 color,metalness,roughness:Math.max(.22,Math.min(.85,roughness)),
 clearcoat:metalness>=.5?.08:.13,clearcoatRoughness:metalness>=.5?.32:.55,
 emissive:glow?color:0x000000,emissiveIntensity:glow?.68:0
});

export function finishTankVisual(kind,{body,turret}){
 const plated=material(0xbec9d2,.72,.27),silver=material(0xf0f2f5,.53,.26);
 const gunmetal=material(0x202a32,.57,.4),seam=material(0x111720,.23,.76);
 const carbon=material(0x32363c,.21,.59);
 const red=material(0xc5202b,.42,.3),blue=material(0x1e64ba,.46,.29);
 const violet=material(0x7227a9,.41,.32),green=material(0x328a4d,.40,.31);
 const ochre=material(0xc99a42,.47,.36),amber=material(0xffb438,.2,.2,true);
 const cyan=material(0x40bffc,.14,.28,true);
 const white=material(0xdce5ec,.45,.29);
 function add(parent,geo,mat,x,y,z,rz=0,ry=0,rx=0){
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
  m.castShadow=!mat.emissiveIntensity;m.receiveShadow=true;parent.add(m);return m;
 }
 function plate(parent,mat,x,y,z,w,h,d,r=.018,rz=0,ry=0,rx=0){
  const rad=Math.min(r,h*.28,w*.20,d*.20);
  return add(parent,new RoundedBoxGeometry(w,h,d,3,Math.max(.001,rad)),mat,x,y,z,rz,ry,rx);
 }
 function tube(parent,mat,x,y,z,len,radius=.023,angle=0){
  return add(parent,new THREE.CylinderGeometry(radius,radius,len,16),mat,x,y,z,0,angle,Math.PI/2);
 }
 function rivet(parent,mat,x,y,z,r=.018){
  return add(parent,new THREE.IcosahedronGeometry(r,1),mat,x,y,z);
 }
 function rail(parent,mat,x,y,z,w=.52){
  return plate(parent,mat,x,y,z,w,.016,.025,.009);
 }
 function vent(parent,mat,x,y,z,number=4,dx=.065,d=.02){
  plate(parent,seam,x,y,z,number*dx+.048,.034,d+.04,.012);
  for(let i=0;i<number;i++){
   const xi=x+(i-(number-1)/2)*dx;
   plate(parent,mat,xi,y+.021,z,.023,.021,d,.007);
  }
 }
 function ring(parent,mat,x,y,z,r,pipe=.014){
  return add(parent,new THREE.TorusGeometry(r,pipe,7,32),mat,x,y,z,0,0,Math.PI/2);
 }
 function rivetPairs(parent,x1,x2,y,z,r=.013){
  for(const x of [x1,x2])for(const dz of [-.11,.11])rivet(parent,plated,x,y,z+dz,r);
 }

 if(kind==='X'){
  // Original squat silver saucer, orange circular hatch, angled maglev supports.
  ring(body,gunmetal,0,.854,0,.106,.016);
  ring(body,ochre,0,.816,0,.304,.017);
  ring(body,plated,0,.267,0,.655,.018);
  for(const s of [-1,1]){
   plate(body,ochre,s*.535,.545,.08,.23,.055,.27,.019,0,s*.12);
   plate(body,gunmetal,s*.56,.40,.34,.19,.065,.06);
   vent(body,gunmetal,s*.49,.625,.23,3,.044,.023);
   rivet(body,plated,s*.53,.612,.03,.016);
   plate(body,carbon,s*.58,.16,.49,.24,.12,.45,.022,0,s*.08);
  }
  for(const s of [-1,1]){
   plate(body,seam,s*.195,.715,-.23,.012,.11,.30,.005,0,s*.24);
   plate(body,plated,s*.14,.642,-.45,.20,.040,.19,.014,s*.02);
  }
  vent(body,gunmetal,0,.78,.33,4,.067,.025);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   plate(body,gunmetal,Math.sin(a)*.64,.246,Math.cos(a)*.64,.115,.065,.046,.009,0,a);
   rivet(body,plated,Math.sin(a)*.226,.837,Math.cos(a)*.226,.013);
  }
  plate(turret,plated,0,-.05,-.36,.30,.11,.29,.018);
 }else if(kind==='A'){
  // Keep the conical silver crown. Detailed purple lip and three supports.
  ring(body,plated,0,.66,0,.505,.016);
  ring(body,gunmetal,0,.41,0,.644,.020);
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3;
   const x=Math.sin(a)*.54,z=Math.cos(a)*.54;
   plate(body,plated,x,.27,z,.14,.035,.28,.009,0,a);
   rivet(body,gunmetal,Math.sin(a)*.38,.71,Math.cos(a)*.38,.017);
  }
  for(const x of [-.20,.20]){
   plate(turret,plated,x,.20,-.035,.025,.21,.020,.008,0,-x*.6);
  }
  ring(turret,gunmetal,0,.375,0,.177,.013);
  plate(turret,gunmetal,0,.16,-.22,.30,.11,.26,.016);
  vent(body,plated,0,.67,.47,3,.06,.02);
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3;
   tube(body,plated,Math.sin(a)*.55,.24,Math.cos(a)*.55,.25,.028,a);
   plate(body,gunmetal,Math.sin(a)*.62,.18,Math.cos(a)*.62,.10,.07,.13,.014,0,a);
  }
 }else if(kind==='H'){
  // Red twin prongs and raised silver middle shield, with the classic central cannon.
  for(const s of [-1,1]){
   rail(body,red,s*.44,.577,-.34,.30);
   plate(body,plated,s*.44,.473,-.70,.32,.065,.16,.019);
   vent(body,gunmetal,s*.43,.553,.34,3,.070,.038);
   plate(body,seam,s*.70,.31,.16,.018,.18,.38,.008);
   rivetPairs(body,s*.28,s*.53,.59,.25);
  }
  plate(body,white,0,.675,-.23,.29,.040,.62,.02,0,0,-.06);
  plate(body,gunmetal,0,.675,.20,.34,.025,.15,.012);
  plate(turret,plated,0,.18,-.13,.25,.03,.16,.010);
  vent(body,gunmetal,0,.662,.34,5,.078,.048);
  for(const s of [-1,1])plate(body,seam,s*.654,.30,-.30,.016,.16,.36,.008);
 }else if(kind==='M'){
  // Two blue armored ram pods with high contrast silver shoulders.
  for(const s of [-1,1]){
   plate(body,blue,s*.47,.578,-.73,.39,.10,.18,.023);
   rail(body,plated,s*.46,.60,-.20,.40);
   vent(body,plated,s*.49,.60,.34,4,.065,.040);
   plate(body,gunmetal,s*.685,.31,.38,.017,.18,.48,.008);
   for(let i=0;i<2;i++)rivet(body,plated,s*.50,.60,.04+i*.40,.018);
  }
  plate(turret,plated,0,.38,.20,.32,.032,.20,.012);
  plate(turret,gunmetal,0,.30,-.26,.18,.10,.12,.016);
  vent(body,gunmetal,0,.44,.37,4,.054,.025);
  for(const s of [-1,1]){
   plate(body,carbon,s*.47,.245,-.832,.31,.095,.045,.010);
   plate(body,plated,s*.47,.335,-.825,.29,.045,.039,.009);
   rivetPairs(body,s*.36,s*.56,.577,-.58,.014);
  }
 }else if(kind==='D'){
  // Massive low-slung gold armor, raised central steel ramp, heavy black side tracks.
  for(const s of [-1,1]){
   plate(body,ochre,s*.58,.565,.01,.32,.07,.84,.023);
   rail(body,plated,s*.54,.54,-.40,.28);
   vent(body,gunmetal,s*.44,.690,.35,4,.060,.039);
   for(let i=0;i<4;i++)
    plate(body,carbon,s*.687,.20,-.55+i*.32,.038,.12,.18,.009);
   rivet(body,plated,s*.51,.57,.53);
  }
  plate(body,plated,0,.467,-.62,.49,.040,.41,.018);
  for(const s of [-1,1])rail(turret,ochre,s*.24,.410,.05,.19);
  vent(turret,gunmetal,0,.436,.22,4,.080,.045);
  plate(turret,plated,0,.245,-.42,.25,.10,.27,.017);
  for(const s of [-1,1]){
   plate(body,seam,s*.35,.675,.39,.12,.025,.35,.011);
   for(let j=0;j<3;j++)rail(body,plated,s*.35,.699,.29+j*.085,.105);
  }
 }else if(kind==='O'){
  // Original rounded black hover skirt and green back-mounted circular propeller.
  // The fan is vertical: circles lie in XY plane at the rear of the gun housing.
  const outerFanRing=add(turret,new THREE.TorusGeometry(.306,.019,8,48),plated,0,.51,.355);
  outerFanRing.name='O-fan-outer-ring';
  const innerFanRing=add(turret,new THREE.TorusGeometry(.246,.017,8,48),green,0,.51,.348);
  innerFanRing.name='O-fan-inner-ring';
  const fanRotor=new THREE.Group();fanRotor.name='O-fan-rotor';fanRotor.position.set(0,.51,.362);turret.add(fanRotor);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5;
   const blade=plate(fanRotor,gunmetal,Math.cos(a)*.14,Math.sin(a)*.14,0,.16,.045,.018,.008);
   blade.rotation.z=a+.55;
  }
  add(fanRotor,new THREE.CylinderGeometry(.05,.05,.045,18),plated,0,0,.018,0,0,Math.PI/2);
  for(const s of [-1,1]){
   plate(body,white,s*.40,.725,-.14,.20,.037,.34,.020,0,s*.20);
   vent(body,gunmetal,s*.38,.734,.29,3,.050,.02);
  }
  ring(body,plated,0,.445,0,.65,.021);
  plate(turret,green,0,.30,-.30,.39,.145,.36,.036);
  plate(turret,plated,0,.288,-.40,.19,.045,.24,.011);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   plate(body,plated,Math.sin(a)*.59,.346,Math.cos(a)*.66,.14,.048,.035,.008,0,a);
  }
 }else if(kind==='R'){
  // Blue-and-white racing craft with the broad horizontal rear spoiler.
  for(const s of [-1,1]){
   rail(body,plated,s*.43,.72,-.24,.25);
   plate(body,white,s*.43,.51,-.57,.30,.070,.29,.018,0,s*.08);
   vent(body,gunmetal,s*.555,.58,.30,3,.075,.034);
   plate(body,blue,s*.32,.91,.43,.14,.070,.28,.02);
   rivet(body,plated,s*.50,.70,.21,.012);
  }
  plate(turret,cyan,0,.358,-.12,.32,.020,.30,.009);
  plate(turret,gunmetal,0,.240,-.30,.34,.022,.15,.01);
  rail(body,plated,0,1.060,.44,1.02);
  for(const s of [-1,1]){
   plate(body,plated,s*.485,1.04,.45,.065,.08,.26,.019);
   plate(body,gunmetal,s*.50,.65,.20,.12,.055,.34,.012);
   for(let j=0;j<3;j++)rail(body,plated,s*.50,.685,.12+j*.08,.105);
  }
 }else if(kind==='S'){
  // Double black guns are real independently visible barrels. No third barrel.
  for(const s of [-1,1]){
   plate(body,red,s*.39,.585,-.35,.33,.066,.47,.021);
   plate(body,plated,s*.60,.375,.25,.035,.038,.57,.015);
   plate(body,gunmetal,s*.585,.39,-.10,.28,.036,.14,.012);
   vent(body,gunmetal,s*.36,.584,.33,3,.070,.035);
   rivet(body,silver,s*.38,.626,.40,.016);
   rail(turret,gunmetal,s*.31,.39,-.12,.27);
  }
  plate(turret,white,0,.57,.37,.22,.043,.39,.015,0,0,-.16);
  plate(turret,red,0,.34,-.05,.44,.036,.22,.017);
  for(const s of [-1,1])for(const z of [.02,.52]){
   const band=add(body,new THREE.TorusGeometry(.179,.012,6,24),gunmetal,s*.59,.34,z);
   band.name='S-side-power-cylinder-collar';
  }
 }
}
