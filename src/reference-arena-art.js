import * as THREE from 'three';
import {applyMapFinish} from './map-materials.js';
// The supplied original screenshots show dark negative space around the
// tabletop and chessboard, not a bright room or collectible diorama.
// The railway reference instead has cold metallic terrain and a blue sky.
let skyAtlas;
function railwaySkyTexture(){
 if(!skyAtlas){
  const W=512,H=256,pixels=new Uint8Array(W*H*4);
  const clamp=v=>Math.max(0,Math.min(255,Math.round(v*255)));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const u=(i+.5)/W,v=(j+.5)/H,phi=u*Math.PI*2,theta=v*Math.PI;
   // THREE SphereGeometry uses x=-cos(phi)*sin(theta), z=sin(phi)*sin(theta).
   const a=Math.atan2(Math.sin(phi),-Math.cos(phi)),y=Math.cos(theta);
   const haze=Math.exp(-1*((y-.12)*5.2)**2),band=(.5+.5*Math.sin(a*7+Math.sin(a*3)*2+y*5))**5;
   const core=Math.exp(-1*((y-.14)*13)**2)*(.5+.5*Math.cos(a+.22))**45;
   const halo=Math.exp(-1*((y-.14)*7)**2)*(.5+.5*Math.cos(a+.22))**14;
   const wisp=(.5+.5*Math.sin(a*17+y*21+Math.sin(a*9)*2))**7*haze;
   const p=(j*W+i)*4;
   pixels[p]=clamp(.006+.025*band*haze+.22*core+.06*halo+.013*wisp);
   pixels[p+1]=clamp(.012+.12*band*haze+.48*core+.18*halo+.038*wisp);
   pixels[p+2]=clamp(.045+.43*band*haze+.72*core+.28*halo+.10*wisp);
   pixels[p+3]=255;
  }
  skyAtlas=new THREE.DataTexture(pixels,W,H,THREE.RGBAFormat);
  // Sphere UV v=1 at north; byte row zero above is north, so flip upload.
  skyAtlas.flipY=true;skyAtlas.colorSpace=THREE.SRGBColorSpace;
  skyAtlas.wrapS=THREE.RepeatWrapping;skyAtlas.magFilter=THREE.LinearFilter;skyAtlas.minFilter=THREE.LinearFilter;
 }
 const copy=skyAtlas.clone();copy.needsUpdate=true;return copy;
}
export function createReferenceBackdrop(mapId,width,depth){
 const g=new THREE.Group();g.name='reference-exterior-'+mapId;g.userData={collidable:false,theme:mapId};
 if(mapId!=='railway')return g;
 // Bake the sky glow in a small equirectangular texture once. The old
 // fragment shader evaluated trig/pow/exp for every sky pixel every frame.
 // Reuse an identical sky atlas across map rebuilds, but give each mesh a
 // disposable texture clone so level cleanup does not break the next game.
 const sky=new THREE.Mesh(new THREE.SphereGeometry(Math.max(width,depth)*1.65,32,16),
  new THREE.MeshBasicMaterial({map:railwaySkyTexture(),side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));
 sky.position.set(width/2,0,depth/2);sky.renderOrder=-100;g.add(sky);
 // Continuous stratified rock walls replace the repeated boulder silhouettes.
 // Everything is outside the collision rectangle, with no invisible obstacles.
 const stone=applyMapFinish(new THREE.MeshStandardMaterial({color:0x72776f,roughness:.94,vertexColors:true,side:THREE.DoubleSide}),'gravel',{repeatX:7,repeatY:3,bump:.16});
 for(let side=0;side<4;side++){
  const span=side%2?depth:width,cols=144,rows=12,pos=[],uv=[],colors=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,t=u*span;
   const height=24+7*Math.sin(u*13+side)+4.2*Math.sin(u*31+side*1.7)+2.8*Math.cos(u*79);
   const strata=Math.sin(u*68+v*16+Math.sin(u*9)*2)*2.3+Math.sin(u*173-v*31)*1.15;
   const out=2+v*18+Math.max(0,strata)*v,along=t+(j%2?.15:0);
   const y=-.2+height*v+strata*Math.sin(v*Math.PI)*.72;
   pos.push(side===1?width+out:side===3?-out:along,y,side===0?-out:side===2?depth+out:along);
   uv.push(u*3,v);const tint=.61+.20*Math.sin(u*29+v*15)+.14*Math.cos(u*113-v*25)+.09*Math.sin(u*61-v*9);
   colors.push(tint,tint,tint*1.04);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=j*(cols+1)+i,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
  const wall=new THREE.Mesh(geo,stone);wall.name='railway-continuous-rock-wall-'+side;wall.receiveShadow=true;g.add(wall);
 }
 return g;
}

// Seoul needs a readable daylight horizon, not a uniform gray-blue void.
// Vertex colors are baked once; no procedural per-pixel sky effects.
export function createSeoulSky(width,depth){
 const geo=new THREE.SphereGeometry(Math.max(width,depth)*1.55,24,12);
 const pos=geo.getAttribute('position'),colors=[];
 const horizon=new THREE.Color(0xc5d0d1),zenith=new THREE.Color(0x557fa7);
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)/geo.parameters.radius,t=Math.max(0,Math.min(1,y*1.5));
  const c=horizon.clone().lerp(zenith,Math.sqrt(t));colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));
 mesh.name='seoul-daylight-sky';mesh.position.set(width/2,0,depth/2);mesh.renderOrder=-100;return mesh;
}
