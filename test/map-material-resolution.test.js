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

test('wood uses warm mid-tone HD veneer with lengthwise variation and shared sources',()=>{
 const a=materialFinish('wood',8,12),b=materialFinish('wood',2,2);
 try{
  const {width,height,data}=a.map.image;
  assert.equal(width,1024);assert.equal(height,1024);
  assert.equal(a.map.source,b.map.source);
  assert.equal(a.bumpMap.source,b.bumpMap.source);
  assert.deepEqual(a.map.repeat.toArray(),[8,12]);
  assert.deepEqual(b.map.repeat.toArray(),[2,2]);
  const values=[];
  for(let y=8;y<height;y+=31)for(let x=8;x<width;x+=31){const i=(y*width+x)*4;
   assert.ok(data[i]>data[i+1]&&data[i+1]>data[i+2]);
   assert.ok(data[i]<220&&data[i+2]>125);values.push(data[i]);
  }
  assert.ok(Math.max(...values)-Math.min(...values)>20,'retain wood figure');
  for(let y=8;y<height;y+=31){
   const row=[];for(let x=8;x<width;x+=31)row.push(data[(y*width+x)*4]);
   assert.ok(Math.max(...row)-Math.min(...row)>=7,'grain should not be a flat stripe');
  }
 }finally{a.map.dispose();a.bumpMap.dispose();b.map.dispose();b.bumpMap.dispose();}
});
