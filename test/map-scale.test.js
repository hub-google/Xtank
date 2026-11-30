import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,MAP_SCALE,MAP_SCALE_Z,WIDTH,DEPTH,RADIUS} from '../src/simulation.js';
test('expanded arena scales scenery, 8-player spawns, and flag positions',()=>{
 assert.ok(MAP_SCALE>=1.5);assert.equal(WIDTH,48*MAP_SCALE);assert.equal(DEPTH,32*MAP_SCALE_Z);assert.equal(WIDTH,300);assert.equal(DEPTH,300);
 for(const mapId of Object.keys(MAPS)){
  const g=new Game({mapId,mode:'TDM'});
  assert.equal(g.tanks[0].x,4*MAP_SCALE);assert.equal(g.tanks[0].z,13*MAP_SCALE_Z);
  for(const o of g.obstacles)
   assert.ok(o.type==='box'?o.x2<=WIDTH&&o.z2<=DEPTH:o.x+o.r<=WIDTH&&o.z+o.r<=DEPTH,mapId+' object outside map');
  for(const tank of g.tanks)assert.ok(g.isWalkable(tank.x,tank.z,RADIUS),mapId+' blocked spawn');
  assert.ok(g.isWalkable(g.flag.x,g.flag.z,.8),mapId+' invalid flag');
 }
});
