import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hudItemState} from '../src/hud-item-state.js';

test('touch and desktop status report post-use inventory and rounded cooldown',()=>{
  const tank={itemsRemaining:{radar_ping:999},itemCooldowns:{}};
  assert.deepEqual(hudItemState(tank,'radar_ping'),{empty:false,disabled:false,remaining:999,seconds:0,label:'就緒'});
  tank.itemsRemaining.radar_ping--;tank.itemCooldowns.radar_ping=34.02;
  assert.deepEqual(hudItemState(tank,'radar_ping'),{empty:false,disabled:true,remaining:998,seconds:35,label:'冷卻 35 秒'});
  tank.itemCooldowns.radar_ping=0;
  assert.equal(hudItemState(tank,'radar_ping').disabled,false);
});

test('empty slots, exhausted items, and legacy stock preserve battle state semantics',()=>{
  assert.equal(hudItemState({},null).label,'未裝備');
  assert.equal(hudItemState({itemsRemaining:{repair:0},repair:2},'repair').label,'耗盡');
  assert.equal(hudItemState({shieldCells:1},'shield_cell').remaining,1);
  assert.equal(hudItemState({},'radar_ping').remaining,null);
});
