import * as THREE from 'three';
import {chessBoardTiles} from './map-geometry.js';
import {isClassicMap} from './classic-maps.js';
import {createClassicFloor} from './classic-map-art.js';
import {applyMapFinish} from './map-materials.js';

// Decorative floor microgeometry with no collision or gameplay effects.
// All details are original procedural art and are not represented as original
// 2002 X-TANK level assets. Fixed seeds keep frames visually reproducible.
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function batch(group,specs,color,{metalness=.25,roughness=.45,emissive=0,name='noncolliding-floor-markings',finish=null}={}){
 if(!specs.length)return;
 const material=new THREE.MeshStandardMaterial({
  color,metalness,roughness,
  emissive:emissive||0x000000,emissiveIntensity:emissive?.38:0
 });
 // All markings are flush. Keep their exact top plane and eliminate ten
 // invisible side/bottom triangles per instance (two instead of twelve).
 if(finish)applyMapFinish(material,finish,{repeatX:1,repeatY:1,bump:.006});
 const geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,.5,0);
 const mesh=new THREE.InstancedMesh(geometry,material,specs.length);
 mesh.name=name;
 mesh.castShadow=false;mesh.receiveShadow=true;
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
 if(isClassicMap(mapId)&&[width,depth].every(v=>Number.isFinite(v)&&v>0))return createClassicFloor(mapId,width,depth);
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
  const hairlines=[],heads=[],accents=[],sheets=[],paperRules=[],stickyNotes=[],rulers=[];
  // Full-scale loose sheets and sticky notes make the wood read as a desk.
  // The visible stacks follow the existing notebook positions.
  for(const notebook of obstacles.filter(o=>o.type==='box'&&o.name?.includes('notebook'))){
   const midZ=(notebook.z1+notebook.z2)/2;
   const size=Math.min(15,(notebook.x2-notebook.x1)*.40);
   for(const direction of [-1,1]){
    const x=(direction<0?notebook.x1:notebook.x2)+direction*size*.88;
    const z=midZ+direction*size*.45;
    if(!safe(x,z,size*.63))continue;
    const angle=direction*.14, sin=Math.sin(angle), cos=Math.cos(angle);
    const onPage=(u,v,y,w,h,d)=>[x+u*cos+v*sin,y,z-u*sin+v*cos,w,h,d,angle];
    sheets.push(onPage(0,0,.042,size*.68,.02,size*.86));
    for(let i=-4;i<=4;i++)paperRules.push(onPage(.035*size,i*size*.07,.058,size*.55,.007,.065));
    paperRules.push(onPage(-.21*size,0,.061,.052,.008,size*.69));
    stickyNotes.push(onPage(.19*size,-.22*size,.066,size*.21,.014,size*.22));
   }
  }
  // Two composed stationery groups bring desk-scale shapes into the first
  // playable approaches. All layers are flush decorations, not new cover.
  const unit=Math.min(width,depth)/300;
  for(const {x,z,angle,hand} of [
   {x:width*.17,z:depth*.38,angle:-.19,hand:1},
   {x:width*.83,z:depth*.62,angle:Math.PI+.25,hand:-1}
  ]){
   // One conservative radius contains every rotated layer in the group.
   if(!safe(x,z,19*unit))continue;
   const c=Math.cos(angle),s=Math.sin(angle);
   const layer=(target,u,v,y,w,d,h=.012)=>target.push([
    x+(u*c+v*s)*unit,y,z+(-u*s+v*c)*unit,w*unit,h,d*unit,angle
   ]);
   // A broad stationery pad and its offset carbon copy, with baked thin
   // contact edges using the same material batches as the existing floor.
   layer(hairlines,-.16,.23,.024,23.5,17.5);
   layer(sheets,1.5,-1.05,.041,21.6,15.6);
   layer(sheets,-.7,.8,.058,21.8,15.7);
   layer(paperRules,-8.55,.8,.070,1.5,15.66);
   // Actual legible block lettering, drawn with the existing ink batch.
   // Horizontal runs of pixels become one quad each, not individual meshes.
   const glyphs={A:[14,17,17,31,17,17,17],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],R:[30,17,17,30,20,18,17],M:[17,27,21,21,17,17,17],C:[14,17,16,16,16,17,14],K:[17,18,20,24,20,18,17]};
   const print=(word,u,v,pixel)=>{
    for(let c=0;c<word.length;c++){
     const rows=glyphs[word[c]];if(!rows)continue;
     for(let row=0;row<7;row++)for(let col=0;col<5;){
      if(!(rows[row]&(16>>col))){col++;continue;}
      let end=col+1;while(end<5&&(rows[row]&(16>>end)))end++;
      layer(paperRules,u+(c*6+(col+end)/2)*pixel,v+(row+.5)*pixel,.071,(end-col)*pixel*.98,pixel*.94,.006);col=end;
     }
    }
   };
   print('FIELD NOTES',-7.5,-5.1,.16);
   print('RECORD',-7.5,-3.55,.10);
   for(let i=0;i<5;i++){
    const v=-1.3+i*1.72;
    layer(paperRules,.15,v,.069,13.0,.12);
    layer(paperRules,-6.95,v-.11,.070,.53,.53);
    layer(paperRules,-3.75+(i%2)*.8,v-.43,.070,3.0+(i%2)*1.1,.29);
    // Thin individual text strokes mimic a printed technical worksheet
    // rather than oversized blank UI bars. Reuse the paper-rules batch.
    for(let word=0;word<5;word++){
     const len=.60+((i*7+word*3)%6)*.19;
     layer(paperRules,-1.2+word*1.54,v-.42,.071,len,.067,.006);
    }
   }
   const tab=hand>0?6.2:-6.2;
   layer(hairlines,3.4,tab*.81,.072,6.4,5.95,.010);
   layer(stickyNotes,3.25,tab*.80,.082,6.15,5.7,.010);
   for(let i=0;i<3;i++)layer(paperRules,3.12,tab*.80-1.30+i*1.15,.092,3.5-i*.55,.23,.007);
   // Offset receipt and dark clip on the other side of the pad.
   layer(hairlines,12.6,-4.75,.024,3.8,10.0);
   layer(sheets,12.4,-4.95,.043,3.5,9.7);
   for(let i=0;i<5;i++)layer(paperRules,12.45,-8.0+i*1.36,.055,2.1+(i%2)*.35,.16,.007);
   for(let i=0;i<16;i++){const w=i%3===0?.13:.055;layer(heads,11.17+i*.16,-.88,.055,w,1.18,.006);}
   layer(heads,-8.55,-4.9,.087,.92,2.05,.022);
   layer(accents,-8.54,-4.9,.102,.32,1.37,.012);
   // A thin desk ruler lies below the page in each composition. The complete
   // ruler is inside the same 19-unit clearance radius (its far corner is
   // at u=12.7, v=13.7), so the printed ticks never suggest additional cover.
   const edge=11.4;
   layer(hairlines,0,edge,.025,25.4,4.6,.018);
   layer(rulers,0,edge,.046,25.0,4.25,.024);
   for(const sign of [-1,1])layer(hairlines,0,edge+sign*1.73,.064,23.5,.085,.006);
   for(let i=0;i<=28;i++){
    const u=(i-14)*.82,major=i%4===0,len=major?.97:i%2===0?.58:.38;
    layer(accents,u,edge-1.72+len/2,.065,major?.13:.08,len,.007);
    layer(hairlines,u,edge+1.72-len/2,.065,major?.13:.08,len,.007);
    if(major){
     // Real numeric markings using the existing dark ink batch. A compact
     // seven-segment glyph is only a few flush quads, with no new material.
     const glyphs=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
     const value=String(i/4);
     const strokes={a:[0,-.24,.24,.045],b:[.12,-.12,.045,.24],c:[.12,.12,.045,.24],
      d:[0,.24,.24,.045],e:[-.12,.12,.045,.24],f:[-.12,-.12,.045,.24],g:[0,0,.24,.045]};
     for(let digit=0;digit<value.length;digit++)for(const seg of glyphs[Number(value[digit])]){
      const [dx,dy,w,d]=strokes[seg];
      layer(heads,u+(digit-(value.length-1)/2)*.33+dx,edge+dy,.066,w,d,.007);
     }
    }
   }
  }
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
  batch(root,sheets,0xd5d0b7,{metalness:0,roughness:.98,name:'desk-notebook-sheets',finish:'paper-sheet'});
  batch(root,paperRules,0x5d8091,{metalness:0,roughness:.88,name:'desk-paper-rules'});
  batch(root,stickyNotes,0xe6b859,{metalness:0,roughness:.87,name:'desk-sticky-notes',finish:'paper-sheet'});
  batch(root,rulers,0xb69b69,{metalness:0,roughness:.82,name:'desk-drawing-rulers',finish:'wood'});
 }else if(mapId==='chess'){
  // Model furniture inlays relative to the real 8×8 board, not the larger
  // movement area. Keep bevels flush and batched with existing markings.
  const tiles=chessBoardTiles(width,depth),size=tiles[0].size;
  const left=tiles[0].x-size/2,top=tiles[0].z-size/2;
  const right=left+size*8,bottom=top+size*8;
  const inset=size*.035,trim=size*.02;
  const registrations=[],corners=[],ticks=[];
  for(let i=0;i<8;i++){
   const x=left+(i+.5)*size,z=top+(i+.5)*size;
   for(const edge of [top+inset,bottom-inset]){
    registrations.push([x,.062,edge,size*.24,.012,trim,0]);
    registrations.push([x,.063,edge,size*.05,.014,trim*2.1,0]);
   }
   for(const edge of [left+inset,right-inset]){
    registrations.push([edge,.062,z,trim,.012,size*.24,0]);
    registrations.push([edge,.063,z,trim*2.1,.014,size*.05,0]);
   }
  }
  for(const [x,z,sx,sz] of [[left,top,1,1],[right,top,-1,1],
                            [left,bottom,1,-1],[right,bottom,-1,-1]]){
   corners.push([x+sx*size*.135,.063,z+sz*inset,size*.20,.015,trim,0],
                [x+sx*inset,.063,z+sz*size*.135,trim,.015,size*.20,0]);
  }
  // A fine inlaid square border makes each tile legible at tank height.
  // Deliberate breaks at corners avoid visual z-fighting at intersections.
  const borderSize=size-2*inset-trim;
  for(const tile of tiles){
   const offset=size/2-inset;
   for(const side of [-1,1]){
    ticks.push([tile.x,.057,tile.z+side*offset,borderSize,.007,trim*.38,0],
               [tile.x+side*offset,.057,tile.z,trim*.38,.007,borderSize,0]);
   }
  }
  batch(root,registrations,0xd5a854,{metalness:.56,roughness:.34});
  batch(root,corners,0x9e7138,{metalness:.67,roughness:.3});
  batch(root,ticks,0x7f6754,{metalness:.28,roughness:.57});
 }else{
  // Circuit solder vias and micro-routes with a bright copper treatment.
  const traces=[],vias=[],luminous=[],chipPins=[],signalBuses=[],silkscreen=[];
  for(let i=0;i<560;i++){
   const x=3+random()*(width-6),z=3+random()*(depth-6);
   if(!safe(x,z,.65))continue;
   const horizontal=random()>.5;
   const len=2+random()*7;
   traces.push([x,.026,z,horizontal?len:.11,.015,horizontal?.11:len,0]);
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
  // Wider routed signal groups are visually continuous, following actual
  // component footprints. Bevel-free floor traces are never gameplay cover.
  const main=obstacles.find(o=>o.type==='box'&&o.name==='main-chip');
  if(main){
   const mainX=(main.x1+main.x2)/2;
   for(const chip of obstacles.filter(o=>o.type==='box'&&o.name?.startsWith('chip-'))){
    const west=(chip.x1+chip.x2)/2<mainX;
    const chipZ=(chip.z1+chip.z2)/2;
    const xA=west?main.x1-.8:main.x2+.8,xB=west?chip.x2+.8:chip.x1-.8;
    for(let i=-2;i<=2;i++){
     const z1=C(chipZ,main.z1+4,main.z2-4)+i*.75,z2=chipZ+i*.75;
     const turn=(xA+xB)/2+i*.85;
     const corners=[[xA,z1],[turn,z1],[turn,z2],[xB,z2]];
     const group=[];let valid=true;
     for(let j=1;j<corners.length;j++){
      const [[a,b],[c,d]]=corners.slice(j-1,j+1);
      const length=Math.hypot(c-a,d-b);
      // Perfectly aligned pads legitimately have a zero-length turn.
      // Skip it rather than discarding the whole otherwise valid bus.
      if(length<1e-6)continue;
      if(!Array.from({length:Math.ceil(length)+1},(_,k)=>{
       const f=k/Math.ceil(length);return safe(a+(c-a)*f,b+(d-b)*f,.32);
      }).every(Boolean)){valid=false;break;}
      group.push([(a+c)/2,.055,(b+d)/2,length+.34,.013,.34,-Math.atan2(d-b,c-a)]);
     }
     if(valid&&group.length>0){
      signalBuses.push(...group);
      vias.push([xA,.063,z1,.50,.017,.50,0],[xB,.063,z2,.50,.017,.50,0]);
     }
    }
   }
  }
  for(const chip of obstacles.filter(o=>o.type==='box'&&o.name?.includes('chip'))){
   for(const [x,z,sx,sz] of [[chip.x1-1.8,chip.z1-1.8,1,1],[chip.x2+1.8,chip.z1-1.8,-1,1],
                          [chip.x1-1.8,chip.z2+1.8,1,-1],[chip.x2+1.8,chip.z2+1.8,-1,-1]]){
    if(!safe(x,z,.5))continue;
    silkscreen.push([x+sx*1.65,.049,z,3.3,.008,.24,0],
                    [x,.049,z+sz*1.65,.24,.008,3.3,0]);
   }
  }
  batch(root,signalBuses,0xd39d56,{metalness:.60,roughness:.32,name:'circuit-routed-signal-buses'});
  batch(root,silkscreen,0x9abdb1,{metalness:0,roughness:.78,name:'circuit-component-silkscreen'});
  batch(root,traces,0xad915a,{metalness:.58,roughness:.45});
  batch(root,vias,0xc6a45b,{metalness:.75,roughness:.23});
  batch(root,chipPins,0xd5c69c,{metalness:.78,roughness:.24});
  batch(root,luminous,0x90a86b,{metalness:.28,roughness:.52});
 }
 return root;
}
