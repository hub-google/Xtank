import {headingToward} from './camera-presets.js';
// Only a local pilot respawn reorients the camera. Remote deaths, spectators and
// non-first-person perspectives must retain the user's existing view.
export function yawAfterPlayerRespawn(event,currentYaw,{cameraMode,spectating,width,depth}){
 if(event?.type!=='respawn'||event.id!=='player'||spectating||![3,4,2].includes(cameraMode))
  return currentYaw;
 return headingToward(event.x,event.z,width/2,depth*.36);
}
