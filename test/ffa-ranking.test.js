import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';

test('an untouched FFA match does not falsely award victory to player zero',()=>{
 const game=new Game({mode:'FFA',selectedTank:'X',size:3});
 assert.equal(game.summary().title,'平手');
 assert.equal(game.summary().rank,1);
});

test('FFA ranks by kills and treats equal top scores as a tie',()=>{
 const game=new Game({mode:'FFA',size:3});
 const [player,bot1,bot2]=game.tanks;
 player.score=3;bot1.score=3;bot2.score=1;
 assert.equal(game.summary().title,'平手');
 assert.equal(game.summary().rank,1);
 bot1.score=4;
 assert.equal(game.summary().title,'對戰結束');
 assert.equal(game.summary().rank,2);
 player.score=5;
 assert.equal(game.summary().title,'你贏了！');
 assert.equal(game.summary().rank,1);
});
