import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../src/simulation.js';
import {ceramicDimensions,notebookDimensions} from '../src/desk-props.js';
test('ceramic print maps equal horizontal and vertical world lengths on actual desk obstacle',()=>{
 for(const cup of MAPS.desk.obstacles.filter(o=>o.name.includes('cup'))){
  const d=ceramicDimensions(cup.r,cup.height);
  const worldX=d.inkScale/d.textureWidth*2*Math.PI*(cup.r+d.baseRadius)/2;
  const worldY=d.slant/d.textureHeight;
  assert.ok(Math.abs(worldX/worldY-1)<1e-9);
  assert.ok(d.textureWidth<=8192&&d.baseRadius<=cup.r&&d.thickness>0);
 }
});
test('notebook covers and page block stay inside authoritative obstacle height and footprint',()=>{
 for(const o of MAPS.desk.obstacles.filter(o=>o.name.includes('notebook'))){
  const w=o.x2-o.x1,d=o.z2-o.z1,p=notebookDimensions(w,o.height,d);
  assert.equal(p.pagesHeight+2*p.cover,o.height);
  assert.ok(p.pagesWidth<w&&p.pagesDepth<d&&p.pagesHeight>0);
 }
});
