import test from 'node:test';
import assert from 'node:assert/strict';
import {chessBoardTiles} from '../src/map-geometry.js';
import {WIDTH,DEPTH} from '../src/simulation.js';
test('expanded chess map renders 64 genuinely square centered chess tiles',()=>{
 const tiles=chessBoardTiles(WIDTH,DEPTH);
 assert.equal(tiles.length,64);
 const size=Math.min(WIDTH,DEPTH)/8,unique=new Set();
 for(const t of tiles){
  assert.equal(t.size,size);
  assert.ok(t.x-t.size/2>=0&&t.x+t.size/2<=WIDTH);
  assert.ok(t.z-t.size/2>=0&&t.z+t.size/2<=DEPTH);
  unique.add(t.col+':'+t.row);
  assert.equal(t.dark,(t.col+t.row)%2===1);
 }
 assert.equal(unique.size,64);
 assert.equal(tiles.reduce((sum,t)=>sum+t.x,0)/64,WIDTH/2);
 assert.equal(tiles.reduce((sum,t)=>sum+t.z,0)/64,DEPTH/2);
});
test('invalid chess board dimensions are rejected',()=>{
 assert.throws(()=>chessBoardTiles(0,30),/INVALID_CHESS_BOARD/);
 assert.throws(()=>chessBoardTiles(Infinity,20),/INVALID_CHESS_BOARD/);
});
