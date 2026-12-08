import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Vector3} from 'three';
import {createMapSurfaceDetails} from '../src/map-surface-details.js';
import {isWalkable,MAPS,WIDTH,DEPTH} from '../src/simulation.js';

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
   assert.equal(object.receiveShadow,true); // flush art receives shadows, never casts them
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

test('desk rulers are a single flush batch in two clear approaches',()=>{
 const root=createMapSurfaceDetails('desk',WIDTH,DEPTH,MAPS.desk.obstacles);
 const ruler=root.getObjectByName('desk-drawing-rulers');
 try{
  assert.equal(root.children.length,7,'only one added draw call for both rulers');
  assert.equal(ruler.count,2);
  assert.equal(ruler.castShadow,false);
  assert.equal(ruler.receiveShadow,true);
  const m=new Matrix4();
  const centers=[];
  for(let i=0;i<ruler.count;i++){
   ruler.getMatrixAt(i,m);
   const body=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5)).applyMatrix4(m);
   assert.ok(body.min.y>=0&&body.max.y<.07,'no raised cover');
   centers.push(body.getCenter(new Vector3()));
   for(let x=body.min.x;x<=body.max.x;x+=.5){
    for(let z=body.min.z;z<=body.max.z;z+=.5){
     assert.ok(isWalkable(x,z),`ruler footprint must be entirely in the open: ${x}/${z}`);
    }
   }
  }
  assert.ok(centers[0].x<WIDTH*.25&&centers[1].x>WIDTH*.75);
  assert.ok(centers[0].z<DEPTH*.5&&centers[1].z>DEPTH*.5);
  for(const id of ['chess','circuit']){
   const other=createMapSurfaceDetails(id,WIDTH,DEPTH,MAPS[id].obstacles);
   assert.equal(other.getObjectByName(ruler.name),undefined);
   other.traverse(o=>{if(o.isMesh){o.dispose();o.geometry.dispose();o.material.dispose();}});
  }
 }finally{root.traverse(o=>{if(o.isMesh){o.dispose();o.geometry.dispose();o.material.dispose();}});}
});
