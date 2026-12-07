import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {legacyShape,legacySolidParts,intersectsLegacySolid} from '../src/legacy-map-volumes.js';
import {createDeskLamp,createCapacitorVisual} from '../src/arena-props.js';
import {createChessPieceVisual} from '../src/chess-piece-visuals.js';
for(const [map,make] of [['desk',createDeskLamp],['circuit',createCapacitorVisual],['chess',createChessPieceVisual]]){
 for(const o of MAPS[map].obstacles.filter(legacyShape))test(o.name+' uses identical solid collision and rendering parts',()=>{
  const root=make(o),parts=legacySolidParts(o);
  assert.equal(root.children.length,parts.length);
  assert.ok(root.userData.collidable);
  const cx=o.type==='box'?(o.x1+o.x2)/2:o.x,cz=o.type==='box'?(o.z1+o.z2)/2:o.z;
  for(const [i,p] of parts.entries()){
   const mesh=root.children[i];assert.equal(mesh.userData.solidPart,p);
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
  assert.equal(intersectsLegacySolid(o,cx+rx-.15,o.height*.98,cz,.05),false,'empty air near narrow crown');
  root.traverse(m=>{if(m.isMesh)m.geometry.dispose();});
 });
}
