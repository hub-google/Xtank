import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {applyMapFinish} from './map-materials.js';
import {isClassicMap} from './classic-maps.js';
import {classicSolidLayers,hasSteppedRoof,railwayArmorProfile,hasContinuousRoof,continuousRoofRings} from './classic-map-volumes.js';
const mat=(color,roughness=.72,metalness=.04)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function mesh(group,geometry,material,x,y,z,shadow=true){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=shadow;group.add(m);return m;
}
const box=(g,m,w,h,d,x,y,z,shadow=true)=>mesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z,shadow);
function pitchedRoof(){
 // Unit hipped roof; triangular ends and trapezoid sides, fully outside play.
 const p=[-.5,-.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,-.5,.5,-.30,.5,0,.30,.5,0];
 const idx=[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0,0,1,2,0,2,3];
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(idx);
 const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();return flat;
}
function batches(group,entries,palette,roofIndex=-1,flat=false){
 const temp=new THREE.Object3D();
 palette.forEach((material,i)=>{
  const list=entries.filter(e=>e[0]===i);if(!list.length){material.dispose();return;}
  const geometry=flat?new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,.5,0):i===roofIndex?pitchedRoof():new THREE.BoxGeometry(1,1,1);
  const inst=new THREE.InstancedMesh(geometry,material,list.length);
  list.forEach(([,x,y,z,w,h,d],j)=>{temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();inst.setMatrixAt(j,temp.matrix);});
  inst.castShadow=false;inst.receiveShadow=true;inst.computeBoundingBox();inst.computeBoundingSphere();group.add(inst);
 });
}
// The solid roof uses exactly the same cross-sections as projectile collision.
export function createContinuousRoofGeometry(o){
 const rings=continuousRoofRings(o),pos=[],uv=[];
 const corners=r=>[[-r.w/2,r.y,-r.d/2],[-r.w/2,r.y,r.d/2],[r.w/2,r.y,r.d/2],[r.w/2,r.y,-r.d/2]];
 const tri=(points,tex)=>{for(let i=0;i<3;i++){pos.push(...points[i]);uv.push(...tex[i]);}};
 let v=0;
 for(let k=1;k<rings.length;k++){
  const a=corners(rings[k-1]),b=corners(rings[k]);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   // World-space tile course scale is continuous between rings.
   const u=(p)=>((i%2===0?p[2]:p[0])/3);
   const va=(p)=>[u(p),p[1]/1.8];
   tri([a[i],a[j],b[j]],[va(a[i]),va(a[j]),va(b[j])]);
   tri([a[i],b[j],b[i]],[va(a[i]),va(b[j]),va(b[i])]);
  }
 }
 const top=corners(rings.at(-1)),bottom=corners(rings[0]);
 for(const [ring,reverse] of [[top,false],[bottom,true]]){
  for(const ids of reverse?[[0,2,1],[0,3,2]]:[[0,1,2],[0,2,3]]){
   const pts=ids.map(i=>ring[i]);tri(pts,pts.map(p=>[p[0]/3,p[2]/3]));
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geo.computeBoundingBox();return geo;
}
export function createClassicObstacle(mapId,o,sharedRailwayMaterial=null){
 if(!isClassicMap(mapId)||o.type!=='box')throw Error('INVALID_CLASSIC_OBSTACLE');
 const g=new THREE.Group(),w=o.x2-o.x1,d=o.z2-o.z1,h=o.height;
 g.name=o.name;g.position.set((o.x1+o.x2)/2,0,(o.z1+o.z2)/2);
 g.userData.collidable=true;g.userData.obstacleName=o.name;
 if(mapId==='railway')return railwayArmor(g,o,sharedRailwayMaterial);
 // All solid layers are shared with the authoritative projectile geometry.
 // Fine panels are surface markings (planes), never detached solid props.
 const seoul=mapId==='seoul',wall=o.style==='wall',hall=o.style==='hall',gate=o.style==='gate',locomotive=o.style==='locomotive',coach=o.style==='coach',freight=o.style==='freight',wagon=['wagon','locomotive','coach','freight'].includes(o.style);
 const lower=mat(seoul?0x8d877a:0x333b40),body=mat(seoul?(wall?0xb9b0a0:0xd2b788):locomotive?0x284953:coach?0x315a74:freight?0x914c35:wagon?0x466b64:0x9d8f74,.72,seoul?.03:.32);
 const top=mat(seoul?(wall?0x6b6557:0x33474c):wagon?0x556268:0x756c5b,.52,seoul?.05:.42);
 const trim=mat(seoul?0x9d4932:0xcab585,.64,.16),windowMat=mat(seoul?0x2b5148:0x233948,.45,.15);
 const highlight=mat(seoul?0x82928a:0x8e9b9e,.54,.25),dark=mat(seoul?0x41463d:0x263139,.75,.12);
 const dancheong=seoul&&(hall||gate)?[mat(0x325c54),trim,mat(0xc7a45e),mat(0x40546a)]:[];
 const layers=classicSolidLayers(o),base=layers[0].y1,wallTop=layers[1].y1,roof=h-wallTop,stepped=hasSteppedRoof(o),markings=new Map();
 const continuous=seoul&&hasContinuousRoof(o),ridge=continuous?continuousRoofRings(o).at(-1):layers.at(-1);
 applyMapFinish(lower,seoul?'stone':'steel',{repeatX:4,repeatY:2,bump:.06});
 applyMapFinish(body,seoul?(wall?'stone':'paint'):'steel',{repeatX:4,repeatY:2,bump:.045});
 applyMapFinish(top,seoul?'tile':'steel',{repeatX:3,repeatY:2,bump:.07});
 applyMapFinish(trim,seoul?'wood':'steel',{repeatX:2,repeatY:1,bump:.025});
 function mark(material,x,y,z,width,height,rx,ry){
  if(!markings.has(material))markings.set(material,[]);
  markings.get(material).push({x,y,z,width,height,rx,ry});
 }
 for(const layer of layers){
  if(continuous&&layer.kind==='roof')continue;
  const material=layer.kind==='base'?lower:layer.kind==='body'?body:top;
  const part=box(g,material,layer.w,layer.y1-layer.y0,layer.d,0,(layer.y0+layer.y1)/2,0);
  part.name='solid-'+layer.kind;part.userData.solidLayer=true;
 }
 if(continuous){
  const roofMesh=mesh(g,createContinuousRoofGeometry(o),top,0,0,0);
  roofMesh.name='solid-continuous-roof';roofMesh.userData.continuousRoof=true;
  // Texture repeats are already expressed in world-space roof UVs.
  top.map.repeat.set(1,1);top.bumpMap.repeat.set(1,1);
 }
 function face(axis,sign,offset,y,ww,hh,material,layer=0){
  // Nested inlays must not be coplanar (otherwise windows flicker).
  if(stepped){const lo=Math.max(0,y-hh/2),hi=Math.min(wallTop,y+hh/2);if(hi<=lo)return;y=(lo+hi)/2;hh=hi-lo;}
  const gap=.0015+layer*.0014,isZ=axis==='z';
  mark(material,isZ?offset:sign*(w/2+gap),y,isZ?sign*(d/2+gap):offset,ww,hh,0,isZ?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2));
 }
 for(const axis of ['x','z'])for(const sign of [-1,1]){
  const span=axis==='z'?w:d;
  face(axis,sign,0,base+.06*h,span*.98,.07*h,trim);
  face(axis,sign,0,h-roof-.055*h,span*.98,.085*h,trim);
  if(seoul&&(hall||gate)){
   // Raised stone platform and multicolour dancheong bands. These are
   // inlays on a solid surface, not hollow gates or pass-through steps.
   for(let k=0;k<5;k++)face(axis,sign,0,base*(.12+k*.17),span*.98,base*.045,highlight,k%2);
   const bands=[0x325c54,0x9d4932,0xc7a45e,0x40546a];
   bands.forEach((c,k)=>face(axis,sign,0,h-roof-h*.015-k*h*.026,span*.98,h*.019,dancheong[k],1));
   if(hall){
    face(axis,sign,0,h*.90,span*.68,h*.035,highlight,1);
    face(axis,sign,0,h*.84,span*.88,h*.029,dark,1);
   }
  }
  const n=Math.max(2,Math.round(span/(seoul?7:coach?6:locomotive?9:5)));
  for(let j=0;j<n;j++){
   const x=span*((j+.5)/n-.5),panelW=span/n*.55;
   if(wall){
    face(axis,sign,x,h*.48,panelW,h*.43,lower);
    for(let row=0;row<4;row++)face(axis,sign,x,h*(.33+row*.10),panelW*.96,.012*h,dark,1);
   }else if(seoul){
    // Painted pillars, dancheong lintels and wooden lattice panels.
    face(axis,sign,x,h*.56,panelW,h*.36,trim);
    face(axis,sign,x,h*.56,panelW*.78,h*.28,windowMat,1);
    // Baked relief-like dark jamb and sill using existing inlay materials.
    face(axis,sign,x-panelW*.38,h*.56,panelW*.055,h*.29,dark,2);
    face(axis,sign,x,h*.414,panelW*.86,h*.019,dark,2);
    face(axis,sign,x,h*.708,panelW*.86,h*.012,highlight,2);
    for(let k=-2;k<=2;k++)face(axis,sign,x+k*panelW*.13,h*.56,panelW*.025,h*.28,highlight,2);
    for(let k=-1;k<=1;k++)face(axis,sign,x,h*.56+k*h*.075,panelW*.78,h*.012,highlight,3);
    face(axis,sign,x,h*.81,panelW*.85,h*.035,highlight);
    // Individually inset timber joints and painted brackets; all geometry is
    // flush within the authoritative facade, using the same material batches.
    for(const edge of [-1,1]){
     face(axis,sign,x+edge*panelW*.48,h*.56,panelW*.045,h*.37,dark,2);
     face(axis,sign,x+edge*panelW*.39,h*.765,panelW*.15,h*.032,trim,2);
     face(axis,sign,x+edge*panelW*.39,h*.795,panelW*.085,h*.025,highlight,3);
    }
   }else if(wagon){
    // Distinct train-car bodies rather than repeated generic boxes.
    if(coach||locomotive){
     face(axis,sign,x,h*.62,panelW*.97,h*.25,dark,1);
     face(axis,sign,x,h*.62,panelW*.79,h*.19,windowMat,2);
     face(axis,sign,x,h*.62,panelW*.035,h*.19,highlight,3);
     face(axis,sign,x,h*.69,panelW*.70,h*.024,highlight,3);
    }
    if(locomotive&&axis==='z'){
     face(axis,sign,x,h*.36,panelW*.7,h*.08,highlight,1);
     for(let k=-2;k<=2;k++)face(axis,sign,x,h*.47+k*h*.018,panelW*.69,h*.008,dark,2);
    }
    // Freight-car ribs, inset loading doors and lower steel chassis.
    if(!coach&&!locomotive){
     face(axis,sign,x,h*.53,panelW*.98,h*.42,dark);
     face(axis,sign,x,h*.53,panelW*.83,h*.38,body,1);
     face(axis,sign,x+panelW*.35,h*.53,panelW*.045,h*.38,highlight,2);
    }
    if(coach||locomotive)face(axis,sign,x,h*.40,panelW*.95,h*.045,trim,1);
    face(axis,sign,x,h*.30,panelW,h*.045,lower);
   }else{
    face(axis,sign,x,h*.55,panelW,h*.38,trim);
    face(axis,sign,x,h*.56,panelW*.76,h*.24,windowMat,1);
    face(axis,sign,x,h*.56,panelW*.025,h*.24,highlight,2);
    face(axis,sign,x,h*.44,panelW*.76,h*.018,highlight,2);
   }
  }
 }
 // Wheels, hubs and chassis are painted on the solid rolling-stock envelope:
 // no detached geometry or phantom walkable undercarriage.
 if(wagon)for(const sign of [-1,1]){
  const wheelY=h*.13,diam=Math.min(h*.22,d*.10);
  for(const z of [-d*.34,-d*.24,d*.24,d*.34]){
   const x=sign*(w/2+.0043);
   // Eight thin rectangular chords create round wheel markings in the same
   // instanced plane batch (no extra solid volume).
   for(let k=0;k<12;k++){
    const v=(k+.5)/6-1,chord=diam*Math.sqrt(1-v*v);
    mark(dark,x,wheelY+v*diam/2,z,chord,diam/12,0,sign>0?Math.PI/2:-Math.PI/2);
   }
   mark(highlight,sign*(w/2+.0057),wheelY,z,diam*.28,diam*.28,0,sign>0?Math.PI/2:-Math.PI/2);
  }
 }
 // Distinct roof materials: ceramic tile courses versus steel seams.
 // All detailing is a surface inlay, not an unregistered solid.
 const roofMark=(m,x,z,ww,dd,layer=0)=>mark(m,x,h+.0015+layer*.0014,z,ww,dd,-Math.PI/2,0);
 if(continuous){
  // The continuous tiled surfaces already carry their detail. Retain only a
  // thin ridge cap on the actual top face (no floating old plateau markings).
  roofMark(highlight,0,0,ridge.w*.95,ridge.d*.95,0);
 }else if(seoul&&!wall){
  const rw=ridge.w,rd=ridge.d,n=Math.max(5,Math.round(rd/1.4)),tiles=Math.max(5,Math.round(rw/1.9));
  for(let j=0;j<n;j++){
   const z=rd*((j+.5)/n-.5);
   roofMark(dark,0,z,rw*.98,.10);
   for(let k=0;k<tiles;k++){
    const x=rw*((k+.5)/tiles-.5);
    roofMark(highlight,x,z,rw/tiles*.09,rd/n*.77,1);
   }
  }
  roofMark(highlight,0,0,rw*.98,Math.min(.44,rd*.9),2);
 }else{
  const rw=ridge.w,rd=ridge.d,n=Math.max(4,Math.round(rd/(wall?2:3.2)));
  for(let j=0;j<n;j++)roofMark(dark,0,rd*((j+.5)/n-.5),rw*.96,.12);
  if(!seoul){for(const sign of [-1,1])roofMark(highlight,sign*rw*.38,0,.14,rd*.96,1);}
 }
 // Surface markings are batched into a few draw calls per obstacle.
 const tmp=new THREE.Object3D();
 for(const [material,list] of markings){
  const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,list.length);
  list.forEach((v,i)=>{tmp.position.set(v.x,v.y,v.z);tmp.rotation.set(v.rx,v.ry,0);tmp.scale.set(v.width,v.height,1);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);});
  m.castShadow=false;m.receiveShadow=true;m.computeBoundingBox();m.computeBoundingSphere();g.add(m);
 }
 return g;
}
function railwayArmor(g,o,sharedSteel=null){
 const profile=railwayArmorProfile(o),{alongZ,length,points}=profile;
 const vertices=[],uvs=[],center=new THREE.Vector3(0,o.height*.45,0);
 const point=(p,end)=>new THREE.Vector3(alongZ?p[0]:end,p[1],alongZ?end:p[0]);
 // Triangulate each face separately: planar normals, real slopes, no stairs.
 // UV dimensions are measured in world units rather than stretching a single image.
 function face(vs,uv){
  const normal=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0]));
  const middle=vs.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(vs.length);
  const reverse=normal.dot(middle.sub(center))<0;
  for(let j=1;j<vs.length-1;j++)for(const k of reverse?[0,j+1,j]:[0,j,j+1]){
   vertices.push(vs[k].x,vs[k].y,vs[k].z);uvs.push(...uv[k]);
  }
 }
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[(i+1)%points.length],span=Math.hypot(q[0]-p[0],q[1]-p[1]);
  face([point(p,-length/2),point(p,length/2),point(q,length/2),point(q,-length/2)],[[0,0],[length/16,0],[length/16,span/16],[0,span/16]]);
 }
 for(const end of [-length/2,length/2])face(points.map(p=>point(p,end)),points.map(p=>[(p[0]-points[0][0])/16,p[1]/16]));
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();
 const steel=sharedSteel||applyMapFinish(mat(0x707c85,.77,.34),'armorplate',{bump:.13});
 const solid=mesh(g,geometry,steel,0,0,0);solid.name='railway-sloped-armor';solid.userData.railwayProfile=profile;
 return g;
}
// Combine static rail armour by four spatial quadrants: more cover need
// not mean one draw call and one HD material clone per obstacle. Collision
// continues to use each original authoritative box/profile independently.
export function createRailwayMazeVisual(obstacles){
 const root=new THREE.Group();root.name='railway-static-maze';root.userData.collidable=true;
 const shared=applyMapFinish(mat(0x707c85,.77,.34),'armorplate',{bump:.13});
 shared.vertexColors=true;
 const quadrants=new Map();
 for(const o of obstacles){
  const g=createClassicObstacle('railway',o,shared),solid=g.children[0];
  const geometry=solid.geometry;
  // Stable per-structure steel tones based on its authoritative height
  // and style. Symmetric counterparts remain identical, one shared material
  // and the same four draw batches; no new collision or geometry.
  const tones={freight:[.99,.83,.72],wagon:[.90,.94,.83],coach:[.82,.93,1],locomotive:[.72,.80,.91],station:[1,.96,.85]};
  const tint=tones[o.style]||[.92,.92,.92],count=geometry.getAttribute('position').count;
  const colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)colors.set(tint,i*3);
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.translate(g.position.x,0,g.position.z);
  const key=(g.position.x>=150?1:0)+(g.position.z>=150?2:0);
  if(!quadrants.has(key))quadrants.set(key,[]);
  quadrants.get(key).push(geometry);
 }
 for(const [key,geometries] of quadrants){
  const geo=mergeGeometries(geometries,false);
  if(!geo)throw Error('RAILWAY_GEOMETRY_BATCH_FAILED');
  geo.computeBoundingBox();geo.computeBoundingSphere();
  geometries.forEach(g=>g.dispose());
  const m=mesh(root,geo,shared,0,0,0);m.name='railway-maze-quadrant-'+key;
 }
 return root;
}
export function createClassicFloor(mapId,width,depth){
 const g=new THREE.Group();g.name='map-surface-'+mapId;g.userData.collidable=false;
 const entries=[];
 // Separate height bands for paving, markings, sleepers and steel rails.
 // Each is thinner than .01 world unit and therefore never a fake obstacle.
 const put=(i,x,z,w,d,layer=0)=>entries.push([i,x,.007+layer*.014,z,w,.008,d]);
 if(mapId==='seoul'){
  for(let x=3;x<width;x+=6)for(let z=3;z<depth;z+=6){
   const col=Math.floor(x/6),row=Math.floor(z/6),avenue=Math.abs(x-width/2)<12||Math.abs(z-depth/2)<12;
   // Break the diagonal 3-tile repetition with a deterministic spatial hash.
   const shade=((Math.imul(col+17,73856093)^Math.imul(row+31,19349663))>>>0)%3;
   put(avenue?2:shade,x,z,5.84,5.84);
  }
  // Framed courtyard squares and uninterrupted central stone avenues.
  for(const x of [width/2-13,width/2+13])put(3,x,depth/2,.48,depth-2,1);
  for(const z of [depth/2-13,depth/2+13])put(3,width/2,z,width-2,.48,2);
  for(const cx of [48,width-48])for(const cz of [48,depth-48]){
   for(const sign of [-1,1]){
    put(3,cx+sign*19,cz,.36,38,1);
    put(3,cx,cz+sign*19,38,.36,2);
   }
   for(let k=0;k<8;k++)put(3,cx-14+k*4,cz,1.2,1.2,1);
  }
 }else{
  // Ballasted track beds, sleepers and two rails occupy distinct layers.
  // The redesigned armour rows occupy x=52–66 / 84–100 and their
  // rotational mirrors. Lay the rails in the actual 18-unit clear lanes.
  for(const x of [width*.25,width*.75]){
   put(3,x,depth/2,17,depth-2);
   for(let z=3;z<depth-2;z+=3)put(0,x,z,15,.65,1);
   for(const side of [-1,1])put(1,x+side*6,depth/2,.24,depth-2,2);
  }
  // Loading-platform markings and service road, all painted on the floor.
  for(const z of [36,depth-36])for(let x=4;x<width;x+=8)put(2,x,z,5,.20,1);
  for(const x of [width/2-40,width/2+40])put(2,x,depth/2,.22,depth-4,1);
  // Central road markings stop before each of the three solid islands.
  for(let z=5;z<depth;z+=8)if(![[68,80],[138,162],[220,232]].some(([lo,hi])=>z+2>=lo&&z-2<=hi))put(2,width/2,z,.20,4,1);
  for(const x of [112,188])for(const z of [75,225])
   for(let j=0;j<9;j++)put(2,x,z-8+j*2,3,.55,1);
 }
 const palette=mapId==='seoul'?[mat(0xa99f91,.86),mat(0xb9ad9a,.86),mat(0xc4b9a6,.86),mat(0x82796b,.92)]:[mat(0x42474a,.88,.18),mat(0x6a757d,.62,.48),mat(0x7f8585,.89),mat(0x31393e,.90,.18)];
 palette.forEach((m,i)=>applyMapFinish(m,mapId==='seoul'?'stone':['steelplate','steel','paint','steelplate'][i],{repeatX:2,repeatY:2,bump:.055}));
 batches(g,entries,palette,-1,true);
 return g;
}
export function createClassicBackdrop(mapId,width,depth){
 if(!isClassicMap(mapId)||![width,depth].every(v=>Number.isFinite(v)&&v>0))throw Error('INVALID_BACKDROP_MAP');
 const g=new THREE.Group();g.name='noncolliding-exterior-scenery';g.userData.collidable=false;g.userData.theme=mapId;
 const seoul=mapId==='seoul',entries=[],put=(i,x,y,z,w,h,d)=>entries.push([i,x,y,z,w,h,d]);
 // Railway depots use loading bays and raised clerestory roofs, not the
 // same palace-like silhouettes as Seoul. All layers stay outside the map.
 const depot=(u,face,side,h,w,alongZ)=>{
  const on=(i,along,y,fromBody,span,hi,thickness)=>{
   const normal=face+fromBody*(side<0?1:-1);
   if(alongZ)put(i,normal,y,u+along,thickness,hi,span);
   else put(i,u+along,y,normal,span,hi,thickness);
  };
  on(0,0,h/2,0,w,h,12);                                // brick shed
  on(1,0,h+.55,0,w+1.8,1.1,13.1);                     // steel eave
  on(2,0,h+2.15,0,w*.79,2.1,6);                       // glazed clerestory
  on(1,0,h+3.39,0,w*.86,.5,6.9);                      // clerestory cap
  for(const x of [-1,0,1])on(1,x*w*.193,h+2.13,3.06,.24,2.1,.12);
  on(1,0,h*.296,6.08,w*.62,h*.58,.18);                // loading bay
  on(3,0,h*.612,6.19,w*.69,.55,.23);                  // amber lintel
  for(const y of [.15,.26,.37,.48])on(2,0,h*y,6.21,w*.52,.15,.1);
 };
 // Only exterior silhouettes beyond the arena boundary. Four batches,
 // varied skyline and roof lines; no solid meshes above the playable area.
 for(const side of [-1,1]){
  const z=side<0?-18:depth+18,x=side<0?-18:width+18;
  for(let n=0;n<12;n++){
   const u=(n+.5)*width/12,v=(n+.5)*depth/12,h=(seoul?16:13)+(n%4)*4,sw=width/12*.82,sd=depth/12*.82;
   if(!seoul){depot(u,z,side,h,sw,false);depot(v,x,side,h,sd,true);continue;}
   put(0,u,h/2,z,sw,h,12);put(1,u,h+2.5,z,sw+2,5,15);
   put(2,u,h*.64,z+(side<0?6.01:-6.01),sw*.68,h*.26,.1);
   put(3,u,h*.30,z+(side<0?6.08:-6.08),sw*.76,.5,.1);
   put(0,x,h/2,v,12,h,sd);put(1,x,h+2.5,v,15,5,sd+2);
   put(2,x+(side<0?6.01:-6.01),h*.64,v,.1,h*.26,sd*.68);
   put(3,x+(side<0?6.08:-6.08),h*.30,v,.1,.5,sd*.76);
  }
 }
 const palette=seoul?[mat(0xb5a78e),mat(0x495156),mat(0x55746a),mat(0x985740)]:[mat(0x94755e),mat(0x515d62),mat(0x728e91),mat(0xb79a65)];
 palette.forEach((m,i)=>applyMapFinish(m,seoul?['plaster','tile','wood','paint'][i]:['stone','steel','paint','steel'][i],{repeatX:4,repeatY:3,bump:.06}));
 batches(g,entries,palette,seoul?1:-1);
 return g;
}
