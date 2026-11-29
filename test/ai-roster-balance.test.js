import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,TANKS} from '../src/simulation.js';
const kinds=Object.keys(TANKS);
test('all eight vehicle types appear exactly once in each default 4v4 practice match',()=>{
 for(const mode of ['TDM','FLAG_HOLD'])
 for(const selectedTank of kinds)
 for(let seed=0;seed<30;seed++){
  const g=new Game({mode,selectedTank,seed});
  assert.equal(g.tanks.length,8);
  assert.deepEqual([...new Set(g.tanks.map(t=>t.kind))].sort(),[...kinds].sort());
  assert.equal(g.tanks.filter(t=>t.team===0).length,4);
  assert.equal(g.tanks.filter(t=>t.team===1).length,4);
  assert.equal(g.tanks[0].kind,selectedTank,'user tank selection must remain authoritative');
 }
});
test('seeded bot allocations are exactly reproducible but no longer permanently favor fixed rosters',()=>{
 const outputs=new Set();
 for(let seed=0;seed<100;seed++){
  const one=new Game({mode:'FLAG_HOLD',seed});
  const two=new Game({mode:'FLAG_HOLD',seed});
  const a=one.tanks.map(t=>t.kind).join('/');
  assert.equal(a,two.tanks.map(t=>t.kind).join('/'),'same seed must create same lineup');
  assert.deepEqual(one.flag,two.flag,'same seed must create same initial flag');
  outputs.add(a);
 }
 assert.ok(outputs.size>=30,'bot tank allocation needs real seeded variety, got '+outputs.size);
});
