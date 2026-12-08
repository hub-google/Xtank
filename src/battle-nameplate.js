// Relative allegiance, not absolute team paint. Keep spectator team colors.
export function battleIdentity(t,own,mode,spectating=false,teamColor=0xffffff){
 const team=Number.isInteger(t.team)?t.team+1:0;
 if(spectating)return {relation:'第'+team+'隊',color:teamColor,kind:'team',symbol:'■'};
 if(t.id===own?.id)return {relation:'自己',color:0xffdf65,kind:'self',symbol:'▼'};
 if(mode!=='FFA'&&t.team===own?.team)return {relation:'友軍',color:0x6cbaff,kind:'ally',symbol:'■'};
 return {relation:'敵軍',color:0xff646c,kind:'enemy',symbol:'◆'};
}
// Perspective projection gives a stable CSS-pixel plate height even when a tank
// is far away. Camera-space depth (not Euclidean distance) is required.
export function plateWorldScale(depth,fov,viewportHeight,widthPx,heightPx){
 if(!(depth>0&&viewportHeight>0))return null;
 const unitsPerPixel=2*depth*Math.tan(fov*Math.PI/360)/viewportHeight;
 return {width:widthPx*unitsPerPixel,height:heightPx*unitsPerPixel};
}
// Fast conservative camera-to-hull occlusion against authoritative map solids.
// No geometry traversal, GPU readback or hidden-enemy marker through buildings.
export function tankLabelOccluded(camera,target,obstacles){
 const d={x:target.x-camera.x,y:target.y-camera.y,z:target.z-camera.z};
 for(const o of obstacles||[]){
  if(!(o.height>0))continue;
  let lo=0,hi=1;
  const slab=(origin,delta,min,max)=>{
   if(Math.abs(delta)<1e-8)return origin>=min&&origin<=max;
   let a=(min-origin)/delta,b=(max-origin)/delta;if(a>b)[a,b]=[b,a];
   lo=Math.max(lo,a);hi=Math.min(hi,b);return lo<=hi;
  };
  if(!slab(camera.y,d.y,0,o.height))continue;
  if(o.type==='circle'){
   const ox=camera.x-o.x,oz=camera.z-o.z,A=d.x*d.x+d.z*d.z,B=2*(ox*d.x+oz*d.z),C=ox*ox+oz*oz-o.r*o.r;
   if(A<1e-8){if(C>0)continue;}
   else{const disc=B*B-4*A*C;if(disc<0)continue;const s=Math.sqrt(disc);lo=Math.max(lo,(-B-s)/(2*A));hi=Math.min(hi,(-B+s)/(2*A));}
  }else if(!slab(camera.x,d.x,o.x1,o.x2)||!slab(camera.z,d.z,o.z1,o.z2))continue;
  if(lo<=hi&&hi>.001&&lo<.985)return true;
 }
 return false;
}
