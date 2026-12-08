import * as THREE from 'three';
import {applyMapFinish} from './map-materials.js';
import {isClassicMap} from './classic-maps.js';
import {createClassicBackdrop} from './classic-map-art.js';

// Self-authored, non-colliding scenery OUTSIDE the playable border. These are
// P-style background props, not claimed as original X-TANK game assets.
const THEMES={
 desk:{wall:0xc0b7a7,trim:0x8b765d,accent:0xd7d0b8,shadow:0x645e52},
 chess:{wall:0x665047,trim:0xa88c5d,accent:0xe1caa3,shadow:0x48382e},
 circuit:{wall:0x354e43,trim:0x8c9a84,accent:0xa8c9a1,shadow:0x273b34}
};
export function createArenaBackdrop(mapId,width,depth){
 if(isClassicMap(mapId))return createClassicBackdrop(mapId,width,depth);
 if(!Object.hasOwn(THEMES,mapId)||![width,depth].every(v=>Number.isFinite(v)&&v>0))
  throw Error('INVALID_BACKDROP_MAP');
 const p=THEMES[mapId],group=new THREE.Group();
 group.name='noncolliding-exterior-scenery';
 group.userData.collidable=false;
 group.userData.theme=mapId;
 const solid=new THREE.MeshStandardMaterial({color:p.wall,roughness:.85,metalness:.07});
 const trim=new THREE.MeshStandardMaterial({color:p.trim,roughness:.45,metalness:.2});
 const shadow=new THREE.MeshStandardMaterial({color:p.shadow,roughness:.85});
 const glow=new THREE.MeshBasicMaterial({color:p.accent});
 applyMapFinish(solid,mapId==='circuit'?'steel':'plaster',{repeatX:3,repeatY:3,bump:.045});
 applyMapFinish(trim,mapId==='circuit'?'steel':'wood',{repeatX:2,repeatY:3,bump:.035});
 applyMapFinish(shadow,mapId==='circuit'?'pcb':'wood',{repeatX:2,repeatY:2,bump:.025});
 // Batch similar exterior props into four InstancedMeshes. Hundreds of
 // separate WebGL draw calls on software GPUs would hurt first-person aiming.
 const batches=new Map([[solid,[]],[trim,[]],[shadow,[]],[glow,[]]]);
 const put=(w,h,d,m,x,y,z,tint=0xffffff,roll=0)=>{batches.get(m).push({w,h,d,x,y,z,tint,roll});};
 // Four distant high walls turn a floating tabletop into an actual room.
 // Every mesh occupies only the outside of the arena's gameplay hitbox.
 const inset=5.2,wallHeight=Math.max(58,Math.min(160,Math.max(width,depth)*.56));
 put(width+22,wallHeight,1.2,solid,width/2,wallHeight/2-1,-inset);
 put(width+22,wallHeight,1.2,solid,width/2,wallHeight/2-1,depth+inset);
 put(1.2,wallHeight,depth+22,solid,-inset,wallHeight/2-1,depth/2);
 put(1.2,wallHeight,depth+22,solid,width+inset,wallHeight/2-1,depth/2);
 // Lower walls have distinct architectural silhouettes, not shared railings.
 function lowerWall(axis,face,span){
  const sign=face<0?1:-1;
  const part=(u,y,w,h,mat,offset=.5,thickness=.5,tint=0xffffff)=>{
   if(axis==='z')put(w,h,thickness,mat,u,y,face+sign*offset,tint);
   else put(thickness,h,w,mat,face+sign*offset,y,u,tint);
  };
  if(mapId==='desk'){
   // Continuous timber wainscot with recessed panels and a deep desktop ledge.
   part(span*.5,7,span,14,shadow,.55,.7);
   part(span*.5,14.5,span,1.0,trim,1.05,1.1);
   for(let u=5;u<span;u+=10){
    const w=Math.min(8.4,span-u);
    if(w<1)continue;
    part(u,6.6,w,10.8,trim,.95,.8);
    part(u,6.6,w*.82,8.8,solid,1.5,.35,0xc7b49a);
    part(u,11.5,w*.84,.45,glow,1.7,.2,0xb9a087);
   }
  }else if(mapId==='chess'){
   // Grand chess hall: large inset panels framed by fluted brass columns.
   part(span*.5,3.2,span,6.4,shadow,.55,.8);
   part(span*.5,6.8,span,1.1,trim,1.2,1.1);
   for(let u=span/16;u<span;u+=span/8){
    const w=span/8*.81;
    part(u,20,w,25,shadow,.65,.5);
    part(u,20,w*.90,23,solid,1.05,.45,0xbeb1a5);
    for(const side of [-1,1]){
     const x=u+side*w*.47;
     part(x,18.5,1.6,26,trim,1.3,1.0);
     for(let j=-2;j<=2;j++)part(x+j*.27,18.5,.15,24,shadow,1.87,.14);
     part(x,5.5,2.4,1.6,trim,1.3,1.4);
     part(x,32,2.5,1.4,trim,1.3,1.4);
    }
    part(u,32.4,w,1.0,trim,1.0,.65);
   }
  }else{
   // Industrial circuit enclosure: alternating service bays and copper buses.
   for(let u=span/20;u<span;u+=span/10){
    const w=span/10*.86;
    part(u,12,w,22,shadow,.5,.6);
    part(u,12,w*.92,20,solid,1.0,.45);
    for(let row=0;row<6;row++)part(u,5+row*1.7,w*.65,.42,trim,1.32,.3,0xa9b6ac);
    for(let j=-2;j<=2;j++)part(u+j*w*.13,19.2,w*.063,2.8,glow,1.44,.26,j%2?0x86c3c2:0xcee5c0);
   }
   for(let y of [1.8,26,28.2])part(span*.5,y,span,.42,trim,1.2,.65);
  }
 }
 for(const z of [-inset,depth+inset])lowerWall('z',z,width);
 for(const x of [-inset,width+inset])lowerWall('x',x,depth);
 // A four-sided exterior canopy gives each room a recognisable skyline
 // without placing even high roof instances over gameplay X/Z positions.
 // The game has a ground-plane collision model; exterior decor must remain
 // strictly outside its footprint, at every height. Never use a full-area roof.
 const ceiling=wallHeight-1;
 const outside=-inset-2.1,far=depth+inset+2.1;
 for(const z of [outside,far])
  put(width+22,.65,3.2,shadow,width/2,ceiling+.3,z);
 for(const x of [outside,width+inset+2.1])
  put(3.2,.65,depth+22,shadow,x,ceiling+.3,depth/2);
 for(let x=4;x<width+4;x+=9)for(const z of [-inset-1,depth+inset+1]){
  put(.45,.38,3,trim,x,ceiling-.12,z);
  put(3,.12,1.1,glow,x,ceiling-.37,z);
 }
 for(let z=3;z<depth;z+=9)for(const x of [-inset-1,width+inset+1]){
  put(3,.20,.4,solid,x,ceiling-.18,z);
  put(.9,.12,3,glow,x,ceiling-.39,z);
 }
 // Four complete themed facades, including the x-axis walls facing
 // the normal spawn camera. Geometry remains wholly outside gameplay.
 const upper=Math.max(24,wallHeight*.60);
 function facade(axis,face,span){
  const sign=face<0?1:-1;
  const faceBox=(u,y,w,h,m,offset=.2,thickness=.4,tint=0xffffff)=>{
   if(axis==='z')put(w,h,thickness,m,u,y,face+sign*offset,tint);
   else put(thickness,h,w,m,face+sign*offset,y,u,tint);
  };
  for(let i=0;i<5;i++){
   const u=span*(i+.5)/5,w=span*.164;
   const variation=(i+(axis==='x'?1:0)+(face<0?0:2))%5;
   if(mapId==='desk'){
    // Alternating deep bookcases and tall subdivided windows.
    faceBox(u,upper,w,wallHeight*.33,trim,0,.35);
    faceBox(u,upper,w*.92,wallHeight*.29,shadow,.26);
    if(variation===0||variation===2||variation===4){
     for(let row=0;row<4;row++){
      const shelfY=upper-wallHeight*.125+row*wallHeight*.065;
      faceBox(u,shelfY,w*.86,.8,trim,.67,.6);
      for(let k=0;k<10;k++){
       const height=wallHeight*(.029+.006*((k+row+variation)%4)),bx=u+w*((k+.5)/10-.5)*.83;
       const colors=[0xc08d73,0x809d94,0xd0c2a0,0x9097b1,0x9a7769];
       faceBox(bx,shelfY+.4+height/2,w*(.049+.008*(k%3)),height,solid,.75,.7,colors[(k+row+variation)%5]);
       for(const t of [.21,.77])faceBox(bx,shelfY+height*t,w*.047,.35,glow,1.17,.2,0xc8b48d);
      }
     }
    }else{
     faceBox(u,upper,w*.83,wallHeight*.24,glow,.65,.28,0xb2d4e4);
     for(let row=0;row<4;row++)for(let col=0;col<3;col++){
      faceBox(u+(col-1)*w*.267,upper+(row-1.5)*wallHeight*.056,w*.25,wallHeight*.050,glow,.87,.15,[0xb0cbda,0xd3dfe5,0x829fae,0xc8d4d6][(row+col)%4]);
     }
     for(let k=-1;k<=1;k++)faceBox(u+k*w*.27,upper,.9,wallHeight*.24,trim,1.1);
     for(let k=-2;k<=2;k++)faceBox(u,upper+k*wallHeight*.056,w*.83,.7,trim,1.15);
    }
   }else if(mapId==='chess'){
    // The hall's visual anchor is a full checkerboard relief mural.
    faceBox(u,upper,w,wallHeight*.32,trim,0);
    faceBox(u,upper,w*.90,wallHeight*.28,shadow,.30);
    const cell=Math.min(w*.105,wallHeight*.030);
    if(variation===2||variation===4){
     for(let col=0;col<8;col++)for(let row=0;row<8;row++)
      faceBox(u+(col-3.5)*cell,upper+(row-3.5)*cell,cell*.96,cell*.96,(col+row)%2?shadow:trim,.80,.4);
    }else{
     // Tall recessed mahogany panels with a stepped brass lozenge relief.
     faceBox(u,upper,w*.76,wallHeight*.23,solid,.60,.3,0xc8b5a3);
     for(let k=0;k<12;k++){
      const t=1-Math.abs(k-5.5)/6;
      faceBox(u,upper+(k-5.5)*wallHeight*.015,w*.49*t,wallHeight*.014,trim,.82,.3);
     }
     for(const s of [-1,1])faceBox(u+s*w*.32,upper,.72,wallHeight*.21,trim,.8);
    }
    faceBox(u,upper+wallHeight*.136,w*.88,.62,glow,.80);
    faceBox(u,upper-wallHeight*.136,w*.88,.62,glow,.80);
   }else{
    // Electrical test cabinets with distinct illuminated gauges, vents and buses.
    faceBox(u,upper,w,wallHeight*.35,shadow,0);
    faceBox(u,upper,w*.88,wallHeight*.30,solid,.30);
    faceBox(u,upper+wallHeight*.055,w*.79,wallHeight*.105,shadow,.66,.5);
    if(variation===1||variation===3){
     // Large oscilloscope-like display, with an original stepped waveform.
     faceBox(u,upper+wallHeight*.025,w*.76,wallHeight*.19,shadow,.92,.4);
     for(let k=0;k<12;k++){
      const px=u-w*.34+k*w*.061;
      const y=upper+wallHeight*(.025+.028*Math.sin(k*1.7));
      faceBox(px,y,w*.057,.55,glow,1.25,.2);
      if(k>0){const py=upper+wallHeight*(.025+.028*Math.sin((k-1)*1.7));faceBox(px-w*.027,(y+py)/2,.48,Math.abs(y-py)+.55,glow,1.25,.20);}
     }
    }else{
     for(let k=0;k<7;k++){
      const px=u-w*.35+k*w*.116;
      faceBox(px,upper+wallHeight*.055,w*.082,wallHeight*.087,trim,.97);
      faceBox(px,upper+wallHeight*.055,w*.054,wallHeight*(.025+.009*((k+variation)%5)),glow,1.25,.20);
     }
     for(let k=-3;k<=3;k++)faceBox(u,upper-wallHeight*.082+k*1.18,w*.73,.36,trim,.91);
    }
    for(const side of [-1,1])faceBox(u+side*w*.46,upper,.65,wallHeight*.31,glow,.7);
    faceBox(u,upper+wallHeight*.155,w*.85,.55,glow,.90);
   }
  }
 }
 for(const z of [-inset+.82,depth+inset-.82])facade('z',z,width);
 for(const x of [-inset+.82,width+inset-.82])facade('x',x,depth);
 // Bridge the empty wall band between the baseboards and upper fixtures.
 // Taller architecture fills the actual low-angle view, still in four batches.
 function midWall(axis,face,span){
  const sign=face<0?1:-1;
  const part=(u,y,w,h,mat,offset=.8,thickness=.5,tint=0xffffff)=>{
   if(axis==='z')put(w,h,thickness,mat,u,y,face+sign*offset,tint);
   else put(thickness,h,w,mat,face+sign*offset,y,u,tint);
  };
  const middle=wallHeight*.285,midHeight=wallHeight*.27;
  if(mapId==='desk'){
   // Vertical wooden stiles tie bookcase framing into the lower wainscot.
   for(let i=0;i<6;i++){
    const u=span*(i+.12)/5.24;if(u>span)continue;
    part(u,middle,Math.min(2.2,span*.02),midHeight,trim,1.3,.65);
    part(u,middle,.38,midHeight*.93,glow,1.73,.12,0x998366);
   }
   part(span*.5,wallHeight*.41,span,.62,trim,1.4,.65);
   for(let i=0;i<5;i++){
    const u=span*(i+.5)/5,w=span*.147;
    // Alternating original wood panel and inset plaster wall framing.
    part(u,middle,w,midHeight*.80,trim,1.12,.45);
    part(u,middle,w*.94,midHeight*.74,solid,1.41,.22,0xc5b6a2);
    for(const s of [-1,1])part(u+s*w*.43,middle,.35,midHeight*.68,shadow,1.61,.12);
   }
  }else if(mapId==='chess'){
   // Long pilasters rise into the brass cornice of a grand hall.
   for(let i=0;i<8;i++){
    const u=span*(i+.5)/8;
    part(u,middle,Math.min(3,span*.035),midHeight*1.26,trim,1.3,.9);
    for(let j=-2;j<=2;j++)part(u+j*.37,middle,.18,midHeight*1.12,shadow,1.82,.13);
    for(const s of [-1,1])part(u,middle+s*midHeight*.61,4.0,1.8,trim,1.3,1.2);
   }
   part(span*.5,wallHeight*.43,span,1.25,trim,1.5,.9);
   part(span*.5,wallHeight*.43-2.0,span,.55,glow,1.55,.25,0xc1ad87);
  }else{
   // Vertical service towers and paired bus bars connect instrument tiers.
   for(let i=0;i<10;i++){
    const u=span*(i+.5)/10,w=span*.075;
    part(u,middle,w,midHeight,shadow,1.12,.65);
    part(u,middle,w*.85,midHeight*.90,solid,1.50,.35);
    for(let j=0;j<9;j++)part(u,middle+(j-4)*midHeight*.08,w*.66,.55,trim,1.78,.22);
    for(const s of [-1,1])part(u+s*w*.44,middle,.52,midHeight*.92,glow,1.77,.23,0x77bdb1);
   }
   for(const y of [wallHeight*.18,wallHeight*.42])part(span*.5,y,span,1.0,trim,1.18,.78);
  }
 }
 for(const z of [-inset+.82,depth+inset-.82])midWall('z',z,width);
 for(const x of [-inset+.82,width+inset-.82])midWall('x',x,depth);
 // Large recognizable thematic silhouettes outside the four arena edges.
 const rack=(x,z)=>{
  put(5.4,8,2.3,shadow,x,4.1,z);
  for(let shelf=1;shelf<=3;shelf++){
   put(5.6,.25,2.6,trim,x,shelf*2,z);
   if(mapId==='circuit'){
    put(4.6,.5,.12,glow,x,shelf*2+.7,z+(z<0?1.3:-1.3));
   }else for(let j=0;j<5;j++){
    const height=1.1+(j%3)*.22;
    put(.53,height,1.7,j%2?trim:solid,x-1.95+j*.98,shelf*2+.18+height/2,z);
   }
  }
 };
 if(mapId==='desk'){
  // One orientation landmark on the positive-X wall. Its nearest layer is
  // wholly behind the playable edge. Reuse the four static backdrop batches.
  const cx=width+2.56,cy=wallHeight*.265,cz=depth*.5,r=Math.min(width,depth)*.040;
  const disk=(radius,x,thickness,material,tint)=>{
   const rows=25,h=2*radius/rows;
   for(let k=0;k<rows;k++){
    const y=(k+.5)*h-radius;
    const z=2*Math.sqrt(radius*radius-y*y);
    put(thickness,h,z,material,x,cy+y,cz,tint);
   }
  };
  // Wood case and dark bevel sit against the existing exterior wall.
  disk(r*1.075,cx+.45,.86,shadow,0xd6b294);
  disk(r,cx,.26,trim,0xc69265);
  // Give the visible planes real depth separation at the distant spawn
  // camera; near-coplanar layers shimmer on mobile's depth buffer.
  disk(r*.82,cx-.18,.44,glow,0xf2ebe0);
  const stroke=(angle,radius,length,thickness,tint)=>{
   put(.19,length,thickness,shadow,cx-.49,cy+Math.cos(angle)*radius,
     cz+Math.sin(angle)*radius,tint,angle);
  };
  for(let hour=0;hour<12;hour++){
   const major=hour%3===0;
   stroke(hour*Math.PI/6,r*.689,r*(major?.165:.102),r*(major?.073:.052),0xe7dbb7);
  }
  // Static asymmetry reads as a clock, not another circular wall panel.
  stroke(-Math.PI*.307,r*.23,r*.52,r*.093,0xd3c4ac);
  stroke(Math.PI*4/15,r*.295,r*.65,r*.061,0xf2e6d3);
  put(.12,r*.13,r*.13,trim,cx-.63,cy,cz,0xd9d0a7);
  // A miniature wooden office is identifiable by visible book stacks and
  // shelving, not the same neon scaffolding reused for every environment.
  for(const x of [width*.24,width*.5,width*.76]){
   rack(x,-inset+2.3);rack(x,depth+inset-2.3);
  }
  for(let x=6;x<width;x+=14){
   const z=depth+inset-2.1;
   put(3.5,7.5,.5,trim,x,5.9,z);
   put(2.5,5.5,.24,shadow,x,5.7,z-.45);
   for(let j=0;j<3;j++)put(2,.22,.35,glow,x,3.8+j*1.6,z-.7);
  }
 }else if(mapId==='chess'){
  // Tournament-board wall inlay and gilded display plinths replace book
  // shelves. These lie behind the arena's collision boundary.
  // A gilded knight crest marks the far wall, distinct from the repeated
  // checkerboard panels. It is static scenery, batched with the hall's trim.
  const crestX=width*.5,crestY=wallHeight*.26;
  const crestUnit=Math.min(width*.013,wallHeight*.037);
  const crest=(x,y,w,h,layer,material,tint)=>{
   put(w*crestUnit,h*crestUnit,.15,material,crestX+x*crestUnit,crestY+y*crestUnit,-inset+layer,tint);
  };
  crest(0,0,9.6,10.8,2.36,shadow,0xe6b49c);
  crest(0,0,9.25,10.5,2.55,trim,0xf3c783);
  crest(0,0,8.55,9.80,2.72,shadow,0x986768);
  crest(0,0,7.92,9.15,2.89,solid,0xa58b84);
  for(const [left,right,y] of [
   [-.62,.12,3.35],[-.91,.72,2.89],[-1.53,1.21,2.43],[-2.12,1.55,1.97],
   [-2.54,1.76,1.51],[-2.63,1.89,1.05],[-2.31,1.94,.59],[-.36,1.99,.13],
   [-.64,2.02,-.33],[-1.06,2.02,-.79],[-1.53,2.01,-1.25],
   [-1.89,2.00,-1.71],[-1.95,2.00,-2.17]
  ])crest((left+right)/2,y,right-left,.48,3.07,glow,0xf5ca7b);
  crest(0,-2.74,4.61,.57,3.08,glow,0xf5ca7b);
  crest(0,-3.28,5.32,.37,3.08,glow,0xf5ca7b);
  crest(-.95,1.95,.29,.26,3.25,shadow,0x816c60);
  crest(-.57,3.38,.16,.47,3.08,glow,0xf5ca7b);
  const columns=12,rows=4;
  for(let col=0;col<columns;col++)for(let row=0;row<rows;row++){
   const x=(col+.5)*width/columns,y=5.5+(row+.5)*3.8;
   put(width/columns-.18,3.58,.16,(col+row)%2?trim:shadow,x,y,-inset+.78);
  }
  for(const x of [width*.18,width*.50,width*.82])for(const z of [-inset+2.1,depth+inset-2.1]){
   put(5.2,1.2,4.4,shadow,x,.65,z);
   put(4.6,.35,4.0,trim,x,1.4,z);
   put(2.5,4.2,2.5,solid,x,3.6,z);
   put(3.0,.35,3.0,trim,x,5.8,z);
  }
 }else{
  // Circuit-board environment has illuminated bus rails, chip cabinets and
  // monitor panels. Every piece is batched and purely decorative.
  for(const x of [width*.17,width*.38,width*.62,width*.83])for(const z of [-inset+1.8,depth+inset-1.8]){
   put(5.5,11,1.1,shadow,x,6.5,z);
   put(4.8,7.1,.14,solid,x,7,z+(z<0?1:-1));
   put(4.2,4.2,.12,glow,x,7.5,z+(z<0?1.15:-1.15));
   for(let j=-2;j<=2;j++)put(.18,9,.21,trim,x+j*.84,6.2,z+.7*(z<0?1:-1));
  }
  for(let x=5;x<width;x+=8){
   put(.20,12,.25,glow,x,11,-inset+.77);
   put(.20,12,.25,glow,x,11,depth+inset-.77);
  }
 }

 const temporary=new THREE.Object3D();
 for(const [material,instances] of batches){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,instances.length);
  mesh.castShadow=false;mesh.receiveShadow=false;
  for(let i=0;i<instances.length;i++){
   const v=instances[i];
   temporary.position.set(v.x,v.y,v.z);
   temporary.scale.set(v.w,v.h,v.d);
   temporary.rotation.set(v.roll,0,0);
   temporary.updateMatrix();
   mesh.setMatrixAt(i,temporary.matrix);
   mesh.setColorAt(i,new THREE.Color(v.tint));
  }
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  if(mesh.instanceColor)mesh.instanceColor.setUsage(THREE.StaticDrawUsage);
  mesh.computeBoundingSphere();
  group.add(mesh);
 }
 return group;
}
