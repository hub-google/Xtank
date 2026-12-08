import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,WIDTH,DEPTH} from '../src/simulation.js';
import {createReferenceBackdrop} from '../src/reference-arena-art.js';
import {mapTextureResolution,materialFinish} from '../src/map-materials.js';
import {legacySolidParts} from '../src/legacy-map-volumes.js';
test('reference props are taller than their ground radius and retain shared collision shapes',()=>{
 for(const o of MAPS.desk.obstacles.filter(o=>o.name.includes('cup'))){assert.ok(o.height>=o.r*2);assert.ok(legacySolidParts(o).length>0);}
 for(const o of MAPS.chess.obstacles){const width=o.type==='circle'?2*o.r:o.x2-o.x1;assert.ok(o.height>width);assert.ok(legacySolidParts(o).length>0);}
});
test('railway continuous walls stay outside the playable rectangle',()=>{
 const root=createReferenceBackdrop('railway',WIDTH,DEPTH);
 const walls=root.children.filter(m=>m.name.startsWith('railway-continuous-rock-wall-'));
 assert.equal(walls.length,4);
 for(const wall of walls){const p=wall.geometry.getAttribute('position');assert.ok(p.count>1500);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);assert.ok(x<0||x>WIDTH||z<0||z>DEPTH);}}
 assert.equal(root.userData.collidable,false);
});
test('dark marble uses its own full-resolution colored mineral field',()=>{
 assert.equal(mapTextureResolution('marble-dark'),1024);
 const {map,bumpMap}=materialFinish('marble-dark');const data=map.image.data;
 let min=255,max=0,chromatic=false;
 for(let i=0;i<data.length;i+=4){min=Math.min(min,data[i+1]);max=Math.max(max,data[i+1]);chromatic ||= data[i]!==data[i+1];}
 assert.ok(chromatic&&max-min>55);map.dispose();bumpMap.dispose();
});
