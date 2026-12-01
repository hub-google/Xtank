import * as THREE from 'three';

// Neutral, deterministic micro-surface map. It multiplies the authentic X-TANK
// body colours rather than inventing camouflage/decals. No external assets.
export function createTankPatina(kind){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return null;
 let seed=(kind.charCodeAt(0)*2654435761)>>>0;
 const random=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
 const w=canvas.width,h=canvas.height;
 const data=ctx.createImageData(w,h);
 for(let i=0;i<w*h;i++){
  const grain=(random()-.5)*26;
  const streak=Math.sin((i%w)*.24+Math.floor(i/w)*.05)*2.4;
  const shade=Math.max(203,Math.min(253,239+grain+streak));
  const p=i*4;
  data.data[p]=shade;data.data[p+1]=shade;data.data[p+2]=shade;
  data.data[p+3]=255;
 }
 ctx.putImageData(data,0,0);
 // Only faint directional brushed-metal lines; larger panel seams are geometry.
 for(let i=0;i<160;i++){
  let x=random()*w,y=random()*h,length=4+random()*32;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+length,y+(random()-.5)*1.1);
  ctx.strokeStyle=i%4===0?'rgba(41,48,53,.19)':'rgba(255,255,255,.32)';
  ctx.lineWidth=.3+random()*.55;ctx.stroke();
 }
 for(let i=0;i<54;i++){
  const x=random()*w,y=random()*h;
  ctx.fillStyle='rgba(35,35,40,.09)';
  ctx.fillRect(x,y,1+random()*2,1+random()*1.3);
 }
 const tex=new THREE.CanvasTexture(canvas);
 tex.colorSpace=THREE.SRGBColorSpace;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.anisotropy=4;
 return tex;
}

// Repeated softboxes reflected in metallic armour. This makes physically-based
// material read as metal in a WebGL canvas, not flat gray plastic.
export function createStudioReflection(){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 const gradient=ctx.createLinearGradient(0,0,0,256);
 gradient.addColorStop(0,'#a4b1bf');
 gradient.addColorStop(.23,'#596477');
 gradient.addColorStop(.48,'#202735');
 gradient.addColorStop(.70,'#111722');
 gradient.addColorStop(1,'#40434a');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);
 function softbox(x,y,w,h,intensity){
  const g=ctx.createLinearGradient(x,y,x+w,y+h);
  g.addColorStop(0,'rgba(220,237,255,0)');
  g.addColorStop(.18,'rgba(239,246,255,'+intensity*.7+')');
  g.addColorStop(.5,'rgba(255,255,255,'+intensity+')');
  g.addColorStop(.82,'rgba(240,244,251,'+intensity*.7+')');
  g.addColorStop(1,'rgba(220,237,255,0)');
  ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 }
 softbox(25,16,108,59,.97);
 softbox(285,35,50,102,.8);
 softbox(410,12,45,74,.85);
 softbox(164,58,76,22,.43);
 // Long floor strip reflected on the underside and chrome trim.
 softbox(0,184,512,16,.35);
 const env=new THREE.CanvasTexture(canvas);
 env.mapping=THREE.EquirectangularReflectionMapping;
 env.colorSpace=THREE.SRGBColorSpace;
 return env;
}

export function textureTankGeometry(root,kind){
 const finish=createTankPatina(kind);
 if(!finish)return;
 // A separate texture is created for each tank mesh group so the normal model
 // disposer can release the GPU resources safely during garage changes.
 root.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshPhysicalMaterial)return;
  if(o.material.emissiveIntensity>0)return;
  if(!o.geometry.getAttribute('uv'))return;
  o.material.map=finish;
  // Shared deterministic micrograin also affects reflected highlights and
  // raised finish without loading copied source-art textures or extra maps.
  o.material.roughnessMap=finish;
  o.material.bumpMap=finish;
  o.material.bumpScale=.007;
  o.material.needsUpdate=true;
 });
 root.userData.surfaceMap=finish;
}
