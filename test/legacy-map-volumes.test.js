import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {legacyShape,legacySolidParts,intersectsLegacySolid} from '../src/legacy-map-volumes.js';
import {createDeskLamp,createCapacitorVisual,createPencilVisual,createChipVisual} from '../src/arena-props.js';
import {createChessPieceVisual} from '../src/chess-piece-visuals.js';
const factories={lamp:createDeskLamp,pencil:createPencilVisual,capacitor:createCapacitorVisual,chip:createChipVisual,king:createChessPieceVisual,bishop:createChessPieceVisual,pawn:createChessPieceVisual,rook:createChessPieceVisual};
for(const map of ['desk','circuit','chess']){
 for(const o of MAPS[map].obstacles.filter(o=>factories[legacyShape(o)]))test(o.name+' uses identical solid collision and rendering parts',()=>{
  const root=factories[legacyShape(o)](o),parts=legacySolidParts(o),meshes=root.children.filter(m=>m.userData.solidPart);
  assert.equal(meshes.length,parts.length);
  assert.ok(root.userData.collidable);
  const cx=o.type==='box'?(o.x1+o.x2)/2:o.x,cz=o.type==='box'?(o.z1+o.z2)/2:o.z;
  for(const [i,p] of parts.entries()){
   const mesh=meshes[i];assert.equal(mesh.userData.solidPart,p);
   if(p.type==='profile'){
    assert.equal(mesh.geometry.type,'LatheGeometry');
    assert.equal(mesh.geometry.parameters.points.length,p.points.length);
   }else{
    assert.equal(mesh.geometry.parameters.width,p.w);assert.equal(mesh.geometry.parameters.height,p.h);assert.equal(mesh.geometry.parameters.depth,p.d);
   }
  }
  const rx=o.type==='box'?(o.x2-o.x1)/2:o.r;
  assert.equal(intersectsLegacySolid(o,cx+rx-.15,.84,cz,.05),true,'visible base blocks direct shot');
  assert.equal(intersectsLegacySolid(o,cx+rx+1,.84,cz,.05),false);
  assert.equal(intersectsLegacySolid(o,cx,o.height+1,cz,.05),false);
  const rz=o.type==='box'?(o.z2-o.z1)/2:o.r;
  assert.equal(intersectsLegacySolid(o,cx+rx-.15,o.height*.98,cz+(o.type==='box'?rz-.15:0),.05),false,'empty air near narrow crown');
  root.traverse(m=>{if(m.isMesh)m.geometry.dispose();});
 });
}

test('coffee cups have an open top but a real ceramic rim and filled base',()=>{
 for(const o of MAPS.desk.obstacles.filter(o=>legacyShape(o)==='cup')){
  assert.equal(intersectsLegacySolid(o,o.x,.84,o.z,.05),true);
  assert.equal(intersectsLegacySolid(o,o.x,o.height-.10,o.z,.05),false);
  assert.equal(intersectsLegacySolid(o,o.x+o.r-.1,o.height-.10,o.z,.05),true);
  assert.equal(intersectsLegacySolid(o,o.x,o.height+1,o.z,.05),false);
 }
});
