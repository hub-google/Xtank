import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapSurfaceDetails} from '../src/map-surface-details.js';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';

// Development-stage contract: run when feature freeze is complete.
test('all three maps build dense, batched and noncolliding authored details',()=>{
 const required={desk:500,chess:250,circuit:850};
 for(const [id,minimum] of Object.entries(required)){
  const root=createMapSurfaceDetails(id,WIDTH,DEPTH,MAPS[id].obstacles);
  assert.equal(root.userData.collidable,false);
  let instances=0,batches=0;
  root.traverse(object=>{
   if(!object.isInstancedMesh)return;
   batches++;instances+=object.count;
   assert.equal(object.castShadow,false);
   assert.equal(object.receiveShadow,false);
  });
  assert.ok(batches>=3,id+' should use InstancedMesh materials');
  assert.ok(instances>=minimum,id+' missing authored detail: '+instances);
  root.traverse(object=>{if(object.isMesh){object.geometry.dispose();object.material.dispose();}});
 }
});
