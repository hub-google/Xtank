import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArenaBackdrop} from '../src/world-environment.js';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';
test('all three themes have detailed world scenery strictly outside collision arena',()=>{
 for(const id of Object.keys(MAPS)){
  const backdrop=createArenaBackdrop(id,WIDTH,DEPTH);
  const boxes=backdrop.children.filter(v=>v.isMesh);
  assert.ok(boxes.length>=70,id+' needs substantial backdrop structure');
  for(const m of boxes){
   const bb=new THREE.Box3().setFromObject(m);
   assert.ok(bb.max.x<0||bb.min.x>WIDTH||bb.max.z<0||bb.min.z>DEPTH,id+' scenery intrudes into battle');
  }
  const materials=new Set();
  for(const m of boxes){materials.add(m.material);m.geometry.dispose();}
  for(const m of materials)m.dispose();
 }
});
test('invalid arena or theme refuses ambiguous procedural geometry',()=>{
 assert.throws(()=>createArenaBackdrop('unverified',84,56),/INVALID_BACKDROP_MAP/);
 assert.throws(()=>createArenaBackdrop('chess',0,56),/INVALID_BACKDROP_MAP/);
});
