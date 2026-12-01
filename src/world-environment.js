import * as THREE from 'three';

// Self-authored, non-colliding scenery OUTSIDE the playable border. These are
// P-style background props, not claimed as original X-TANK game assets.
const THEMES={
 desk:{wall:0x34455e,trim:0xb68b59,accent:0xffd59b,shadow:0x26374b},
 chess:{wall:0x374154,trim:0xa59a81,accent:0xffe2a4,shadow:0x222b3a},
 circuit:{wall:0x1c3947,trim:0x376b74,accent:0x40d9bb,shadow:0x132b34}
};
export function createArenaBackdrop(mapId,width,depth){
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
 // Batch similar exterior props into four InstancedMeshes. Hundreds of
 // separate WebGL draw calls on software GPUs would hurt first-person aiming.
 const batches=new Map([[solid,[]],[trim,[]],[shadow,[]],[glow,[]]]);
 const put=(w,h,d,m,x,y,z)=>{batches.get(m).push({w,h,d,x,y,z});};
 // Four distant high walls turn a floating tabletop into an actual room.
 // Every mesh occupies only the outside of the arena's gameplay hitbox.
 const inset=5.2,wallHeight=Math.max(58,Math.min(160,Math.max(width,depth)*.56));
 put(width+22,wallHeight,1.2,solid,width/2,wallHeight/2-1,-inset);
 put(width+22,wallHeight,1.2,solid,width/2,wallHeight/2-1,depth+inset);
 put(1.2,wallHeight,depth+22,solid,-inset,wallHeight/2-1,depth/2);
 put(1.2,wallHeight,depth+22,solid,width+inset,wallHeight/2-1,depth/2);
 // Visible structural rhythm across the skyline, not screen-space wallpaper.
 for(let x=4;x<width;x+=8){
  for(const z of [-inset+1,depth+inset-1]){
   put(.56,21,.65,trim,x,12,z);
   put(5,.34,.8,glow,x,16.5,z);
   put(6.3,1.65,.4,shadow,x,20,z);
  }
 }
 for(let z=4;z<depth;z+=8){
  for(const x of [-inset+1,width+inset-1]){
   put(.65,21,.56,trim,x,12,z);
   put(.8,.34,5,glow,x,16.5,z);
   put(.4,1.65,6.3,shadow,x,20,z);
  }
 }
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
  const faceBox=(u,y,w,h,m,offset=.2,thickness=.4)=>{
   if(axis==='z')put(w,h,thickness,m,u,y,face+sign*offset);
   else put(thickness,h,w,m,face+sign*offset,y,u);
  };
  for(let i=0;i<5;i++){
   const u=span*(i+.5)/5,w=span*.164;
   if(mapId==='desk'){
    // Alternating deep bookcases and tall subdivided windows.
    faceBox(u,upper,w,wallHeight*.33,trim,0,.35);
    faceBox(u,upper,w*.92,wallHeight*.29,shadow,.26);
    if(i%2===0){
     for(let row=0;row<3;row++){
      const shelfY=upper-wallHeight*.105+row*wallHeight*.088;
      faceBox(u,shelfY,w*.86,.8,trim,.67,.6);
      for(let k=0;k<10;k++){
       const height=wallHeight*(.042+.007*((k+row)%4)),bx=u+w*((k+.5)/10-.5)*.83;
       faceBox(bx,shelfY+.4+height/2,w*.064,height,k%3===0?trim:k%3===1?solid:glow,.75,.7);
       faceBox(bx,shelfY+height*.77,w*.05,.35,shadow,1.17,.2);
      }
     }
    }else{
     faceBox(u,upper,w*.83,wallHeight*.24,solid,.65);
     for(let k=-1;k<=1;k++)faceBox(u+k*w*.27,upper,.9,wallHeight*.24,trim,1.0);
     for(let k=-2;k<=2;k++)faceBox(u,upper+k*wallHeight*.043,w*.83,.58,glow,1.05);
    }
   }else if(mapId==='chess'){
    // The hall's visual anchor is a full checkerboard relief mural.
    faceBox(u,upper,w,wallHeight*.32,trim,0);
    faceBox(u,upper,w*.90,wallHeight*.28,shadow,.30);
    const cell=Math.min(w*.105,wallHeight*.030);
    if(i===2||i===0||i===4){
     for(let col=0;col<8;col++)for(let row=0;row<8;row++)
      faceBox(u+(col-3.5)*cell,upper+(row-3.5)*cell,cell*.96,cell*.96,(col+row)%2?shadow:trim,.80,.4);
    }else{
     // Gilded tournament rank/file decoration.
     for(let k=-2;k<=2;k++){
      faceBox(u,upper+k*wallHeight*.041,w*.74,.65,trim,.72);
      faceBox(u+k*w*.16,upper,.70,wallHeight*.21,glow,.76);
     }
    }
    faceBox(u,upper+wallHeight*.136,w*.88,.62,glow,.80);
    faceBox(u,upper-wallHeight*.136,w*.88,.62,glow,.80);
   }else{
    // Electrical test cabinets with distinct illuminated gauges, vents and buses.
    faceBox(u,upper,w,wallHeight*.35,shadow,0);
    faceBox(u,upper,w*.88,wallHeight*.30,solid,.30);
    faceBox(u,upper+wallHeight*.055,w*.79,wallHeight*.105,shadow,.66,.5);
    for(let k=0;k<7;k++){
     const px=u-w*.35+k*w*.116;
     faceBox(px,upper+wallHeight*.055,w*.082,wallHeight*.087,trim,.97);
     faceBox(px,upper+wallHeight*.055,w*.054,wallHeight*.061,glow,1.25,.20);
    }
    for(let k=-3;k<=3;k++)faceBox(u,upper-wallHeight*.082+k*1.18,w*.73,.36,trim,.91);
    for(const side of [-1,1])faceBox(u+side*w*.46,upper,.65,wallHeight*.31,glow,.7);
    faceBox(u,upper+wallHeight*.155,w*.85,.55,glow,.90);
   }
  }
 }
 for(const z of [-inset+.82,depth+inset-.82])facade('z',z,width);
 for(const x of [-inset+.82,width+inset-.82])facade('x',x,depth);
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
   temporary.rotation.set(0,0,0);
   temporary.updateMatrix();
   mesh.setMatrixAt(i,temporary.matrix);
  }
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  mesh.computeBoundingSphere();
  group.add(mesh);
 }
 return group;
}
