import test from 'node:test';
import assert from 'node:assert/strict';
import {fitMapField} from '../src/map-geometry.js';
test('lobby and HUD world units use the same scale on both axes, reserving space outside the field',()=>{
 for(const [w,h,x,z] of [[192,128,300,300],[240,160,300,300],[205,113,600,200],[110,175,200,600]]){
  const f=fitMapField(w,h,x,z);
  assert.ok(Math.abs(f.width/x-f.height/z)<1e-12);
  assert.equal(f.left+f.width/2,w/2);
  assert.equal(f.top+f.height/2,h/2);
  assert.ok(f.left>=0&&f.top>=0);
 }
 assert.deepEqual(fitMapField(192,128,300,300),{scale:128/300,width:128,height:128,left:32,top:0});
});
