import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../../src/simulation.js';

for(const [name,own,other,title,rank] of [
 ['fewer deaths outrank damage at equal kills',{score:2,deaths:0,damage:40},{score:2,deaths:1,damage:100},'你贏了！',1],
 ['more deaths place second despite higher damage',{score:2,deaths:1,damage:100},{score:2,deaths:0,damage:40},'對戰結束',2],
 ['higher damage breaks equal kills and deaths',{score:2,deaths:1,damage:100},{score:2,deaths:1,damage:40},'你贏了！',1],
 ['lower damage places second at equal kills and deaths',{score:2,deaths:1,damage:40},{score:2,deaths:1,damage:100},'對戰結束',2],
 ['one extra kill outranks both tiebreakers',{score:3,deaths:2,damage:40},{score:2,deaths:0,damage:100},'你贏了！',1],
 ['exact tie shares first place',{score:2,deaths:1,damage:100},{score:2,deaths:1,damage:100},'平手',1],
]){
 test(name,()=>{
  const game=new Game({mode:'FFA',size:2});
  const [player,opponent]=game.tanks;
  Object.assign(player,own,{kills:own.score});
  Object.assign(opponent,other,{kills:other.score});
  game.ended=true;
  assert.deepEqual({title:game.summary().title,rank:game.summary().rank},{title,rank});
 });
}
test('an exact tie below the leaders shares the numeric placement without claiming victory',()=>{
 const game=new Game({mode:'FFA',size:4});
 const [player,a,b,c]=game.tanks;
 Object.assign(player,{score:1,kills:1,deaths:1,damage:25});
 Object.assign(a,{score:3,kills:3,deaths:0,damage:50});
 Object.assign(b,{score:1,kills:1,deaths:1,damage:25});
 Object.assign(c,{score:1,kills:1,deaths:2,damage:30});
 game.ended=true;
 assert.equal(game.summary().rank,2);
 assert.equal(game.summary().title,'對戰結束');
});
for(const mode of ['TDM','FLAG_HOLD']){
 test(mode+' retains team score and winner, regardless of individual FFA stats',()=>{
  const game=new Game({mode,size:2});
  Object.assign(game.tanks[0],{kills:99,deaths:0,damage:9999});
  game.ended=true;
  game.scores=[1,2];
  assert.deepEqual([game.summary().title,game.summary().rank,game.summary().teamScore],['敵隊獲勝',null,[1,2]]);
  game.scores=[2,2];
  assert.equal(game.summary().title,'平手');
  game.scores=[3,2];
  assert.equal(game.summary().title,'你的小隊獲勝！');
 });
}
