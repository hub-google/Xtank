import * as THREE from 'three';

// Static contact shading for all five arenas. One instanced plane batch,
// generated once per map, makes props read as resting on the floor even
// when the player disables expensive real-time shadows. No physics objects.
export function createArenaContactShadows(mapId,obstacles){
 const root=new THREE.Group();root.name='arena-baked-contact-shadows';root.userData.collidable=false;
 for(const shape of ['box','circle']){
 const valid=obstacles.filter(o=>o.type===shape);if(!valid.length)continue;
 const N=64,data=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=Math.abs((x+.5)/N*2-1),v=Math.abs((y+.5)/N*2-1);
  const t=shape==='circle'?Math.hypot(u,v):Math.max(u,v),edge=Math.max(0,Math.min(1,(1-t)/.16));
  const a=edge*edge*(3-2*edge);
  const i=(y*N+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(a*255);
 }
 const tex=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
 tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
 const mat=new THREE.MeshBasicMaterial({color:0x080c10,map:tex,transparent:true,opacity:mapId==='chess'?.24:mapId==='seoul'?.29:.22,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const geo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const batch=new THREE.InstancedMesh(geo,mat,valid.length);
 batch.name='arena-contact-'+shape;batch.userData.collidable=false;
 batch.castShadow=false;batch.receiveShadow=false;
 const tmp=new THREE.Object3D();
 valid.forEach((o,i)=>{
  const circle=o.type==='circle',w=circle?o.r*2:o.x2-o.x1,d=circle?o.r*2:o.z2-o.z1;
  // Alpha texture fades before the boundary; body hides the opaque center.
  const extension=Math.min(2.5,Math.max(.45,Math.min(w,d)*.09));
  tmp.position.set(circle?o.x:(o.x1+o.x2)/2,mapId==='chess'?.053:mapId==='seoul'?.047:.004,circle?o.z:(o.z1+o.z2)/2);
  tmp.scale.set(w+extension*2,1,d+extension*2);
  tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix);
 });
 batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);batch.computeBoundingBox();batch.computeBoundingSphere();
 root.add(batch);
 }
 return root;
}
