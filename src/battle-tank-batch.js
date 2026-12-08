import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Battle-only static batching. The garage/inspection asset and all named
// parts remain untouched. Recoil, tread, wheel, radar and glow references
// are protected; merge only opaque sibling leaves with identical material.
export function batchBattleTank(root){
 const {wheels=[],barrels=[],engineGlows=[],radar,fanRotor}=root.userData;
 const protectedNodes=new Set([...wheels,...barrels,...engineGlows,radar,fanRotor]);
 for(const barrel of barrels)for(const p of barrel.userData.recoilParts||[])protectedNodes.add(p);
 const geometryRefs=new Map();
 root.traverse(o=>{if(o.geometry)geometryRefs.set(o.geometry,(geometryRefs.get(o.geometry)||0)+1);});
 const stats={before:0,after:0};
 function visit(parent){
  for(const child of [...parent.children])visit(child);
  const buckets=new Map();
  for(const o of parent.children){
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.name||o.children.length||protectedNodes.has(o)||!o.visible||!o.frustumCulled||o.material?.transparent||Array.isArray(o.material)||!o.material||!o.geometry||geometryRefs.get(o.geometry)!==1||Object.keys(o.geometry.morphAttributes).length)continue;
   if(Object.keys(o.userData).length)continue;
   if(o.geometry.drawRange.start!==0||o.geometry.drawRange.count!==Infinity)continue;
   const attrs=Object.keys(o.geometry.attributes).sort();
   if(attrs.some(k=>o.geometry.attributes[k].isInterleavedBufferAttribute))continue;
   const sig=attrs.map(k=>{const at=o.geometry.attributes[k];return [k,at.itemSize,at.normalized,at.array.constructor.name].join(':');}).join('|');
   const key=[o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,sig].join('/');
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(o);
  }
  for(const nodes of buckets.values()){
   if(nodes.length<3)continue;
   const geometries=nodes.map(o=>{
    o.updateMatrix();
    const g=o.geometry.clone();g.applyMatrix4(o.matrix);g.clearGroups();
    if(!g.index){const count=g.getAttribute('position').count;const ix=count>65535?new Uint32Array(count):new Uint16Array(count);for(let i=0;i<count;i++)ix[i]=i;g.setIndex(new THREE.BufferAttribute(ix,1));}
    return g;
   });
   const merged=mergeGeometries(geometries,false);
   geometries.forEach(g=>g.dispose());
   if(!merged)continue;
   const m=new THREE.Mesh(merged,nodes[0].material);
   m.name='battle-static-detail-batch';m.castShadow=nodes[0].castShadow;m.receiveShadow=nodes[0].receiveShadow;
   m.renderOrder=nodes[0].renderOrder;m.layers.mask=nodes[0].layers.mask;
   merged.computeBoundingBox();merged.computeBoundingSphere();
   for(const o of nodes){parent.remove(o);o.geometry.dispose();}
   parent.add(m);stats.before+=nodes.length;stats.after++;
  }
 }
 visit(root);
 return stats;
}
