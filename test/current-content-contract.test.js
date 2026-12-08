import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,ITEMS,TANKS,WIDTH,DEPTH,TANK_SIZE} from '../src/simulation.js';
import {CAMERA_MODES} from '../src/camera-presets.js';

test('目前遊戲內容完整性：八車、25 武器、11 道具、三種視角',()=>{
  assert.equal(Object.keys(TANKS).length,8);
  assert.equal(Object.keys(WEAPONS).length,25);
  assert.equal(Object.keys(ITEMS).length,11);
  assert.deepEqual(CAMERA_MODES,[3,4,2]);
  assert.equal(WIDTH,300);
  assert.equal(DEPTH,300);
  assert.equal(TANK_SIZE,1.5);
});

test('原指定武器行為參數：三高射、兩雷射、兩地雷、追蹤魚叉與弧線核彈',()=>{
  for(const id of ['flak','flak_2','flak_3'])assert.ok(WEAPONS[id]?.proximity>0,id+' must have proximity fusing');
  for(const id of ['laser','skull_thunder'])assert.equal(WEAPONS[id]?.beam,true,id+' must use beam behavior');
  assert.equal(WEAPONS.mine?.mine,true);
  assert.equal(WEAPONS.cloaking_mine?.mine,true);
  assert.equal(WEAPONS.cloaking_mine?.hidden,true);
  assert.equal(WEAPONS.harpoon_missile?.homing,true);
  assert.ok(WEAPONS.harpoon_missile?.turnRate>0);
  assert.ok(WEAPONS.nuke?.arc>0);
});

test('原指定道具均有有效定義',()=>{
  for(const id of ['battlefield','vampire','ammo_double','stun','slow','repair','team_repair']){
    assert.ok(ITEMS[id],id+' must exist');
    assert.ok(ITEMS[id].cooldown>0,id+' requires cooldown');
  }
});
