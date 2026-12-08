import * as THREE from 'three';

// Original, deterministic material artwork. No remote assets; the same
// material definitions work in Node geometry checks and browser rendering.
// Shared immutable texture sources avoid duplicating HD pixel data per obstacle.
const atlases=new Map();
export const mapTextureResolution=kind=>['marble','steelplate'].includes(kind)?1024:kind==='stone'?512:256;
const clamp=(v)=>Math.max(0,Math.min(255,Math.round(v)));
const hash=(x,y)=>{
 let n=Math.imul(x+101,374761393)+Math.imul(y+71,668265263);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
};
const smooth=(v)=>v*v*(3-2*v);
function noise(x,y,period){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
 const h=(a,b)=>hash((a%period+period)%period,(b%period+period)%period);
 return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v;
}
function atlas(kind){
 if(atlases.has(kind))return atlases.get(kind);
 const N=mapTextureResolution(kind),pixels=new Uint8Array(N*N*4),height=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,a=noise(u*8,v*8,8)-.5,b=noise(u*32,v*32,32)-.5,c=hash(x,y)-.5;
  let shade=0,relief=0;
  if(kind==='wood'){
   const grain=Math.sin((v*18+noise(u*4,v*8,8)*.50)*Math.PI*2);
   shade=grain*8+a*18+b*7+c*5;relief=grain*9+b*12;
  }else if(kind==='marble'){
   // Broad, irregular veins, not wood grain or uniform glossy plastic.
   const wave=Math.sin((u*2.2+v*1.4+noise(u*4,v*4,4)*.95+noise(u*12,v*12,12)*.22)*Math.PI*2);
   const vein=Math.pow(Math.max(0,1-Math.abs(wave)),5);
   shade=a*40+b*13+c*5-vein*92;relief=b*8-vein*6;
  }else if(kind==='steelplate'){
   const px=u*128,py=v*128;
   const seam=Math.min(px%64,py%64,64-px%64,64-py%64);const dx=(px%64)-7,dy=(py%64)-7;
   const rivet=Math.hypot(Math.min(Math.abs(dx),Math.abs(px%64-56)),Math.min(Math.abs(dy),Math.abs(py%64-56)));
   shade=a*45+b*21+c*11+(seam<2?-64:0)+(rivet<3?45:0);relief=b*18+(seam<2?-60:0)+(rivet<3?65:0);
  }else if(kind==='stone'||kind==='plaster'){
   shade=a*22+b*23+c*16;relief=a*20+b*33+c*20;
   if(kind==='stone'&&Math.min((u*128+Math.floor(v*4)%2*16)%32, (v*128)%32)<1){shade-=21;relief-=25;}
  }else if(kind==='gravel'){
   shade=a*24+b*33+c*36;relief=b*60+c*48;
  }else if(kind==='tile'){
   const ridge=Math.cos(u*8*Math.PI*2),course=(v*128)%16;
   shade=ridge*19+a*13+b*6+(course<2?-30:0);relief=ridge*35+(course<2?-40:0);
  }else if(kind==='steel'){
   const brush=(hash(0,y)-.5)*15;
   shade=a*17+b*9+brush+c*6;relief=brush*.7+b*9;
  }else if(kind==='ceramic'){
   shade=a*5+b*4+c*3;relief=b*4;
  }else if(kind==='pcb'){
   shade=a*11+b*7+c*5;relief=b*7;
  }else{
   shade=a*17+b*13+c*8;relief=b*14+c*9;
  }
  const k=(y*N+x)*4;
  pixels[k]=pixels[k+1]=pixels[k+2]=clamp(218+shade);pixels[k+3]=255;
  height[k]=height[k+1]=height[k+2]=clamp(128+relief);height[k+3]=255;
 }
 const make=(d,color)=>{const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
 const result={map:make(pixels,true),bumpMap:make(height,false)};atlases.set(kind,result);return result;
}
export function materialFinish(kind,repeatX=1,repeatY=1){
 const source=atlas(kind);
 const clone=t=>{const copy=t.clone();copy.repeat.set(repeatX,repeatY);copy.needsUpdate=true;return copy;};
 return {map:clone(source.map),bumpMap:clone(source.bumpMap)};
}
export function applyMapFinish(material,kind,{repeatX=1,repeatY=1,bump=.035}={}){
 if(material.map)return material;
 Object.assign(material,materialFinish(kind,repeatX,repeatY),{bumpScale:bump});
 material.needsUpdate=true;return material;
}
