import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/simulation.js';

test('奪旗：持旗未滿 180 秒不得得分，即使在自家基地也不例外', () => {
  const game=new Game({mode:'FLAG_HOLD',size:2,flagTarget:2});
  const player=game.tanks[0];
  game.humanIds=new Set(game.tanks.map(t=>t.id));
  game.flag.holder=player.id;
  game.flag.holdTime=0;
  game.flag.x=player.x;
  game.flag.z=player.z;
  game.update(.05,{},{});
  assert.equal(game.scores[player.team],0);
  assert.equal(player.score,0);
  assert.equal(game.flag.holder,player.id);
});

test('奪旗：連續持旗 180 秒加一分、保留旗、再持 180 秒才達標結束', () => {
  const game=new Game({mode:'FLAG_HOLD',size:2,flagTarget:2});
  const player=game.tanks[0];
  game.humanIds=new Set(game.tanks.map(t=>t.id));
  game.flag.holder=player.id;
  game.flag.holdTime=179.96;
  const first=game.update(.05,{},{});
  assert.equal(game.scores[player.team],1);
  assert.equal(player.score,1);
  assert.equal(first.filter(e=>e.type==='flagScore').length,1);
  assert.equal(game.flag.holder,player.id);
  assert.equal(game.flag.holdTime,0);
  assert.equal(game.ended,false);
  game.flag.holdTime=179.96;
  const second=game.update(.05,{},{});
  assert.equal(game.scores[player.team],2);
  assert.equal(player.score,2);
  assert.equal(second.filter(e=>e.type==='flagScore').length,1);
  assert.equal(game.flag.holder,player.id);
  assert.equal(game.ended,true);
});

test('奪旗：持旗者死亡原地掉旗，接手計時從零開始', () => {
  const game=new Game({mode:'FLAG_HOLD',size:2});
  const player=game.tanks[0],enemy=game.tanks.find(t=>t.team!==player.team);
  game.flag.holder=player.id;
  game.flag.holdTime=145;
  player.shield=0;
  const x=player.x,z=player.z;
  game.hit(player,player.hp+100,enemy.id,'hurricane');
  assert.equal(player.alive,false);
  assert.equal(game.flag.holder,null);
  assert.equal(game.flag.holdTime,0);
  assert.equal(game.flag.x,x);
  assert.equal(game.flag.z,z);
  assert.equal(game.scores[enemy.team],0,'kills do not score capture points');
});

test('奪旗：純擊殺不能直接增加個人持旗分或隊伍旗分', () => {
  const game=new Game({mode:'FLAG_HOLD',size:2});
  const player=game.tanks[0],enemy=game.tanks.find(t=>t.team!==player.team);
  enemy.shield=0;
  game.hit(enemy,enemy.hp+100,player.id,'hurricane');
  assert.equal(player.kills,1);
  assert.equal(player.score,0);
  assert.deepEqual(game.scores,[0,0]);
});
