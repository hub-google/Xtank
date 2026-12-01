import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {MAPS} from '../src/simulation.js';
import {chessPieceType,createChessPieceVisual} from '../src/chess-piece-visuals.js';

test('all existing chess obstacles render as recognisable individual geometries within authoritative footprints',()=>{
 const required={king:3,rook:10,bishop:4,pawn:4};
 const types=new Set();
 for(const o of MAPS.chess.obstacles){
  const type=chessPieceType(o.name);
  types.add(type);
  const root=createChessPieceVisual(o);
  assert.equal(root.userData.chessType,type);
  assert.ok(root.children.length>=required[type],type+' lacks recognizable parts');
  const bounds=new THREE.Box3().setFromObject(root);
  const box=o.type==='box';
  const x=box?(o.x1+o.x2)/2:o.x,z=box?(o.z1+o.z2)/2:o.z;
  const spanX=box?(o.x2-o.x1)/2:o.r;
  const spanZ=box?(o.z2-o.z1)/2:o.r;
  assert.ok(bounds.min.x>=x-spanX-.01&&bounds.max.x<=x+spanX+.01,o.name+' x footprint');
  assert.ok(bounds.min.z>=z-spanZ-.01&&bounds.max.z<=z+spanZ+.01,o.name+' z footprint');
  assert.ok(bounds.max.y>=o.height*.9,o.name+' too squat for a readable silhouette');
  root.traverse(part=>{if(part.isMesh){part.geometry.dispose();part.material.dispose();}});
 }
 assert.deepEqual([...types].sort(),['bishop','king','pawn','rook']);
});
test('unknown chess shape rejects rather than drawing a misleading generic saucer',()=>{
 assert.throws(()=>chessPieceType('queen-bogus'),/UNKNOWN_CHESS_PIECE/);
});
