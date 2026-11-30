// Keep turn input within the authoritative WebSocket validator's ±2π bounds.
export function normalizeAimYaw(angle){
 if(!Number.isFinite(angle))return 0;
 return Math.atan2(Math.sin(angle),Math.cos(angle));
}
// Aim from the actual spawn at the populated arena, not out toward a bare wall.
// Both first-person clients and the authoritative combat core share the yaw
// convention: forward is (-sin(yaw), -cos(yaw)).
export function headingToward(x,z,targetX,targetZ){
 if(![x,z,targetX,targetZ].every(Number.isFinite))throw Error('INVALID_HEADING_TARGET');
 if(Math.hypot(x-targetX,z-targetZ)<1e-5)return 0;
 return normalizeAimYaw(Math.atan2(-(targetX-x),-(targetZ-z)));
}
// Retain existing protocol/diagnostics mode IDs, expose only two player views.
export const CAMERA_MODES=Object.freeze([4,2]);
export const CAMERA_VIEWS=Object.freeze({
 4:Object.freeze({name:'第一人稱・近距',distance:-.3,height:1.2}),
 2:Object.freeze({name:'第一人稱・俯視',distance:8,height:22})
});
export function cameraPose(player,mode){
 if(!CAMERA_MODES.includes(mode))throw Error('INVALID_CAMERA_MODE');
 const preset=CAMERA_VIEWS[mode],angle=normalizeAimYaw(player.aimYaw||0);
 const dx=Math.sin(angle),dz=Math.cos(angle);
 return {
  position:{x:player.x+dx*preset.distance,y:preset.height,z:player.z+dz*preset.distance},
  target:mode===4?{x:player.x-dx*15,y:1.2,z:player.z-dz*15}:{x:player.x-dx*5,y:0,z:player.z-dz*5}
 };
}
