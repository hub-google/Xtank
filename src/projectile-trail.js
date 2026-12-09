import * as THREE from 'three';

const COLORS={hurricane:0xffbe6d,vulcan:0xffefc8,death_knight:0xff657d,chemical:0x5dd5a0,plasma:0x819eff,ion_missile:0x61f3ee,flak:0xffb24c,flak_2:0x57bfff,flak_3:0xff6540,tomahawk:0xff995e};
const MAX_POINTS=9;
// Each update is synchronous; reuse scratch values across all trails rather
// than allocate seven vectors and a color for every projectile every frame.
const scratch={tint:new THREE.Color(),tangent:new THREE.Vector3(),view:new THREE.Vector3(),side:new THREE.Vector3(),edge:new THREE.Vector3(),eye:new THREE.Vector3(),up:new THREE.Vector3(0,1,0)};
export function trailStyle(kind,w){
 if(!w||w.mine||w.beam||w.hidden||kind==='roller')return null;
 const energy=['plasma','emp','ion_cannon','fireball'].includes(kind);
 const heavy=w.arc||w.proximity;
 return {color:w.color??COLORS[kind]??0xffc580,width:energy?.14:heavy?.13:w.homing?.10:.057,
  duration:energy?135:heavy?210:w.homing?190:95,length:energy?5.5:heavy?7:w.homing?7.5:4.0,opacity:energy?.83:heavy?.56:.66};
}

// Single indexed camera-facing ribbon following ACTUAL snapshot positions.
// Its history is bounded in both time and distance. No physics writes,
// procedural extra projectiles, fake homing paths or visible hidden mines.
export function createProjectileTrail(kind,w){
 const style=trailStyle(kind,w);if(!style)return null;
 const geometry=new THREE.BufferGeometry();
 const positions=new Float32Array(MAX_POINTS*2*3),colors=new Float32Array(MAX_POINTS*2*4),indices=[];
 for(let i=0;i<MAX_POINTS-1;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 geometry.setIndex(indices);geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage));geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);geometry.setDrawRange(0,0);
 const material=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:style.opacity,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,toneMapped:false});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='actual-projectile-trail';mesh.frustumCulled=true;mesh.visible=false;
 return {mesh,style,history:[]};
}
export function recordTrailPoint(history,style,position,now){
 const last=history.at(-1);
 // A discontinuous snapshot is not a physical path.
 if(last&&(now-last.time>style.duration||position.distanceTo(last.point)>style.length*2.2))history.length=0;
 if(!history.length||position.distanceToSquared(history.at(-1).point)>.0004)history.push({point:position.clone(),time:now});
 while(history.length>MAX_POINTS||history.length>1&&now-history[0].time>style.duration)history.shift();
 // Trim the oldest sample to the precise maximum tail length.
 let remaining=style.length,start=history.length-1;
 for(;start>0;start--){
  const segment=history[start].point.distanceTo(history[start-1].point);
  if(segment>=remaining){
   history[start-1].point.lerp(history[start].point,1-remaining/Math.max(segment,1e-6));
   start--;break;
  }
  remaining-=segment;
 }
 if(start>0)history.splice(0,start);
}
export function updateProjectileTrail(trail,projectile,camera,now,samples=null){
 const {mesh,history,style}=trail,position=projectile.position;
 if(!projectile.visible){history.length=0;mesh.visible=false;mesh.geometry.setDrawRange(0,0);return;}
 if(samples?.length){
  history.length=0;
  for(const sample of samples)if(now-sample.time<=style.duration)recordTrailPoint(history,style,sample.point,sample.time);
 }
 recordTrailPoint(history,style,position,now);
 const n=history.length;mesh.visible=n>=2;mesh.geometry.setDrawRange(0,Math.max(0,(n-1)*6));if(n<2)return;
 const pos=mesh.geometry.attributes.position,col=mesh.geometry.attributes.color;
 const bound=mesh.geometry.boundingSphere;bound.center.copy(position);bound.radius=0;
 const {tint,tangent,view,side,edge,eye,up}=scratch;
 tint.setHex(style.color);camera.getWorldPosition(eye);
 for(let i=0;i<n;i++){
  const p=history[i].point,phase=i/(n-1);
  tangent.subVectors(history[Math.min(n-1,i+1)].point,history[Math.max(0,i-1)].point);
  view.subVectors(eye,p);side.crossVectors(tangent,view);
  if(side.lengthSq()<1e-9){side.crossVectors(tangent,up);if(side.lengthSq()<1e-9)side.set(1,0,0);}
  // Keep a distant genuine path readable, with a strict world-space cap.
  const depth=p.distanceTo(eye);
  // Perspective-aware floor for thin trails. At the normal chase distance
  // the existing shape is retained; farther away a 3px/1080p target avoids
  // subpixel loss, bounded by the original .32 world-unit maximum.
  const pixelFloor=depth*Math.tan((camera.fov||60)*Math.PI/360)*3/1080;
  const width=Math.min(.32,Math.max(style.width,pixelFloor));
  side.normalize().multiplyScalar(width*(.08+phase*.92));
  // Normal alpha blending remains colored against bright marble/paper,
  // where additive blending formerly disappeared into white. Only real
  // history is rendered; opacity fades continuously toward the old end.
  const shade=.66+.34*phase,alpha=.04+.96*phase*phase;
  for(let j=0;j<2;j++){edge.copy(p).addScaledVector(side,j?1:-1);pos.setXYZ(i*2+j,edge.x,edge.y,edge.z);col.setXYZW(i*2+j,tint.r*shade,tint.g*shade,tint.b*shade,alpha);bound.radius=Math.max(bound.radius,bound.center.distanceTo(edge));}
 }
 pos.needsUpdate=true;col.needsUpdate=true;
}
