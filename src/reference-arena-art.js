import * as THREE from 'three';
import {applyMapFinish} from './map-materials.js';
// The supplied original screenshots show dark negative space around the
// tabletop and chessboard, not a bright room or collectible diorama.
// The railway reference instead has cold metallic terrain and a blue sky.
export function createReferenceBackdrop(mapId,width,depth){
 const g=new THREE.Group();g.name='reference-exterior-'+mapId;g.userData={collidable:false,theme:mapId};
 if(mapId!=='railway')return g;
 const sky=new THREE.Mesh(new THREE.SphereGeometry(Math.max(width,depth)*1.65,48,24),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec3 vDirection;void main(){vec3 d=normalize(vDirection);float a=atan(d.z,d.x);float y=d.y;
   float bands=pow(.5+.5*sin(a*7.0+sin(a*3.0)*2.0+y*5.0),5.0);
   float haze=exp(-pow((y-.12)*5.2,2.0));float glow=exp(-pow((y-.14)*10.0,2.0))*pow(.5+.5*cos(a+.22),34.0);
   vec3 c=vec3(.006,.012,.045)+vec3(.025,.12,.43)*bands*haze+vec3(.23,.46,.72)*glow;
   gl_FragColor=vec4(c,1.0);}`
 }));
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
   uv.push(u*3,v);const tint=.65+.20*Math.sin(u*29+v*15)+.14*Math.cos(u*113-v*25);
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
