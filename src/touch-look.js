// Track only the look gesture that starts on the 3D canvas; virtual buttons
// have independent pointer captures and cannot rotate the camera.
export class TouchLookTracker{
 constructor(){this.pointerId=null;this.x=null;}
 begin(pointerId,x){
  if(this.pointerId!==null||!Number.isFinite(x))return false;
  this.pointerId=pointerId;this.x=x;return true;
 }
 move(pointerId,x){
  if(this.pointerId!==pointerId||!Number.isFinite(x))return 0;
  const change=x-this.x;
  this.x=x;
  return Math.max(-150,Math.min(150,change));
 }
 end(pointerId){
  if(this.pointerId!==pointerId)return false;
  this.pointerId=null;this.x=null;return true;
 }
 reset(){this.pointerId=null;this.x=null;}
}
