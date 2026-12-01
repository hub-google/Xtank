import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/simulation.js';

test('大戰場：最高防禦升級和防禦技能中的敵人仍必定死亡並正確計分', () => {
  const game = new Game({ mode:'TDM', selectedTank:'X', size:2, killTarget:1 });
  const player = game.tanks.find(t => t.id === 'player');
  const enemy = game.tanks.find(t => t.team !== player.team);
  assert.ok(enemy, '2-player TDM must include an opponent');
  enemy.kind = 'R'; // defense skill
  enemy.upgrades = {defense:10};
  enemy.abilityTime = 6;
  enemy.shield = 500;
  player.itemSlots = ['battlefield'];
  assert.equal(game.useItem(player,1),true);
  assert.equal(enemy.alive,false);
  assert.equal(enemy.hp,0);
  assert.equal(enemy.shield,0);
  assert.equal(enemy.deaths,1);
  assert.equal(player.kills,1);
  assert.equal(game.scores[player.team],1);
  assert.equal(game.ended,true);
});

test('大戰場：八人個人混戰必須擊毀全部七名敵人，不能提前中止', () => {
  const game = new Game({ mode:'FFA', selectedTank:'X', size:8 });
  const player = game.tanks.find(t => t.id === 'player');
  const enemies = game.tanks.filter(t => t.id !== player.id);
  assert.equal(enemies.length,7);
  for(const enemy of enemies){
    enemy.kind='R';
    enemy.upgrades={defense:10};
    enemy.abilityTime=6;
    enemy.shield=500;
  }
  player.itemSlots=['battlefield'];
  assert.equal(game.useItem(player,1),true);
  assert.ok(enemies.every(t => !t.alive && t.hp===0), 'every enemy must be eliminated');
  assert.equal(player.kills,7);
  assert.equal(player.alive,true);
  assert.equal(game.ended,false, 'FFA remains time-limited');
});

test('大戰場：沒有存活敵人時不得消耗道具或啟動冷卻', () => {
  const game = new Game({ mode:'FFA', size:2 });
  const player = game.tanks.find(t => t.id==='player');
  player.itemSlots=['battlefield'];
  for(const enemy of game.tanks.filter(t=>t.id!==player.id))enemy.alive=false;
  assert.equal(game.useItem(player,1),false);
  assert.equal(player.itemCooldowns.battlefield??0,0);
});
