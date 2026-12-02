import * as THREE from 'three';

// Authored recessed-looking seams laid directly on actual armor faces. No
// floating labels, silhouette-changing boxes or changes to game collision.
function seamMesh(faces,baseMaterial){
 const positions=[],colors=[];
 const dark=baseMaterial.color.clone().multiplyScalar(.29);
 const edge=baseMaterial.color.clone().lerp(new THREE.Color(0xd7e1e6),.30);
 function triangle(a,b,c,color){for(const p of [a,b,c]){positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);}}
 function ring(points,center,normal,outer,inner,color,lift){
  const outerPoints=points.map(p=>p.clone().lerp(center,outer).addScaledVector(normal,lift));
  const innerPoints=points.map(p=>p.clone().lerp(center,inner).addScaledVector(normal,lift));
  for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length;
   triangle(outerPoints[i],outerPoints[j],innerPoints[j],color);
   triangle(outerPoints[i],innerPoints[j],innerPoints[i],color);
  }
 }
 for(const face of faces){
  const points=face.points,center=points.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/points.length);
  const normal=face.normal.clone().normalize();
  if(normal.lengthSq()<.9)continue;
  ring(points,center,normal,.16,.188,dark,.0018);
  ring(points,center,normal,.188,.201,edge,.0021);
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const material=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,metalness:.28,roughness:.67,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='armor-panel-seams';mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}
const point=(array,i)=>new THREE.Vector3(array[i*3],array[i*3+1],array[i*3+2]);
export function addWedgePanelSeams(host,points){
 const faces=[];
 for(const i of [0,2,4,6]){
  const j=(i+1)%8;
  const corners=[point(points,8+i),point(points,8+j),point(points,16+j),point(points,16+i)];
  const normal=new THREE.Vector3().subVectors(corners[1],corners[0]).cross(new THREE.Vector3().subVectors(corners[3],corners[0]));
  const center=corners.reduce((sum,p)=>sum.add(p),new THREE.Vector3());
  if(normal.x*center.x+normal.z*center.z<0)normal.negate();
  faces.push({points:corners,normal});
 }
 faces.push({points:Array.from({length:8},(_,i)=>point(points,24+i)),normal:new THREE.Vector3(0,1,0)});
 const mesh=seamMesh(faces,host.material);if(mesh)host.add(mesh);return mesh;
}
export function addCylinderPanelSeams(host,rTop,rBottom,height,segments){
 const faces=[];
 const p=(r,y,i)=>new THREE.Vector3(r*Math.sin(i*Math.PI*2/segments),y,r*Math.cos(i*Math.PI*2/segments));
 // Every other facet gets an inset panel, aligned to the existing frustum.
 for(let i=0;i<segments;i+=2){
  const points=[p(rBottom,-height/2,i),p(rBottom,-height/2,i+1),p(rTop,height/2,i+1),p(rTop,height/2,i)];
  const normal=new THREE.Vector3().subVectors(points[1],points[0]).cross(new THREE.Vector3().subVectors(points[3],points[0]));
  const center=points.reduce((sum,v)=>sum.add(v),new THREE.Vector3());
  if(normal.x*center.x+normal.z*center.z<0)normal.negate();
  faces.push({points,normal});
 }
 const mesh=seamMesh(faces,host.material);if(mesh)host.add(mesh);return mesh;
}
