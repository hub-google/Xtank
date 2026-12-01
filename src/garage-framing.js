// Fit procedural tank models consistently in the garage without changing game-world scale.
export function garageCameraDistance(radius, verticalFovDegrees, aspect, padding = 1.2) {
 if(!Number.isFinite(radius)||radius<=0)throw new RangeError('Tank bounding radius must be positive');
 if(!Number.isFinite(verticalFovDegrees)||verticalFovDegrees<=0||verticalFovDegrees>=180)throw new RangeError('Invalid vertical field of view');
 if(!Number.isFinite(aspect)||aspect<=0)throw new RangeError('Invalid preview aspect ratio');
 const verticalHalf=verticalFovDegrees*Math.PI/360;
 const horizontalHalf=Math.atan(Math.tan(verticalHalf)*aspect);
 return radius*padding/Math.sin(Math.min(verticalHalf,horizontalHalf));
}

// Exact perspective bounds for every 360-degree yaw, given radial and height
// coordinates around the turntable axis.
export function garageOrbitDistance(profile,verticalFovDegrees,aspect,elevationSin,padding=1.08){
 if(!Array.isArray(profile)||!profile.length)throw new RangeError('Missing vehicle profile');
 if(!Number.isFinite(elevationSin)||Math.abs(elevationSin)>=1)throw new RangeError('Invalid orbit elevation');
 garageCameraDistance(1,verticalFovDegrees,aspect,padding);
 const sy=elevationSin,cy=Math.sqrt(1-sy*sy),tv=Math.tan(verticalFovDegrees*Math.PI/360),th=tv*aspect;
 const horizontalFactor=Math.hypot(cy,padding/th);
 let required=0;
 for(const [r,y] of profile){
  if(!Number.isFinite(r)||r<0||!Number.isFinite(y))throw new RangeError('Invalid vertex profile');
  required=Math.max(required,y*sy+r*horizontalFactor,
    y*sy+r*cy+padding*Math.abs(y*cy-r*sy)/tv,
    y*sy-r*cy+padding*Math.abs(y*cy+r*sy)/tv);
 }
 return Math.max(.15,required+.025);
}
