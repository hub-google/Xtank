import * as THREE from 'three';

// Separate sRGB albedo from linear roughness (G) and micro-height (R).
// Cache deterministic CPU canvases; each model still owns its GPU textures.
const surfaceCanvases=new Map();
function surfaceAtlas(kind){
 if(typeof document==='undefined')return null;
 if(surfaceCanvases.has(kind))return surfaceCanvases.get(kind);
 const canvas=document.createElement('canvas'),dataCanvas=document.createElement('canvas');
 canvas.width=canvas.height=dataCanvas.width=dataCanvas.height=512;
 const ctx=canvas.getContext('2d'),dc=dataCanvas.getContext('2d');
 if(!ctx||!dc)return null;
 let seed=(kind.charCodeAt(0)*2654435761)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const w=canvas.width,h=canvas.height;
 const albedo=ctx.createImageData(w,h),surface=dc.createImageData(w,h);
 for(let i=0;i<w*h;i++){
  const x=i%w,y=Math.floor(i/w),grain=random()-.5;
  const brush=Math.sin(x*.13+y*.055)*3.0+Math.sin(y*.4)*2.0;
  const mottled=Math.sin(x*.038)*Math.cos(y*.042)*4+Math.sin((x+y)*.09)*2;
  // Broad irregular finish variation remains legible at game distance,
  // unlike isolated subpixel scratches. Same 512px atlas and shader inputs.
  const wear=Math.sin(x*.028+Math.sin(y*.031)*1.7)*Math.cos(y*.046+Math.sin(x*.019))*8;
  const shade=Math.max(188,Math.min(254,226+grain*26+brush+mottled+wear)),p=i*4;
  albedo.data[p]=albedo.data[p+1]=albedo.data[p+2]=shade;albedo.data[p+3]=255;
  surface.data[p]=Math.max(24,Math.min(230,128+grain*64+brush*5+mottled*2));
  surface.data[p+1]=Math.max(165,Math.min(255,211+grain*39+brush*3+mottled*2+wear*2));
  surface.data[p+2]=255;surface.data[p+3]=255;
 }
 ctx.putImageData(albedo,0,0);dc.putImageData(surface,0,0);
 for(let i=0;i<410;i++){
  const x=random()*w,y=random()*h,len=3+random()*23;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+(random()-.5)*.9);
  ctx.strokeStyle=i%4===0?'rgba(65,65,65,.23)':'rgba(255,255,255,.32)';
  ctx.lineWidth=.3+random()*.5;ctx.stroke();
 }
 const atlas={canvas,dataCanvas};surfaceCanvases.set(kind,atlas);return atlas;
}
function texture(canvas,colorSpace){
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=colorSpace;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=8;return tex;
}
export function createTankPatina(kind){
 const atlas=surfaceAtlas(kind);return atlas?texture(atlas.canvas,THREE.SRGBColorSpace):null;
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
 const atlas=surfaceAtlas(kind);
 if(!atlas)return;
 const finish=texture(atlas.canvas,THREE.SRGBColorSpace);
 const data=texture(atlas.dataCanvas,THREE.NoColorSpace);
 // A separate texture is created for each tank mesh group so the normal model
 // disposer can release the GPU resources safely during garage changes.
 root.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshPhysicalMaterial)return;
  if(o.material.emissiveIntensity>0)return;
  if(!o.geometry.getAttribute('uv'))return;
  o.material.map=finish;
  // Shared deterministic micrograin also affects reflected highlights and
  // raised finish without loading copied source-art textures or extra maps.
  o.material.roughnessMap=data;
  o.material.bumpMap=data;
  o.material.bumpScale=o.material.metalness>.5?.008:.0045;
  o.material.needsUpdate=true;
 });
 root.userData.surfaceMap=finish;
 root.userData.surfaceDataMap=data;
}
