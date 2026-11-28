import test from 'node:test';
import assert from 'node:assert/strict';
import {TouchLookTracker} from '../src/touch-look.js';
import {normalizeAimYaw} from '../src/camera-presets.js';
test('touch drag emits incremental look deltas only for its owning pointer',()=>{
 const look=new TouchLookTracker();
 assert.equal(look.begin(4,100),true);
 assert.equal(look.begin(5,500),false,'second finger should not replace the first');
 assert.equal(look.move(5,560),0,'unrelated finger should not change camera');
 assert.equal(look.move(4,125),25);
 assert.equal(look.move(4,140),15,'deltas should not be measured from drag origin');
 assert.equal(look.end(5),false);
 assert.equal(look.move(4,110),-30);
 assert.equal(look.end(4),true);
 assert.equal(look.move(4,220),0);
});
test('large touch swipe is capped and repeated drags keep heading finite',()=>{
 const look=new TouchLookTracker();let yaw=0;
 assert.equal(look.begin(1,0),true);
 for(let i=1;i<=200;i++){yaw=normalizeAimYaw(yaw-look.move(1,220*i)*.006);assert.ok(yaw<=Math.PI&&yaw>=-Math.PI);}
 assert.equal(look.end(1),true);
});
test('touch reset on lost focus discards pending swipe',()=>{
 const look=new TouchLookTracker();look.begin(8,20);look.reset();
 assert.equal(look.move(8,200),0);
 assert.equal(look.begin(9,10),true);
 assert.equal(look.move(9,20),10);
});
