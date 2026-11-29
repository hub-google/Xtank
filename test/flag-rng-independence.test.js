import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WIDTH,DEPTH} from '../src/simulation.js';
test('flag placement RNG is independent of AI path, combat and roster random draws',()=>{
 const a=new Game({mode:'FLAG_HOLD',seed:107,mapId:'desk'});
 const b=new Game({mode:'FLAG_HOLD',seed:107,mapId:'desk'});
 assert.deepEqual(a.flag,b.flag);
 for(let i=0;i<200;i++)b.rng();
 for(let i=0;i<30;i++){
  a.spawnFlag();b.spawnFlag();
  assert.deepEqual(a.flag,b.flag,'flag coordinates must not depend on AI randomness');
 }
});
test('all mirrored follow-up flag locations stay inside the opposite-side legal spawn set',()=>{
 const seeds=20;
 for(let seed=0;seed<seeds;seed++){
  const g=new Game({mode:'FLAG_HOLD',seed,mapId:'circuit'});
  for(let i=0;i<12;i++){
   g.spawnFlag();
   const x=WIDTH-g.flag.x,z=DEPTH-g.flag.z;
   assert.ok(g.isWalkable(x,z,.8),'mirrored flag would spawn inside scenery');
  }
 }
});
