import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,TANKS,RADIUS} from '../src/simulation.js';
test('all 72 opening configurations spawn legal non-overlapping tanks',()=>{
 for(const mapId of Object.keys(MAPS))for(const mode of ['FFA','TDM','FLAG_HOLD'])for(const selectedTank of Object.keys(TANKS)){
  const g=new Game({mapId,mode,selectedTank,seed:42});
  assert.equal(g.tanks.length,mode==='FFA'?4:8);
  for(const t of g.tanks){
   assert.ok(g.isWalkable(t.x,t.z),mapId+': '+t.id);
   for(const o of g.tanks)if(o!==t)assert.ok(Math.hypot(t.x-o.x,t.z-o.z)>=RADIUS*2,mapId+': overlapping '+t.id+' '+o.id);
  }
  assert.ok(g.isWalkable(g.flag.x,g.flag.z,.8),mapId+': invalid flag');
 }
});
test('1000 seeded respawns per map never overlap live tanks or scenery',()=>{
 for(const mapId of Object.keys(MAPS)){
  const g=new Game({mapId,mode:'TDM',seed:42});
  for(let i=0;i<1000;i++){
   const t=g.tanks[i%g.tanks.length];t.alive=false;
   g.respawnTank(t);
   assert.ok(t.alive,mapId+' could not respawn');
   assert.ok(g.isWalkable(t.x,t.z),mapId+' blocked spawn');
   for(const o of g.tanks)if(o!==t&&o.alive)assert.ok(Math.hypot(t.x-o.x,t.z-o.z)>=2*RADIUS,mapId+' respawn overlap');
  }
 }
});
