import * as THREE from 'three';

// Distinct bright core and translucent expanding corona. Both are part of the
// real scene and are created only from an accepted simulation fire event.
export function createMuzzleFlash(color,yaw,size=.2){
 const mesh=new THREE.Mesh(
  new THREE.ConeGeometry(size*.45,size*2.2,12),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})
 );
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)));
 const corona=new THREE.Mesh(
  new THREE.SphereGeometry(size*.38,10,8),
  new THREE.MeshBasicMaterial({color:0xffe4b3,transparent:true,opacity:.52,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})
 );
 return {mesh,corona};
}

// QA can capture a real post-render frame only when a real event's living
// effect geometry is in the camera frustum. No writes to simulation state.
export function visibleCombatEffect(effect,camera){
 if(!effect?.mesh||effect.life<=0||!effect.mesh.visible||!effect.mesh.parent)return false;
 for(let parent=effect.mesh;parent;parent=parent.parent)if(!parent.visible)return false;
 if(effect.mesh.material?.opacity===0)return false;
 const p=effect.mesh.getWorldPosition(new THREE.Vector3()).project(camera);
 return Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x)<.97&&Math.abs(p.y)<.97&&p.z>=-1&&p.z<=1;
}

// Visual lifetimes use monotonic time rather than the number of rendered
// frames. A 200 ms flash cannot linger for seconds on a slow GPU.
export function effectStep(effect,now){
 const start=Number.isFinite(effect.bornAt)?effect.bornAt:now;
 const previous=Number.isFinite(effect.updatedAt)?effect.updatedAt:start;
 const age=Math.max(0,(now-start)/1000);
 const remaining=Math.max(0,effect.total-age);
 return {life:remaining,dt:Math.max(0,Math.min((now-previous)/1000,effect.life)),updatedAt:now};
}

// Position a flame in the actual barrel's coordinate frame, beyond the rim.
// Barrel assemblies may be independently recoiling and twin-barreled.
export function muzzleLocalPosition(barrel,offset=.07){
 const rim=barrel?.userData?.recoilParts?.at(-1);
 if(!rim||!barrel.parent)return null;
 return rim.position.clone().add(new THREE.Vector3(0,0,-offset));
}

// A hot opaque-looking inner flash, colored turbulent outer lobe and an
// expanding thin shockfront. Independent real-time lifetimes, bounded scale.
export function createExplosionLayers(color,power=1){
 const strength=Math.max(.6,Math.min(3,power));
 const layer=(geometry,col,opacity,life,expansion)=>{
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide}));
  return {mesh,life,total:life,opacity,expansion};
 };
 const core=layer(new THREE.IcosahedronGeometry(.21*strength,1),0xffe0a0,.77,.17,2.4);
 const lobe=layer(new THREE.IcosahedronGeometry(.29*strength,2),color,.40,.31,3.2);
 const front=layer(new THREE.SphereGeometry(.32*strength,20,12,0,Math.PI*2,0,Math.PI*.55),color,.19,.40,4.4);
 return [core,lobe,front];
}
