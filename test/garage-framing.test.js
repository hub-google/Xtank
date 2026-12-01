import test from 'node:test';
import assert from 'node:assert/strict';
import {garageCameraDistance,garageOrbitDistance} from '../src/garage-framing.js';

test('garage camera fits every tank bounding sphere in wide and narrow canvases',()=>{
 for(const radius of [0.5,1,1.5,2.5]){
  for(const aspect of [0.65,1,2,4]){
   const distance=garageCameraDistance(radius,40,aspect);
   const verticalHalf=20*Math.PI/180;
   const horizontalHalf=Math.atan(Math.tan(verticalHalf)*aspect);
   assert.ok(distance*Math.sin(Math.min(verticalHalf,horizontalHalf))>=radius*1.19);
  }
 }
});
test('garage preview fills more vertical space than the previous distant fixed camera',()=>{
 const distance=garageCameraDistance(1.5,40,3);
 assert.ok(distance<9,'preview should be closer than the former fixed-distance camera');
});
test('garage framing rejects impossible bounds instead of producing invalid camera matrices',()=>{
 assert.throws(()=>garageCameraDistance(0,40,2),RangeError);
 assert.throws(()=>garageCameraDistance(1,0,2),RangeError);
 assert.throws(()=>garageCameraDistance(1,40,0),RangeError);
});

test('exact orbit fitting preserves margins at every yaw, including narrow canvases',()=>{
 const profile=[[.78,-.24],[.65,.27],[.26,.46],[.82,0]];
 const sy=.45,cy=Math.sqrt(1-sy*sy),tanV=Math.tan(38*Math.PI/360),padding=1.07;
 for(const aspect of [.68,1.3,2.8]){
  const distance=garageOrbitDistance(profile,38,aspect,sy,padding);
  for(let i=0;i<360;i++){
   const a=i*Math.PI/180;
   for(const [r,y] of profile){
    const along=r*Math.cos(a),right=r*Math.sin(a);
    const depth=distance-y*sy-along*cy,up=y*cy-along*sy;
    assert.ok(depth>0);
    assert.ok(Math.abs(up)/(depth*tanV)<=1/padding+1e-8);
    assert.ok(Math.abs(right)/(depth*tanV*aspect)<=1/padding+1e-8);
   }
  }
 }
});
