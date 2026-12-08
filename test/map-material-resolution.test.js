import test from 'node:test';
import assert from 'node:assert/strict';
import {materialFinish,mapTextureResolution} from '../src/map-materials.js';
test('reference marble and steel use native HD shared texture sources with independent UV repeat',()=>{
 for(const kind of ['marble','steelplate']){
  const a=materialFinish(kind,1,2),b=materialFinish(kind,3,4);
  assert.equal(mapTextureResolution(kind),1024);
  assert.equal(a.map.image.width,1024);assert.equal(a.bumpMap.image.height,1024);
  assert.equal(a.map.source,b.map.source);assert.equal(a.bumpMap.source,b.bumpMap.source);
  assert.notEqual(a.map,b.map);assert.deepEqual(a.map.repeat.toArray(),[1,2]);assert.deepEqual(b.map.repeat.toArray(),[3,4]);
  assert.equal(a.map.anisotropy,8);a.map.dispose();a.bumpMap.dispose();b.map.dispose();b.bumpMap.dispose();
 }
});
