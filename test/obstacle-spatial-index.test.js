import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,isWalkable} from '../src/simulation.js';
test('dense maze broad phase is exactly equivalent to direct scan at edges, corners and random points',()=>{
 const indexed=MAPS.railway.obstacles,linear=[...indexed];
 let seed=121;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const r of [.02,.75,1.5,5,12,25])for(let i=0;i<5000;i++){
  const x=rand()*300,z=rand()*300;assert.equal(isWalkable(x,z,r,indexed),isWalkable(x,z,r,linear));
 }
 for(const o of indexed)for(const x of [o.x1-.81,o.x1-.8,o.x1,o.x2,o.x2+.8,o.x2+.81])for(const z of [o.z1-.81,o.z1,o.z2,o.z2+.81])
  assert.equal(isWalkable(x,z,.75,indexed),isWalkable(x,z,.75,linear));
});
