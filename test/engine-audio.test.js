import test from 'node:test';
import assert from 'node:assert/strict';
import {ENGINE_PROFILES,engineMix,eventAudibility} from '../src/engine-audio.js';
test('eight propulsion profiles are distinct and speed dependent',()=>{
 assert.equal(new Set(Object.values(ENGINE_PROFILES).map(x=>x[0])).size,8);
 for(const kind of Object.keys(ENGINE_PROFILES)){const low=engineMix(kind,1,10),high=engineMix(kind,10,10);assert.ok(high.frequency>low.frequency);assert.ok(high.gain>low.gain);assert.equal(engineMix(kind,0,10).gain,0);assert.equal(engineMix(kind,10,10,false).gain,0);}
});
test('remote audio attenuates by actual distance and own events retain feedback',()=>{
 const p={x:0,z:0};assert.ok(eventAudibility({x:3,z:4},p)>eventAudibility({x:150,z:150},p));assert.equal(eventAudibility({x:150,z:150},p,null,true),1);assert.ok(Number.isFinite(eventAudibility({},p)));
});
