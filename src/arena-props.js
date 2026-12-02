import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Self-authored recognizable objects, built to the current collision envelope.
// Shape detail does not add obstacles, change height, or change ray rules.
const material=(color,roughness=.54,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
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
 const g=rootFor(o,'lamp'),r=o.r,h=o.height;
 const base=material(0x464b4f,.48,.65),trim=material(0x9b9f9e,.3,.78);
 const enamel=material(0x56787d,.38,.28),inside=material(0xf1dfb8,.55,.06);
 const warm=new THREE.MeshStandardMaterial({color:0xffd6a0,emissive:0xffd6a0,emissiveIntensity:.65,roughness:.55});
 // Wide, weighted foot remains at the exact collision radius. A separate
 // curved bell shade, support and inset bulb replace the tiny cylinder.
 lathe(g,base,[[0,0],[r*.94,0],[r,.04*h],[r*.98,.12*h],[r*.90,.18*h],[r*.71,.21*h],[0,.21*h]]);
 ring(g,trim,r*.94,Math.min(.035*h,.022*r),.12*h);
 lathe(g,trim,[[0,.18*h],[r*.085,.18*h],[r*.075,.64*h],[r*.12,.70*h],[0,.70*h]]);
 const shadeProfile=[[r*.57,.43*h],[r*.56,.47*h],[r*.48,.70*h],[r*.34,.87*h],[r*.16,.97*h],[r*.075,h],[0,h]];
 const shade=lathe(g,enamel,shadeProfile);shade.material.side=THREE.DoubleSide;
 const liner=lathe(g,inside,[[r*.55,.44*h],[r*.46,.70*h],[r*.32,.86*h],[r*.14,.96*h],[0,.97*h]]);liner.material.side=THREE.DoubleSide;
 ring(g,trim,r*.56,Math.min(.015*r,.026*h),.45*h);
 add(g,new THREE.SphereGeometry(Math.min(r*.12,h*.15),24,16),warm,0,.56*h,0);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;add(g,new THREE.CylinderGeometry(r*.018,r*.018,h*.025,12),trim,Math.cos(a)*r*.79,.21*h,Math.sin(a)*r*.79);
 }
 return g;
}
export function createPencilVisual(o){
 const g=rootFor(o,'pencil'),w=o.x2-o.x1,d=o.z2-o.z1,h=o.height;
 const lacquer=material(0xe7b348,.39,.12),edge=material(0xa86b24,.49,.1);
 const wood=material(0xc4a27b,.79),lead=material(0x323438,.7);
 const metal=material(0xb8bfc3,.29,.76),metalDark=material(0x626b73,.38,.65),rubber=material(0xb76c76,.87);
 // Chamfered, actual cross-section, not a rectangular box with flat stripes.
 // Preserve a broad body and exact obstacle envelope; only the extreme end
 // is beveled, to avoid inventing a large invisible collision gap.
 const polygon=[[-d*.5,h*.19],[-d*.36,0],[d*.36,0],[d*.5,h*.19],[d*.5,h*.81],[d*.36,h],[-d*.36,h],[-d*.5,h*.81]];
 function section(x1,x2,mat,scale1=1,scale2=1){
  const pts=[],ids=[];
  for(const [x,s] of [[x1,scale1],[x2,scale2]])for(const [z,y] of polygon)pts.push(x,h*.5+(y-h*.5)*s,z*s);
  for(let i=0;i<8;i++){const j=(i+1)%8;ids.push(i,j,8+j,i,8+j,8+i);}
  for(let i=1;i<7;i++)ids.push(0,i+1,i,8,8+i,8+i+1);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(ids);
  const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();return add(g,flat,mat);
 }
 section(-w*.5,-w*.41,wood,.72,1);
 section(-w*.41,w*.28,lacquer);
 section(w*.28,w*.39,metal);
 section(w*.39,w*.5,rubber,1,.93);
 // Graphite core is a small centered cap on the cut wooden tip.
 box(g,lead,w*.009,h*.24,d*.22,-w*.495,h*.5,0,.02);
 for(let i=0;i<5;i++)section(w*(.29+i*.018),w*(.295+i*.018),metalDark,1.001,1.001);
 for(const s of [-1,1])box(g,edge,w*.58,h*.035,d*.008,-w*.04,h*.69,s*d*.495,.01);
 return g;
}
export function createChipVisual(o){
 const g=rootFor(o,'chip'),w=o.x2-o.x1,d=o.z2-o.z1,h=o.height;
 const substrate=material(0x273841,.7),body=material(0x20262b,.62,.13);
 const ceramic=material(0x363e42,.52,.16),pin=material(0xc0a678,.32,.8);
 const mark=material(0x94a3a1,.68,.15);
 box(g,substrate,w*.98,h*.11,d*.98,0,h*.055,0,.16);
 box(g,body,w*.84,h*.79,d*.84,0,h*.505,0,Math.min(h*.10,.4));
 box(g,ceramic,w*.72,h*.10,d*.72,0,h*.95,0,.10);
 // Gull-wing leads as real, bent extrusions. Four instanced strips share a
 // geometry/material; pins sit inside the authoritative footprint.
 const leads=[];
 const s=new THREE.Shape();
 s.moveTo(-.5,.74);s.lineTo(-.12,.74);s.lineTo(.24,.22);s.lineTo(.5,.22);s.lineTo(.5,.08);s.lineTo(.14,.08);s.lineTo(-.22,.60);s.lineTo(-.5,.60);s.closePath();
 const leadGeometry=new THREE.ExtrudeGeometry(s,{depth:1,steps:1,bevelEnabled:false});
 leadGeometry.translate(0,0,-.5);
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const span=axis==='x'?d:w,out=axis==='x'?w:d,count=axis==='x'?16:14;
  const m=new THREE.InstancedMesh(leadGeometry,pin,count);
  const temp=new THREE.Object3D();
  for(let i=0;i<count;i++){
   const u=span*(-.38+.76*i/(count-1));
   temp.position.set(axis==='x'?side*out*.447:u,0,axis==='x'?u:side*out*.447);
   temp.scale.set(out*.104,h,span*.027);
   temp.rotation.y=axis==='x'?(side>0?0:Math.PI):(side>0?-Math.PI/2:Math.PI/2);
   temp.updateMatrix();m.setMatrixAt(i,temp.matrix);
  }
  m.name='chip-gull-wing-leads';m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();g.add(m);leads.push(m);
 }
 // Pin-one marking, package lines and etched identification relief.
 add(g,new THREE.CylinderGeometry(Math.min(w,d)*.027,Math.min(w,d)*.027,h*.018,24),mark,-w*.29,h*.991,-d*.29);
 for(let i=0;i<5;i++)box(g,mark,w*(.39-i*.025),h*.013,d*.012,0,h*.994,d*(i-2)*.075,.01);
 return g;
}
export function createCapacitorVisual(o){
 const g=rootFor(o,'capacitor'),r=o.r,h=o.height;
 const sleeve=material(0x263944,.58,.16),aluminum=material(0xaab4b9,.34,.76),black=material(0x30343a,.72),stripe=material(0x8d9da0,.64);
 lathe(g,sleeve,[[0,0],[r*.94,0],[r,.06*h],[r,.88*h],[r*.95,.94*h],[0,.94*h]]);
 lathe(g,aluminum,[[0,.91*h],[r*.94,.91*h],[r*.94,.965*h],[r*.87,h],[0,h]]);
 ring(g,black,r*.91,Math.min(r*.014,h*.018),.08*h);
 ring(g,aluminum,r*.92,Math.min(r*.013,h*.015),.94*h);
 for(const a of [0,Math.PI/2]){
  const slot=box(g,black,r*1.34,h*.014,r*.035,0,h*.993,0,.004);slot.rotation.y=a;
 }
 // Polar stripe follows the cylindrical shell; no texture is stretched.
 const band=new THREE.CylinderGeometry(r*.999,r*.999,h*.69,12,1,true,.36,.35);
 add(g,band,stripe,0,h*.50,0);
 return g;
}
