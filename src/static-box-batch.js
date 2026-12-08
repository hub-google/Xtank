import * as THREE from 'three';

// Replace repeated, static decorative box meshes with per-material instances.
// Preserve exact transforms, dimensions, materials and receiveShadow settings.
// Only explicitly non-shadow-casting direct children are eligible.
export function batchStaticBoxes(group,{includeShadowCasters=false}={}){
 const buckets=new Map();
 for(const node of group.children){
  if(!node.isMesh||node.isInstancedMesh||(node.castShadow&&!includeShadowCasters)||node.geometry.type!=='BoxGeometry'||Array.isArray(node.material)||node.children.length||!node.visible)continue;
  // Different UV orientations are different batches. The previous unit
  // box silently discarded the carefully rotated marble veins on chess tiles.
  const uv=node.geometry.getAttribute('uv');
  const uvKey=uv?Array.from(uv.array).join(','):'none';
  const key=node.material.uuid+':'+node.receiveShadow+':'+node.castShadow+':'+uvKey;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(node);
 }
 const result={before:0,after:0};
 for(const nodes of buckets.values()){
  if(nodes.length<3)continue;
  const geometry=new THREE.BoxGeometry(1,1,1);
  const uv=nodes[0].geometry.getAttribute('uv');
  if(uv)geometry.setAttribute('uv',uv.clone());
  const batch=new THREE.InstancedMesh(geometry,nodes[0].material,nodes.length);
  batch.name='static-decoration-batch';batch.castShadow=nodes[0].castShadow;batch.receiveShadow=nodes[0].receiveShadow;
  const scale=new THREE.Matrix4(),matrix=new THREE.Matrix4();
  for(let i=0;i<nodes.length;i++){
   const node=nodes[i],p=node.geometry.parameters;
   node.updateMatrix();
   scale.makeScale(p.width,p.height,p.depth);matrix.multiplyMatrices(node.matrix,scale);
   batch.setMatrixAt(i,matrix);
  }
  batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);batch.computeBoundingBox();batch.computeBoundingSphere();
  for(const node of nodes){group.remove(node);node.geometry.dispose();}
  group.add(batch);result.before+=nodes.length;result.after++;
 }
 return result;
}
