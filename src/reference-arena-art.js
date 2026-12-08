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
   float haze=exp(-pow((y-.12)*5.2,2.0));float glow=exp(-pow((y-.19)*12.0,2.0))*pow(.5+.5*cos(a-1.1),20.0);
   vec3 c=vec3(.006,.012,.045)+vec3(.015,.09,.32)*bands*haze+vec3(.12,.36,.64)*glow;
   gl_FragColor=vec4(c,1.0);}`
 }));
 sky.position.set(width/2,0,depth/2);sky.renderOrder=-100;g.add(sky);
 const stone=applyMapFinish(new THREE.MeshStandardMaterial({color:0x4b525a,roughness:.96}),'stone',{repeatX:5,repeatY:2,bump:.13});
 // Exterior terrain stays outside the collision rectangle. Its irregular
 // profile replaces the invented station/building skyline.
 for(let side=0;side<4;side++){
  const span=side%2?depth:width;
  for(let i=0;i<12;i++){
   const r=span/12,along=(i+.5)*r;
   const h=12+8*Math.sin(i*2.3+side)+5*Math.cos(i*1.4);
   const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),stone);
   mesh.scale.set(side%2?12:r*.70,Math.max(8,h),side%2?r*.70:12);
   mesh.position.set(side===1?width+16:side===3?-16:along,0,side===0?-16:side===2?depth+16:along);
   mesh.receiveShadow=true;g.add(mesh);
  }
 }
 return g;
}
