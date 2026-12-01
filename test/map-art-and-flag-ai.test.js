import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,MAP_SCALE,MAP_SCALE_Z} from '../src/simulation.js';
import {createMapSurfaceDetails} from '../src/map-surface-details.js';

test('the flag-carrying AI routes toward its team base instead of waiting in a safe zone',()=>{
 for(const mapId of Object.keys(MAPS)){
  const g=new Game({mode:'FLAG_HOLD',size:4,flagTarget:5,mapId});
  const bot=g.tanks.find(t=>t.id!=='player');
  assert.ok(bot,mapId+' has an AI tank');
  g.flag.holder=bot.id;
  g.flag.x=bot.x;
  g.flag.z=bot.z;
  g.update(.05,{});
  assert.equal(bot.aiGoalX,(bot.team===0?4:44)*MAP_SCALE,mapId+' carrier destination X');
  assert.equal(bot.aiGoalZ,13*MAP_SCALE_Z,mapId+' carrier destination Z');
 }
});

test('all three map detail layers are instantiated and remain decorative',()=>{
 for(const mapId of Object.keys(MAPS)){
  const surface=createMapSurfaceDetails(mapId,300,300,MAPS[mapId].obstacles);
  assert.equal(surface.name,'map-surface-'+mapId);
  assert.equal(surface.userData.collidable,false);
  assert.ok(surface.children.length>=2,mapId+' contains batched detail layers');
  let count=0;
  const geometry=new Set(),materials=new Set();
  surface.traverse(obj=>{
   if(!obj.isInstancedMesh)return;
   count+=obj.count;
   assert.equal(obj.castShadow,false);
   if(obj.geometry)geometry.add(obj.geometry);
   if(obj.material)materials.add(obj.material);
  });
  assert.ok(count>20,mapId+' contains detailed floor geometry');
  for(const g of geometry)g.dispose();
  for(const m of materials)m.dispose();
 }
});
