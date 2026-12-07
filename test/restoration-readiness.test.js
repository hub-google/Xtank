import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,ITEMS} from '../src/simulation.js';
import {hudItemState} from '../src/hud-item-state.js';

for(const [id,slot,metric,maximum,life,fullLabel] of [
 ['repair',1,'hp','maxHp','repair','生命已滿'],
 ['shield_cell',3,'shield','maxShield','shieldCells','護盾已滿'],
]){
 test(id+': HUD agrees with gameplay, from full through use, cooldown and further restoration',()=>{
  const g=new Game({mode:'FFA',mapId:'desk',size:2,selectedTank:'X'});
  const t=g.tanks[0];g.humanIds=new Set(g.tanks.map(t=>t.id));
  t.itemsRemaining={[id]:3};t.itemsUsed={};
  assert.equal(hudItemState(t,id).label,fullLabel);
  assert.equal(hudItemState(t,id).disabled,true);
  assert.equal(g.useItem(t,slot),false);
  assert.equal(t.itemsRemaining[id],3);assert.equal(t[life],2);
  assert.equal(t.itemCooldowns[id],undefined);assert.equal(t.itemsUsed[id],undefined);
  t[metric]=t[maximum]-10;t.lastDamage=g.tick;
  assert.equal(hudItemState(t,id).label,'就緒');
  assert.equal(g.useItem(t,slot),true);
  assert.equal(t[metric],t[maximum]);assert.equal(t.itemsRemaining[id],2);
  assert.equal(t[life],1);assert.equal(t.itemsUsed[id],1);
  assert.equal(hudItemState(t,id).label,'冷卻 25 秒');
  t[metric]=t[maximum]-10;
  assert.equal(g.useItem(t,slot),false);assert.equal(t.itemsRemaining[id],2);
  for(let i=0;i<Math.ceil(ITEMS[id].cooldown/.05)+1;i++)g.update(.05);
  t[metric]=t[maximum]-10;
  assert.equal(hudItemState(t,id).label,'就緒');
  assert.equal(g.useItem(t,slot),true);assert.equal(t.itemsRemaining[id],1);
  t[metric]=t[maximum]-10;
  assert.equal(hudItemState(t,id).label,'本命已用完');
  assert.equal(g.useItem(t,slot),false);assert.equal(t.itemsUsed[id],2);
 });
}
