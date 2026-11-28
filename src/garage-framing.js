// Fit procedural tank models consistently in the garage without changing game-world scale.
export function garageCameraDistance(radius, verticalFovDegrees, aspect, padding = 1.2) {
 if(!Number.isFinite(radius)||radius<=0)throw new RangeError('Tank bounding radius must be positive');
 if(!Number.isFinite(verticalFovDegrees)||verticalFovDegrees<=0||verticalFovDegrees>=180)throw new RangeError('Invalid vertical field of view');
 if(!Number.isFinite(aspect)||aspect<=0)throw new RangeError('Invalid preview aspect ratio');
 const verticalHalf=verticalFovDegrees*Math.PI/360;
 const horizontalHalf=Math.atan(Math.tan(verticalHalf)*aspect);
 return radius*padding/Math.sin(Math.min(verticalHalf,horizontalHalf));
}
