import test from 'node:test';
import assert from 'node:assert/strict';
import {garageCameraDistance} from '../src/garage-framing.js';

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
