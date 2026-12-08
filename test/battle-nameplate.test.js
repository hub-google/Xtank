import test from 'node:test';
import assert from 'node:assert/strict';
import {battleIdentity,plateWorldScale,tankLabelOccluded} from '../src/battle-nameplate.js';
test('relative colors work regardless of team assignment, FFA and spectators',()=>{
 const me={id:'player',team:1},ally={id:'a',team:1},enemy={id:'b',team:0};
 assert.equal(battleIdentity(me,me,'TDM').kind,'self');
 assert.equal(battleIdentity(ally,me,'TDM').color,0x6cbaff);
 assert.equal(battleIdentity(enemy,me,'TDM').color,0xff646c);
 assert.equal(battleIdentity(ally,me,'FFA').kind,'enemy');
 assert.equal(battleIdentity(enemy,me,'TDM',true,0x123456).color,0x123456);
});
test('pixel dimensions are stable at arbitrary perspective distances',()=>{
 for(const distance of [3,15,60,150]){const s=plateWorldScale(distance,60,1080,208,50);assert.ok(Math.abs(s.width*1080/(2*distance*Math.tan(Math.PI/6))-208)<1e-8);assert.ok(Math.abs(s.height*1080/(2*distance*Math.tan(Math.PI/6))-50)<1e-8);}
 assert.equal(plateWorldScale(-1,60,1080,208,50),null);
});
test('solid box and cylinder hide labels only on blocked camera rays',()=>{
 const camera={x:0,y:2,z:0},target={x:10,y:1,z:0};
 assert.equal(tankLabelOccluded(camera,target,[{type:'box',x1:4,x2:6,z1:-1,z2:1,height:3}]),true);
 assert.equal(tankLabelOccluded(camera,target,[{type:'box',x1:4,x2:6,z1:-1,z2:1,height:.2}]),false);
 assert.equal(tankLabelOccluded(camera,target,[{type:'circle',x:5,z:0,r:1,height:3}]),true);
 assert.equal(tankLabelOccluded(camera,target,[{type:'circle',x:5,z:5,r:1,height:3}]),false);
});
