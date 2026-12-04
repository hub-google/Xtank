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

test('chess inlays follow the square board on an arena wider than deep',async()=>{
 const {Matrix4,Vector3}=await import('three');
 const group=createMapSurfaceDetails('chess',420,300);
 assert.equal(group.children.length,3,'reuse exactly three art batches');
 const grid=group.children[2];
 assert.equal(grid.count,8*8*4);
 const matrix=new Matrix4(),point=new Vector3();
 for(let i=0;i<grid.count;i++){
  grid.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);
  assert.ok(point.x>=60&&point.x<=360&&point.z>=0&&point.z<=300);
  assert.ok(point.y>=0&&point.y<.08,'floor inlay cannot become a raised obstacle');
 }
});

test('desk notebook props and circuit signal buses are legible floor art without collision',()=>{
 const desk=createMapSurfaceDetails('desk',WIDTH,DEPTH,MAPS.desk.obstacles);
 const circuit=createMapSurfaceDetails('circuit',WIDTH,DEPTH,MAPS.circuit.obstacles);
 assert.ok(desk.getObjectByName('desk-notebook-sheets')?.count>=2);
 assert.ok(desk.getObjectByName('desk-paper-rules')?.count>=20);
 assert.ok(circuit.getObjectByName('circuit-routed-signal-buses')?.count>=15);
 assert.ok(circuit.getObjectByName('circuit-component-silkscreen')?.count>=16);
 assert.equal(desk.userData.collidable,false);
 assert.equal(circuit.userData.collidable,false);
});
