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
 // Upper room silhouettes fill the visible first-person skyline, with all
 // geometry still outside the arena footprint. Four original material batches.
 const upper=Math.max(24,wallHeight*.60);
 for(const z of [-inset+.82,depth+inset-.82]){
  for(let i=0;i<5;i++){
   const x=width*(i+.5)/5,w=width/5*.82;
   if(mapId==='desk'){
    // Large office window panels with panes and warm wood surrounds.
    put(w,wallHeight*.33,.22,trim,x,upper,z);
    put(w*.91,wallHeight*.28,.30,shadow,x,upper,z+(z<0?.18:-.18));
    for(let j=-1;j<=1;j++)put(w*.27,wallHeight*.25,.36,solid,x+j*w*.30,upper,z+(z<0?.32:-.32));
    put(w*.94,.65,.50,glow,x,upper+wallHeight*.13,z+(z<0?.42:-.42));
   }else if(mapId==='chess'){
    // Tall alternating wall panels with gold tournament-board trim.
    put(w,wallHeight*.32,.24,i%2?trim:shadow,x,upper,z);
    put(w*.83,wallHeight*.26,.35,i%2?shadow:solid,x,upper,z+(z<0?.17:-.17));
    put(w*.85,.58,.46,glow,x,upper+wallHeight*.135,z+(z<0?.36:-.36));
    put(w*.85,.40,.46,trim,x,upper-wallHeight*.135,z+(z<0?.36:-.36));
   }else{
    // Raised equipment cabinets, horizontal display strips and bus rails.
    put(w,wallHeight*.35,.25,shadow,x,upper,z);
    put(w*.88,wallHeight*.30,.35,solid,x,upper,z+(z<0?.17:-.17));
    for(let j=-2;j<=2;j++)put(w*.79,.55,.44,j%2?trim:glow,x,upper+j*wallHeight*.045,z+(z<0?.35:-.35));
    for(const sign of [-1,1])put(.54,wallHeight*.31,.46,trim,x+sign*w*.46,upper,z+(z<0?.35:-.35));
   }
  }
 }
 for(const x of [-inset+.85,width+inset-.85])for(let i=0;i<4;i++){
  const z=depth*(i+.5)/4,d=depth/4*.82;
  put(.23,wallHeight*.32,d,mapId==='chess'&&i%2?trim:shadow,x,upper,z);
  put(.35,wallHeight*.26,d*.88,solid,x+(x<0?.20:-.20),upper,z);
  for(const sign of [-1,1])put(.45,.65,d*.90,mapId==='desk'?trim:glow,x+(x<0?.35:-.35),upper+sign*wallHeight*.115,z);
 }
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
