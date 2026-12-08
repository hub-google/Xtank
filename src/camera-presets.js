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
// Classic chase camera is the default; existing two modes remain available.
export const CAMERA_MODES=Object.freeze([3,4,2]);
export const CAMERA_VIEWS=Object.freeze({
 3:Object.freeze({name:'第三人稱・原版追蹤',distance:7,height:3.7}),
 4:Object.freeze({name:'第一人稱・近距',distance:-.3,height:1.2}),
 2:Object.freeze({name:'第三人稱・俯視',distance:8,height:10})
});
// Shorten only the overhead camera's backward offset at the board edge.
// Keep the target, height and horizontal heading unchanged: clipping one
// axis independently would yaw the view away from the aim near a corner.
function overheadDistance(player,dx,dz,distance,arena){
 const margin=.5;
 const room=(center,direction,extent)=>direction>0
  ? (extent-margin-center)/direction
  : direction<0?(margin-center)/direction:Infinity;
 return Math.max(0,Math.min(distance,room(player.x,dx,arena.width),room(player.z,dz,arena.depth)));
}
// Conservative obstacle sweep: the chase lens may approach the tank but
// cannot cross a solid footprint. Existing aim direction is unchanged.
function chaseDistance(player,dx,dz,distance,arena,height){
 if(!Array.isArray(arena?.obstacles))return distance;
 const margin=.28;
 for(let d=.25;d<=distance+.25;d+=.25){
  const s=Math.min(d,distance),x=player.x+dx*s,z=player.z+dz*s,y=1.5+(height-1.5)*s/Math.max(distance,.01);
  if(arena.obstacles.some(o=>o.height+margin>=y&&(o.type==='circle'
    ?Math.hypot(x-o.x,z-o.z)<o.r+margin
    :x>o.x1-margin&&x<o.x2+margin&&z>o.z1-margin&&z<o.z2+margin)))return Math.max(0,s-.5);
 }
 return distance;
}
export function cameraPose(player,mode,arena=null,zoom=1){
 if(!CAMERA_MODES.includes(mode))throw Error('INVALID_CAMERA_MODE');
 const base=CAMERA_VIEWS[mode],scale=mode===4?1:Math.max(.55,Math.min(2,Number.isFinite(zoom)?zoom:1));
 const preset={...base,distance:base.distance*scale,height:1.2+(base.height-1.2)*scale},angle=normalizeAimYaw(player.aimYaw||0);
 const dx=Math.sin(angle),dz=Math.cos(angle);
 const bounded=mode!==4&&arena?overheadDistance(player,dx,dz,preset.distance,arena):preset.distance;
 const distance=mode===3?chaseDistance(player,dx,dz,bounded,arena,preset.height):bounded;
 return {
  position:{x:player.x+dx*distance,y:preset.height,z:player.z+dz*distance},
  target:mode===4?{x:player.x-dx*15,y:1.2,z:player.z-dz*15}:mode===3?{x:player.x-dx*14,y:2.1,z:player.z-dz*14}:{x:player.x-dx*5,y:0,z:player.z-dz*5}
 };
}
