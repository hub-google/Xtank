import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyMapFinish} from './map-materials.js';

// A miniature battlefield is a real place seen at toy scale, not a walled
// voxel arena. All scenery in this module is beyond the gameplay rectangle.
const THEMES=['desk','chess','circuit','seoul','railway'];
function roofGeometry(korean){
 const pos=[],uv=[],indices=[],n=24;
 // Cross-section of the roof, longitudinal x-axis. Korean eaves turn up,
 // while the railway roof has a gentle continuous barrel profile.
 for(let side=0;side<2;side++)for(let i=0;i<=n;i++){
  const t=i/n,z=t-.5,u=Math.abs(2*t-1);
  const y=korean?.5-.93*u+.15*u**5:.5-.85*u*u;
  pos.push((side-.5)*(korean?1-.13*(y+.5):1),y,z);uv.push(side,t);
 }
 for(let i=0;i<n;i++){const b=n+1+i;indices.push(i,b,i+1,b,b+1,i+1);}
 for(let side=0;side<2;side++){
  const start=side*(n+1),center=pos.length/3;pos.push(side-.5,-.5,0);uv.push(.5,0);
  for(let i=0;i<n;i++)indices.push(center,start+i,start+i+1);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 geo.computeVertexNormals();geo.computeBoundingBox();return geo;
}
function drapeGeometry(){
 const pos=[],uv=[],indices=[],n=36;
 for(let row=0;row<=8;row++)for(let i=0;i<=n;i++){
  const u=i/n,v=row/8,x=(u-.5)*(1-.15*Math.sin(v*Math.PI));
  pos.push(x,v-.5,.30*Math.cos(u*12*Math.PI)*(1-.27*Math.sin(v*Math.PI)));uv.push(u,v);
 }
 for(let j=0;j<8;j++)for(let i=0;i<n;i++){
  const a=j*(n+1)+i,b=a+n+1;indices.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function createArenaBackdrop(mapId,width,depth,{partition=mapId==='circuit'||mapId==='seoul'}={}){
 if(!THEMES.includes(mapId)||![width,depth].every(v=>Number.isFinite(v)&&v>0))throw Error('INVALID_BACKDROP_MAP');
 const root=new THREE.Group();root.name='noncolliding-exterior-scenery';root.userData={theme:mapId,collidable:false,art:'miniature-diorama-v2'};
 const scale=Math.min(width,depth)/300,geos=new Map(),mats=new Map(),batches=new Map();
 function geom(key){
  if(!geos.has(key)){
   const g=key==='round'?new RoundedBoxGeometry(1,1,1,3,.065):
    key==='cylinder'?new THREE.CylinderGeometry(.5,.5,1,32):
    key==='cone'?new THREE.CylinderGeometry(.26,.5,1,32):
    key==='sphere'?new THREE.SphereGeometry(.5,24,16):
    key==='torus'?new THREE.TorusGeometry(.39,.11,12,40):
    key==='curtain'?drapeGeometry():
    key==='k-roof'||key==='r-roof'?roofGeometry(key==='k-roof'):new THREE.BoxGeometry(1,1,1);
   geos.set(key,g);
  }return geos.get(key);
 }
 function material(key,color,kind,rough=.68,metal=0){
  if(!mats.has(key)){
   const m=new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,side:key==='roof'||key==='cloth'?THREE.DoubleSide:THREE.FrontSide});
   if(kind)applyMapFinish(m,kind,{repeatX:2,repeatY:2,bump:.035});
   mats.set(key,m);
  }return key;
 }
 const temp=new THREE.Object3D(),wall=new THREE.Object3D();
 let wallSide=0;
 const palette={
  plaster:material('plaster',0xd5c9b8,'plaster',.94),
  walnut:material('walnut',0x79543a,'wood',.38),
  oak:material('oak',0xb08b65,'wood',.52),
  dark:material('dark',0x343735,'paint',.78),
  metal:material('metal',0x9a9d99,'steel',.34,.65),
  cream:material('cream',0xe0d7bc,'ceramic',.45),
  glass:material('glass',0x94b6c6,'paint',.18,.22),
  cloth:material('cloth',0x928b70,'paint',.92),
  red:material('red',0x8a4538,'paint',.78),
  green:material('green',0x3d6650,'paint',.86),
  leaf:material('leaf',0x45654a,'paint',.91),
  leafLight:material('leafLight',0x7d895b,'paint',.91),
  trunk:material('trunk',0x654d36,'wood',.94),
  stone:material('stone',0xa8a49a,'stone',.93),
  roof:material('roof',mapId==='seoul'?0x485052:0x666d70,mapId==='seoul'?'tile':'steel',.64,.13),
  brick:material('brick',0x98725f,'stone',.94),
  pcb:material('pcb',0x385849,'pcb',.67),
  gold:material('gold',0xc2a373,'steel',.38,.65)
 };
 function add(shape,m,x,y,z,w,h,d,rx=0,ry=0,rz=0,tint=0xffffff){
  // Group curved/high-detail scenery by side, so the renderer can reject
  // whole batches behind the camera instead of submitting all four walls.
  // Cheap box scenery stays globally batched to avoid excess draw calls.
  const sector=partition&&shape!=='box'?wallSide:'all';
  const key=shape+'|'+m+'|'+sector;if(!batches.has(key))batches.set(key,[]);
  temp.position.set(x*scale,y*scale,z*scale);temp.scale.set(w*scale,h*scale,d*scale);temp.rotation.set(rx,ry,rz);temp.updateMatrix();
  batches.get(key).push([new THREE.Matrix4().multiplyMatrices(wall.matrix,temp.matrix),tint]);
 }
 const box=(m,x,y,z,w,h,d,tint)=>add('box',m,x,y,z,w,h,d,0,0,0,tint);
 const round=(m,x,y,z,w,h,d,tint)=>add('round',m,x,y,z,w,h,d,0,0,0,tint);
 const cyl=(m,x,y,z,w,h,d=w,rx=0,ry=0,rz=0)=>add('cylinder',m,x,y,z,w,h,d,rx,ry,rz);
 const sphere=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add('sphere',m,x,y,z,w,h,d,rx,ry,rz);
 function plant(x,z,s){
  add('cone',palette.cream,x,10*s,z,15*s,20*s,15*s,0,0,Math.PI);
  cyl(palette.trunk,x,35*s,z,2.4*s,32*s);
  for(let i=0;i<8;i++){const a=i*2.39996,r=(6+i%3*3)*s;
   sphere(i%2?palette.leaf:palette.leafLight,x+Math.cos(a)*r,(42+i%4*5)*s,z+Math.sin(a)*r,13*s,5*s,9*s,0,a,.35*Math.sin(a));}
 }
 function windowAt(x,span){
  const w=span*.42,h=88,z=-42;
  round(palette.walnut,x,82,z,w+5,h+5,3);
  box(palette.glass,x,82,z+2,w,h,1);
  // A soft sky reflection is split across just four large panes.
  for(let i of [-1,1])for(let j of [-1,1])
   box(palette.glass,x+i*w*.25,82+j*h*.25,z+2.8,w*.47,h*.46,.4,(i===j)?0xdde9eb:0xb3c4c5);
  box(palette.cream,x,82,z+3,w,2,2);box(palette.cream,x,82,z+3,2,h,2);
  round(palette.oak,x,36,z+5,w+12,3,12);
  for(const sign of [-1,1])add('curtain',palette.cloth,x+sign*w*.48,84,z+6,w*.27,108,8);
  cyl(palette.metal,x,139,z+5,2,w+30,2,0,0,Math.PI/2);
 }
 function bookshelf(x,z,w,h){
  round(palette.walnut,x,h*.5,z,w,h,15);
  box(palette.dark,x,h*.5,z+7.6,w*.91,h*.91,1);
  for(let shelf=0;shelf<3;shelf++){
   const y=h*(.06+shelf*.29);box(palette.oak,x,y,z+11,w*.95,2,9);
   let cursor=x-w*.41;
   for(let j=0;j<8;j++){
    const bw=w*(.072+.008*(j%3)),bh=h*(.16+.022*((j*3+shelf)%4));
    const key=[palette.red,palette.green,palette.cream,palette.cloth,palette.oak][(j+shelf)%5];
    round(key,cursor+bw/2,y+bh/2+1,z+11,bw,bh,7.8);
    box(palette.gold,cursor+bw/2,y+bh*.19,z+15.1,bw*.78,.65,.25);
    cursor+=bw+w*.012;
   }
  }
 }
 function deskScene(span,side){
  if(side===0){windowAt(span*.50,span);plant(span*.12,-25,1.1);bookshelf(span*.83,-32,span*.20,80);}
  if(side===1){bookshelf(span*.32,-30,span*.49,125);plant(span*.78,-26,1.5);}
  if(side===2){
   round(palette.walnut,span*.42,48,-28,span*.59,94,18);
   for(let k=0;k<3;k++){const y=19+k*28;round(palette.oak,span*.42,y,-17,span*.54,24,4);cyl(palette.metal,span*.42,y,-14,4,1,4,Math.PI/2);}
   plant(span*.83,-27,1.35);
  }
  if(side===3){windowAt(span*.60,span);bookshelf(span*.16,-31,span*.24,93);}
 }
 function chessScene(span,side){
  const x=span*(side%2?.44:.55);
  if(side===0||side===2){
   // An actual chess-club wall, with broad timber frame and a cloth banner.
   round(palette.walnut,x,76,-41,span*.68,102,4);
   add('curtain',palette.cloth,x,76,-37,span*.59,90,3,0,0,0,0x9c6657);
   const board=span*.25,cell=board/8;
   round(palette.walnut,x,72,-34,board+7,board+7,2);
   for(let i=0;i<8;i++)for(let j=0;j<8;j++)box((i+j)%2?palette.walnut:palette.cream,x+(i-3.5)*cell,72+(j-3.5)*cell,-32,cell,cell,.4);
  }else{bookshelf(x,-32,span*.46,110);plant(span*.81,-26,1.3);}
  for(const u of [span*.10,span*.91]){
   cyl(palette.walnut,u,63,-32,9,124);
   cyl(palette.oak,u,6,-32,14,12);cyl(palette.oak,u,125,-32,14,6);
  }
 }
 function circuitScene(span,side){
  // Large-scale PC chassis, vents, cables and a real circular cooling fan.
  const x=span*(side%2?.37:.63),z=-33;
  round(palette.metal,x,65,z,span*.54,124,12);
  round(palette.dark,x,65,z+7,span*.48,111,4);
  if(side%2===0){
   const r=Math.min(span*.15,46);
   add('torus',palette.metal,x,78,z+12,r*2,r*2,5);
   cyl(palette.dark,x,78,z+12,r*1.65,2,r*1.65,Math.PI/2);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;
    sphere(palette.metal,x+Math.cos(a)*r*.46,78+Math.sin(a)*r*.46,z+14,r*.86,r*.25,2,0,0,a+.45);}
   cyl(palette.metal,x,78,z+16,r*.38,6,r*.38,Math.PI/2);
   // Visible fastener collars and an inset fan hub; use the existing cylinder,
   // torus and material batches. All positions remain outside the arena.
   cyl(palette.dark,x,78,z+19,r*.22,1.4,r*.22,Math.PI/2);
   for(const dx of [-1,1])for(const dy of [-1,1]){
    const u=x+dx*r*.91,v=78+dy*r*.91;
    cyl(palette.metal,u,v,z+11,r*.095,1.6,r*.095,Math.PI/2);
    box(palette.dark,u,v,z+12,r*.062,r*.012,.25);
   }
  }else{
   for(let k=0;k<10;k++){
    round(palette.metal,x,34+k*7,z+10,span*.39,1.6,2);
    box(palette.dark,x,32.4+k*7,z+11,span*.37,.75,.30);
   }
  }
  for(let k=0;k<3;k++){
   const u=span*(.08+k*.057);
   cyl(k===1?palette.red:palette.dark,u,56,-22,4,104,4,0,0,(k-1)*.14);
   add('torus',k===1?palette.red:palette.dark,u,110,-22,16,16,4);
  }
  round(palette.pcb,span*.84,39,-25,span*.15,74,5);
  for(let k=0;k<5;k++)round(palette.gold,span*.84,15+k*10,-21,span*.11,2,2);
 }
 function tree(x,z,s){
  cyl(palette.trunk,x,10*s,z,2.4*s,20*s);
  for(let i=0;i<5;i++){const a=i*2.4;sphere(i%2?palette.leaf:palette.leafLight,x+Math.sin(a)*5*s,(19+i%3*4)*s,z+Math.cos(a)*5*s,18*s,13*s,16*s);}
 }
 function palace(x,z,w,h){
  box(palette.stone,x,1.5,z,w*1.06,3,22);
  box(palette.plaster,x,h*.50+3,z,w*.94,h,19);
  for(let i=0;i<5;i++){const u=x+w*(i-2)*.19;
   box(palette.dark,u,h*.53+3,z+10,w*.13,h*.72,.5);
   cyl(palette.red,u-w*.075,h*.55+3,z+11,1.9,h*.9);
   for(let j=-1;j<=1;j++)box(palette.green,u+j*w*.035,h*.53+3,z+10.4,.5,h*.66,.25);
  }
  box(palette.green,x,h+2.7,z,w,1.6,21);
  add('k-roof',palette.roof,x,h+6.3,z,w*1.13,8,29);
  cyl(palette.roof,x,h+10.1,z,1.5,w*.84,1.5,0,0,Math.PI/2);
 }
 function seoulScene(span,side){
  // Distant terrain and asymmetric pavilions; no wall of duplicated palaces.
  for(let i=0;i<4;i++){
   const u=span*(i+.5)/4;
   sphere(i%2?palette.leaf:palette.leafLight,u,2,-100-i%2*12,span*.37,60+i%3*14,45);
  }
  if(side===0||side===2){palace(span*.43,-37,span*.34,17);palace(span*.80,-52,span*.18,12);}
  else{box(palette.stone,span*.48,4,-30,span*.65,8,4);add('k-roof',palette.roof,span*.48,9,-30,span*.66,3,7);}
  for(const u of [span*.09,span*.19,span*.68,span*.90])tree(u,-23-(u%3)*5,.9+u%2*.14);
 }
 function railwayScene(span,side){
  const x=span*(side%2?.58:.42),w=span*.53,z=-39;
  box(palette.brick,x,16,z,w,32,27);
  add('r-roof',palette.roof,x,34,z,w+5,8,31);
  for(let k=0;k<3;k++){
   const u=x+w*(k-1)*.30;
   round(palette.dark,u,10,z+14,w*.24,19,1.5);
   for(let j=0;j<6;j++)box(palette.metal,u,3+j*2.5,z+15,w*.22,.35,.3);
   box(palette.stone,u,23,z+14,w*.25,1.5,1.5);
  }
  // Water tower and signal, separated from the low brick shed.
  const u=span*(side%2?.13:.85);
  for(const i of [-1,1])cyl(palette.metal,u+i*4,13,-25,1.5,26,1.5,0,0,i*.12);
  cyl(palette.metal,u,31,-25,17,12);sphere(palette.roof,u,37,-25,17,5,17);
  cyl(palette.dark,u+17,9,-24,1.3,18);
  round(palette.dark,u+17,19,-24,4,8,4);sphere(palette.red,u+17,20,-21.8,2.1,2.1,.8);
 }
 for(let side=0;side<4;side++){
  wallSide=side;
  const span=(side%2?depth:width)/scale;
  const margin=12*scale;
  wall.position.set(...[[0,0,-margin],[width+margin,0,0],[width,0,depth+margin],[-margin,0,depth]][side]);
  wall.rotation.set(0,-side*Math.PI/2,0);wall.updateMatrix();
  if(side===2)wall.rotation.y=Math.PI,wall.updateMatrix();
  if(mapId==='desk'||mapId==='chess'||mapId==='circuit'){
   // The tabletop ends in a real beveled apron, with the room far behind it.
   box(mapId==='circuit'?palette.dark:palette.walnut,span/2,-2,-2,span,5,4);
   box(mapId==='circuit'?palette.dark:palette.plaster,span/2,76,-48,span+30,160,3);
   box(mapId==='circuit'?palette.metal:palette.walnut,span/2,4,-44,span+10,8,3);
   if(mapId==='desk')deskScene(span,side);else if(mapId==='chess')chessScene(span,side);else circuitScene(span,side);
  }else if(mapId==='seoul')seoulScene(span,side);else railwayScene(span,side);
 }
 // Respect the existing circuit scene's 30-batch budget. If spatial
 // partitioning produces more buckets, consolidate the cheapest splits
 // first (triangles per additional draw call). No instance is discarded.
 if(partition&&mapId==='circuit'&&batches.size>30){
  const groups=new Map();
  for(const [key,list] of batches){
   const [shape,m,sector]=key.split('|');if(sector==='all')continue;
   const base=shape+'|'+m;if(!groups.has(base))groups.set(base,[]);
   groups.get(base).push({key,list,shape});
  }
  const candidates=[...groups].filter(([,parts])=>parts.length>1).map(([key,parts])=>{
   const g=geom(parts[0].shape),tri=(g.index?.count??g.attributes.position.count)/3;
   return {key,parts,cost:tri*parts.reduce((n,p)=>n+p.list.length,0)/(parts.length-1)};
  }).sort((a,b)=>a.cost-b.cost);
  for(const {key,parts} of candidates){
   if(batches.size<=30)break;
   for(const p of parts)batches.delete(p.key);
   batches.set(key+'|all',parts.flatMap(p=>p.list));
  }
 }
 for(const [key,instances] of batches){
  const [shape,m,sector]=key.split('|'),mesh=new THREE.InstancedMesh(geom(shape),mats.get(m),instances.length);
  mesh.name='scenery-'+shape+'-'+m+(sector==='all'?'':'-side-'+sector);
  instances.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(tint));});
  mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 }
 for(const [key,m] of mats)if(![...batches.keys()].some(k=>k.split('|')[1]===key)){m.map?.dispose();m.bumpMap?.dispose();m.dispose();}
 return root;
}
