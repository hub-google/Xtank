import * as THREE from 'three';

// Original, deterministic material artwork. No remote assets; the same
// material definitions work in Node geometry checks and browser rendering.
// Shared immutable texture sources avoid duplicating HD pixel data per obstacle.
const atlases=new Map();
export const mapTextureResolution=kind=>['marble','marble-dark','steelplate','armorplate','wood'].includes(kind)?1024:kind==='stone'?512:256;
const clamp=(v)=>Math.max(0,Math.min(255,Math.round(v)));
const hash=(x,y)=>{
 let n=Math.imul(x+101,374761393)+Math.imul(y+71,668265263);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
};
// Hash lattice lookup: generated once per period, not four integer hashes
// for every texel and noise octave. Keep identical periodic interpolation.
const lattices=new Map();
function lattice(period){
 let table=lattices.get(period);
 if(!table){table=new Float64Array(period*period);for(let y=0;y<period;y++)for(let x=0;x<period;x++)table[y*period+x]=hash(x,y);lattices.set(period,table);}
 return table;
}
const smooth=(v)=>v*v*(3-2*v);
function noise(x,y,period){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
 const table=lattice(period),x0=(i%period+period)%period,y0=(j%period+period)%period,x1=(x0+1)%period,y1=(y0+1)%period;
 return (table[y0*period+x0]*(1-u)+table[y0*period+x1]*u)*(1-v)+(table[y1*period+x0]*(1-u)+table[y1*period+x1]*u)*v;
}
function atlas(kind){
 if(atlases.has(kind))return atlases.get(kind);
 const N=mapTextureResolution(kind),pixels=new Uint8Array(N*N*4),height=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,a=noise(u*8,v*8,8)-.5,b=noise(u*32,v*32,32)-.5,c=hash(x,y)-.5;
  let shade=0,relief=0,rgb=null;
  if(kind==='wood'){
   // Grain flows around irregular, elongated growth bands rather than a
   // uniform set of parallel stripes. Periodic noise keeps atlas edges seamless.
   const drift=(noise(u*4,v*8,8)-.5)*1.6+(noise(u*8,v*16,16)-.5)*.23;
   const growth=noise(u*4,v*32+drift,32)-.5;
   const fiber=noise(u*8,v*128+drift*3,128)-.5;
   const pore=Math.pow(Math.max(0,-fiber*2),5);
   const fine=noise(u*16,v*256+drift*5,256)-.5;
   // Dark latewood streaks vary along the grain, rather than a blurry uniform wash.
   const latewood=Math.max(0,-growth*2)**3*(.4+noise(u*8,v*16,16));
   // A warm, mid-tone veneer rather than a white grain mask. Broad figured
   // bands vary in both directions, so a low camera sees wood, not stripes.
   const figure=noise(u*5,v*18+drift*.65,18)-.5;
   shade=growth*20+figure*28+a*12+b*3+c*2+fiber*9+fine*5-pore*7-latewood*9;
   rgb=[184+shade,172+shade*.93,156+shade*.84];
   relief=growth*9+figure*5+fiber*9+fine*5-pore*5;
  }else if(kind==='marble'||kind==='marble-dark'){
   // Two warped, periodic mineral fields: branching veins and diffuse clouds.
   // Dark marble has real light-colored veins, not black paint over gray noise.
   // Irregular mineral boundaries from warped noise, rather than periodic
   // sine ridges that looked like artificial waves in the actual game.
   const dx=(noise(u*4,v*4,4)-.5)*2.1,dy=(noise(u*4+1.7,v*4+2.1,4)-.5)*2.1;
   const field=noise(u*7+dx,v*7+dy,7)*.75+noise(u*14+dx*2,v*14+dy*2,14)*.25;
   const secondary=noise(u*13+dy,v*13-dx,13);
   const thin=Math.exp(-Math.pow((field-.52)/.022,2));
   const diffuse=Math.exp(-Math.pow((field-.52)/.13,2));
   const branch=Math.exp(-Math.pow((secondary-.47)/.025,2));
   const fracture=noise(u*29+dx*1.8,v*29+dy*1.8,29);
   const fleck=Math.exp(-Math.pow((fracture-.53)/.012,2))*.16;
   const vein=(thin*.42+diffuse*.25+branch*.15+fleck)*(.4+noise(u*8,v*8,8));
   const cloud=noise(u*4,v*4,4)-.5,grain=a*12+b*7+c*3;
   if(kind==='marble-dark'){
    // Diffuse mineral clouds instead of a luminous-looking thin cyan line.
    const mottling=noise(u*16,v*16,16)-.5;
    const mineral=Math.pow(Math.max(0,cloud+.32),2)*105+Math.max(0,mottling)*38+vein*24;
    // Less green haze and a finer neutral mineral edge on dark polished stone.
    const calcite=thin*(.16+noise(u*17,v*17,17))*8;
    rgb=[14+grain*.64+mineral*.75+calcite,21+grain*.76+mineral*.83+calcite,22+grain*.70+mineral*.84+calcite];
   }else{
    const mottling=noise(u*16,v*16,16)-.5;
    const mineral=vein*32+cloud*52+mottling*26;
    rgb=[224-mineral+grain,222-mineral+grain,214-mineral*.90+grain];
   }
   relief=b*5-vein*4;
  }else if(kind==='armorplate'){
   // Large individual steel panels, machined seams, round raised rivets,
   // directional wear and edge grime. Relief is independent of color.
   const sx=u*2%1,sy=v*2%1,edge=Math.min(sx,sy,1-sx,1-sy);
   const rivet=Math.hypot(Math.min(Math.abs(sx-.085),Math.abs(sx-.915)),Math.min(Math.abs(sy-.085),Math.abs(sy-.915)));
   const dome=rivet<.038?Math.sqrt(Math.max(0,1-(rivet/.038)**2)):0;
   const recess=Math.exp(-Math.pow((rivet-.045)/.011,2));
   const seam=edge<.013?1:0,grime=Math.exp(-edge*27);
   const scratches=Math.max(0,noise(u*64,v*4,64)-.70)*35;
   const oxidation=noise(u*16,v*16,16)-.5;
   const seamWear=Math.exp(-Math.max(0,edge-.019)*92)*(.35+noise(u*32,v*32,32));
   shade=a*49+b*23+c*9+oxidation*27-seam*89-grime*39+dome*53-recess*20+scratches+(seam?0:seamWear*14);
   relief=b*14+c*3-seam*75+dome*98-recess*28;
  }else if(kind==='steelplate'){
   // Original railway floor: inset dark steel plates in worn, riveted
   // perimeter strips, not identical green squares divided by black lines.
   const px=u*128,py=v*128,sx=px%64,sy=py%64;
   const ex=Math.min(sx,64-sx),ey=Math.min(sy,64-sy),edge=Math.min(ex,ey);
   const border=edge<4.5,join=edge<.55;
   const horizontal=Math.hypot(Math.abs(ey-2.3),Math.abs((sx+6)%12-6));
   const vertical=Math.hypot(Math.abs(ex-2.3),Math.abs((sy+6)%12-6));
   const rivet=Math.min(horizontal,vertical);
   const dome=rivet<1.05?Math.sqrt(Math.max(0,1-(rivet/1.05)**2)):0;
   const oxidation=noise(u*16,v*16,16)-.5,wear=Math.max(0,noise(u*64,v*4,64)-.72)*27;
   const panelX=Math.floor(px/64),panelY=Math.floor(py/64);
   const panelTone=(hash(panelX,panelY)-.5)*22;
   const gray=border?194:138+panelTone+(noise(u*4,v*4,4)-.5)*27;
   const traffic=noise(u*4+1.7,v*4+.8,4);
   const scuff=Math.max(0,noise(u*8,v*48,48)-.65)*46*(.35+traffic*1.4);
   const rust=Math.max(0,noise(u*12,v*12,12)-.62)*Math.exp(-edge*.12)*45;
   const patina=a*45+b*25+c*10+oxidation*25+wear+scuff+dome*64-(join?40:0);
   rgb=[gray+patina*.91+rust,gray+patina+rust*.35,gray+(border?-5:5)+patina-rust*.5];
   relief=b*18+c*3+(border?20:0)-(join?37:0)+dome*60;
  }else if(kind==='stone'||kind==='plaster'){
   shade=a*25+b*20+c*10;relief=a*16+b*24+c*12;
   if(kind==='stone'){
    const sx=(u*128+Math.floor(v*4)%2*16)%32,sy=(v*128)%32;
    const edge=Math.min(sx,sy,32-sx,32-sy);
    const blockX=Math.floor((u*128+Math.floor(v*4)%2*16)/32),blockY=Math.floor(v*4);
    const blockTone=(hash(blockX%4,blockY)-.5)*16;
    shade+=blockTone-Math.exp(-edge*1.4)*30;relief-=Math.exp(-edge*1.8)*32;
   }
  }else if(kind==='gravel'){
   const fracture=noise(u*64,v*64,64)-.5;
   shade=a*37+b*43+c*15+fracture*34;relief=b*70+fracture*50+c*16;
  }else if(kind==='tile'){
   const ridge=Math.cos(u*8*Math.PI*2),course=(v*128)%16;
   const edge=Math.min(course,16-course),joint=Math.exp(-edge*1.15);
   const tileVariation=(hash(Math.floor(u*8),Math.floor(v*8))-.5)*22;
   const weather=Math.max(0,noise(u*16,v*16,16)-.55)*40;
   shade=ridge*25+a*15+b*6+tileVariation-joint*42-weather;relief=ridge*41-joint*44;
  }else if(kind==='steel'){
   const brush=(hash(0,y)-.5)*15;
   shade=a*17+b*9+brush+c*6;relief=brush*.7+b*9;
  }else if(kind==='paper-sheet'){
   // Tiny directional pulp fibers and subtle paper stock variation.
   const fiber=noise(u*64,v*16,64)-.5;
   shade=14+a*5+b*4+c*10+fiber*9;relief=c*8+fiber*5;
  }else if(kind==='chip-mold'){
   // Matte molded epoxy, with a pin-one depression and mold grain.
   // UV-local label indentation is baked, not another mesh.
   const dot=Math.hypot(u-.14,v-.14),rim=Math.exp(-Math.pow((dot-.049)/.009,2));
   const dimple=dot<.042?Math.sqrt(Math.max(0,1-(dot/.042)**2)):0;
   // Engraved manufacturer-style neutral line work and serial glyphs.
   // This is fictional component artwork, not a real vendor logo.
   const label=(u>.28&&u<.76&&Math.abs(v-.35)<.008)||(u>.28&&u<.64&&Math.abs(v-.40)<.006);
   const gx=(u-.30)*29,gy=(v-.50)*44;
   const glyph=u>.30&&u<.72&&v>.50&&v<.57&&(gx%1<.13||gy%1<.15&&gx%1<.76);
   shade=a*8+b*7+c*14-dimple*50+rim*16+(label||glyph?25:0);
   relief=b*5+c*12-dimple*45+rim*9-(label||glyph?6:0);
  }else if(kind==='ceramic'){
   shade=a*5+b*4+c*3;relief=b*4;
  }else if(kind==='pcb'){
   // Subtle woven substrate and solder-mask texture; no glowing overlay.
   const weave=Math.sin(u*64*Math.PI*2)*Math.sin(v*64*Math.PI*2);
   // Fine etched substrate under the major geometry traces. Micro detail
   // is baked into the existing texture; no additional render objects.
   const sx=u*32,sy=v*32,fx=sx%1,fy=sy%1;
   // Repeating etched routing blocks: paired bus tracks, 45-degree bends,
   // plated vias and short junctions. Faint enough not to compete with cover.
   const bx=(u*8)%1,by=(v*8)%1;
   const route=(Math.abs(by-.22)<.023&&bx>.12&&bx<.72)||(Math.abs(by-.29)<.019&&bx>.12&&bx<.65)||(Math.abs(bx-by-.43)<.017&&bx>.65&&bx<.85)||(Math.abs(bx-.85)<.022&&by>.42&&by<.76);
   const trace=route||((Math.floor(sy)%4===1&&fy<.035&&fx<.8)||(Math.floor(sx)%5===2&&fx<.035&&fy>.2));
   const via=Math.hypot(bx-.12,by-.22)<.022||Math.hypot(bx-.85,by-.76)<.022;
   rgb=via?[223,217,183]:trace?[196+a*12,207+a*12,165+a*12]:[218+a*13+b*7+c*3+weave*2,218+a*13+b*7+c*3+weave*2,218+a*13+b*7+c*3+weave*2];
   relief=b*5+weave*2+(trace||via?7:0);
  }else{
   shade=a*17+b*13+c*8;relief=b*14+c*9;
  }
  const k=(y*N+x)*4;
  if(rgb){for(let i=0;i<3;i++)pixels[k+i]=clamp(rgb[i]);}else pixels[k]=pixels[k+1]=pixels[k+2]=clamp(218+shade);pixels[k+3]=255;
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
