import * as THREE from 'three';

// Distinct bright core and translucent expanding corona. Both are part of the
// real scene and are created only from an accepted simulation fire event.
export function createMuzzleFlash(color,yaw,size=.2){
 const mesh=new THREE.Mesh(
  new THREE.ConeGeometry(size*.65,size*2.6,12),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.92,depthWrite:false,blending:THREE.AdditiveBlending})
 );
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)));
 const corona=new THREE.Mesh(
  new THREE.SphereGeometry(size*.88,10,8),
  new THREE.MeshBasicMaterial({color:0xfff2cf,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending})
 );
 return {mesh,corona};
}

// QA can capture a real post-render frame only when a real event's living
// effect geometry is in the camera frustum. No writes to simulation state.
export function visibleCombatEffect(effect,camera){
 if(!effect?.mesh||effect.life<=0||!effect.mesh.visible||!effect.mesh.parent)return false;
 const p=effect.mesh.getWorldPosition(new THREE.Vector3()).project(camera);
 return Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x)<.97&&Math.abs(p.y)<.97&&p.z>=-1&&p.z<=1;
}
