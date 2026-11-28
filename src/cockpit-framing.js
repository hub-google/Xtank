import * as THREE from 'three';

// Frame the first-person tank using real model geometry, not a fixed y-offset.
// Meshes stay below the sightline even for tall designs such as the A sensor.
// Purely visual; never changes the tank's simulated collider or authority.
// Keep the tank nose recognizable without obscuring the entire battlefield.
export function placeFirstPersonModel(model,{scale=.68,distance=1.95,topClearance=.50}={}){
 if(!model?.isObject3D)throw new TypeError('Expected tank Object3D');
 if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(distance)||distance<=0||
    !Number.isFinite(topClearance)||topClearance<=0)throw new RangeError('Invalid cockpit framing');
 model.scale.setScalar(scale);
 model.position.set(0,-1.28,-distance);
 const bounds=new THREE.Box3().setFromObject(model);
 if(bounds.isEmpty())throw new Error('Cannot frame an empty tank model');
 // Shift only the cockpit visual; no user input or simulation positions are touched.
 model.position.y-=Math.max(0,bounds.max.y+topClearance);
 return model;
}
