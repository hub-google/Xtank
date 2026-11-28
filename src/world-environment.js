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
 const inset=5.2,wallHeight=27;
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
 for(const x of [width*.24,width*.5,width*.76]){
  rack(x,-inset+2.3);rack(x,depth+inset-2.3);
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
