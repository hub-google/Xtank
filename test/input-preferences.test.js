import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSensitivity,normalizeVolume,readInputPreference,saveInputPreference,aimDelta} from '../src/input-preferences.js';
test('sensitivity applies to mouse and touch at the selected multiplier',()=>{
 assert.equal(aimDelta(100,.0026,2),2*aimDelta(100,.0026,1));
 assert.equal(aimDelta(-30,.006,.5),.5*aimDelta(-30,.006,1));
 assert.equal(aimDelta(Infinity,.006,2),0);
 assert.equal(aimDelta(10000,.0026,1),aimDelta(150,.0026,1));
});
test('invalid preferences normalize without losing zero volume',()=>{
 assert.equal(normalizeSensitivity(null),1);
 assert.equal(normalizeSensitivity(99),10);
 assert.equal(normalizeSensitivity(-1),.1);
 assert.equal(normalizeSensitivity('bad'),1);
 assert.equal(normalizeVolume(0),0);
 assert.equal(normalizeVolume('bad'),.7);
 assert.equal(normalizeVolume(4),1);
});
test('guest preferences survive storage round trip and denied storage',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 assert.equal(readInputPreference('aim',normalizeSensitivity,1,storage),1);
 saveInputPreference('aim',2.5,storage);
 assert.equal(readInputPreference('aim',normalizeSensitivity,1,storage),2.5);
 const denied={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
 assert.equal(readInputPreference('aim',normalizeSensitivity,1,denied),1);
 assert.equal(saveInputPreference('aim',2,denied),2);
});
