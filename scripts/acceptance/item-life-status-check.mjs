import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,ITEMS} from '../../src/simulation.js';
import {hudItemState} from '../../src/hud-item-state.js';

function match(){
 const game=new Game({mode:'FFA',size:2});
 game.humanIds=new Set(game.tanks.map(tank=>tank.id));
 return game;
}
function advance(game,seconds){
 for(let i=0;i<Math.ceil(seconds/.05);i++)game.update(.05,{});
}
for(const [id,slot,pool] of [['repair',1,'repair'],['shield_cell',3,'shieldCells']]){
 test(id+' matches per-life exhaustion, stock, cooldown and a real respawn',()=>{
  const game=match(),[tank,enemy]=game.tanks;
  tank.itemsRemaining={[id]:4};
  for(let used=0;used<2;used++){
   game.hit(tank,36,enemy.id,'hurricane');
   assert.equal(game.useItem(tank,slot),true);
   assert.equal(tank.itemsRemaining[id],3-used);
   assert.equal(tank[pool],1-used);
   assert.equal(game.useItem(tank,slot),false);
   if(!used)assert.match(hudItemState(tank,id).label,/冷卻/);
   advance(game,ITEMS[id].cooldown+.2);
  }
  game.hit(tank,30,enemy.id,'hurricane');
  assert.equal(game.useItem(tank,slot),false,'simulation rejects the third use in a life');
  assert.equal(tank.itemsRemaining[id],2);
  assert.equal(tank.itemsUsed[id],2);
  const report=hudItemState(tank,id);
  console.log(id,JSON.stringify(report));
  assert.equal(report.disabled,true,'HUD must not say usable when the engine rejects the per-life cap');
  assert.match(report.label,/本命/);
  assert.equal(report.remaining,2,'show still-owned match stock separately');
  game.hit(tank,10000,enemy.id,'hurricane');
  assert.equal(tank.alive,false);
  advance(game,5);
  assert.equal(tank.alive,true);
  assert.equal(tank[pool],2);
  assert.equal(hudItemState(tank,id).label,'就緒');
  game.hit(tank,30,enemy.id,'hurricane');
  assert.equal(game.useItem(tank,slot),true);
  assert.equal(tank.itemsRemaining[id],1);
 });
}

test('an authoritative stock map with no requested item is exhausted',()=>{
 const game=match(),[tank]=game.tanks;
 tank.itemsRemaining={repair:1};
 assert.equal(game.useItem(tank,3),false);
 assert.equal(hudItemState(tank,'shield_cell').label,'耗盡');
});

test('running out of total stock still remains exhausted after respawn',()=>{
 const game=match(),[tank,enemy]=game.tanks;
 tank.itemsRemaining={repair:1};
 game.hit(tank,45,enemy.id,'hurricane');
 assert.equal(game.useItem(tank,1),true);
 game.hit(tank,10000,enemy.id,'hurricane');
 advance(game,5);
 assert.equal(tank.alive,true);
 assert.equal(tank.repair,0);
 assert.equal(hudItemState(tank,'repair').label,'耗盡');
 assert.equal(game.useItem(tank,1),false);
});

test('respawn restores the per-life allowance without prematurely clearing round cooldown',()=>{
 const game=match(),[tank,enemy]=game.tanks;
 tank.itemsRemaining={repair:4};
 game.hit(tank,45,enemy.id,'hurricane');
 assert.equal(game.useItem(tank,1),true);
 game.hit(tank,10000,enemy.id,'hurricane');
 advance(game,5);
 assert.equal(tank.alive,true);
 assert.equal(tank.repair,2);
 game.hit(tank,30,enemy.id,'hurricane');
 const cooling=hudItemState(tank,'repair');
 assert.match(cooling.label,/冷卻/);
 assert.equal(cooling.disabled,true);
 assert.equal(cooling.remaining,3);
 assert.equal(game.useItem(tank,1),false);
 advance(game,ITEMS.repair.cooldown);
 assert.equal(hudItemState(tank,'repair').disabled,false);
 assert.equal(game.useItem(tank,1),true);
 assert.equal(tank.itemsRemaining.repair,2);
});
