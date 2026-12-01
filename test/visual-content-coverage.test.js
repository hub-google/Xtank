import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,ITEMS,TANKS} from '../src/simulation.js';
import {WEAPON_AUDIO} from '../src/audio.js';
import {equipmentIcon} from '../src/equipment-icon.js';
import {createProjectileVisual} from '../src/projectile-visuals.js';

test('every one of the 25 weapons declares a distinct complete audio signature',()=>{
 const ids=Object.keys(WEAPONS);
 assert.equal(ids.length,25);
 assert.deepEqual(Object.keys(WEAPON_AUDIO).sort(),[...ids].sort());
 for(const id of ids){
  const s=WEAPON_AUDIO[id];
  assert.equal(s.length,6,id+' signature has six parameters');
  assert.ok(s.every(Number.isFinite),id+' all signature parameters must be finite');
  assert.ok(s[0]>0&&s[1]>0&&s[2]>0&&s[3]>0,id+' plays audible positive frequency and volume');
 }
 assert.equal(new Set(Object.values(WEAPON_AUDIO).map(v=>v.join(','))).size,25);
});

test('all weapons have 3D projectile assets and a visible vector equipment icon',()=>{
 for(const [id,weapon] of Object.entries(WEAPONS)){
  const visual=createProjectileVisual(id,weapon);
  assert.equal(visual.userData.weaponKind,id);
  assert.ok(visual.children.length>0,id+' has physical visual geometry');
  let hasMesh=false;
  visual.traverse(x=>{if(x.isMesh)hasMesh=true;});
  assert.ok(hasMesh,id+' has at least one 3D mesh');
  const svg=equipmentIcon(id);
  assert.match(svg,/<svg/);
  assert.ok(svg.includes('viewBox="0 0 64 64"'));
  const geometries=new Set(),materials=new Set();
  visual.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry);
   if(o.material)materials.add(o.material);
  });
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
 }
});

test('all 11 inventory items have their own non-placeholder SVG marks',()=>{
 assert.equal(Object.keys(ITEMS).length,11);
 const icons=Object.keys(ITEMS).map(equipmentIcon);
 for(const svg of icons){assert.match(svg,/<svg/);assert.ok(!svg.includes('undefined'));}
 assert.equal(new Set(icons).size,11);
});

test('special weapon behaviors match explicitly requested rules',()=>{
 assert.equal(TANKS.D.ability,'nitro','D-TANK has a damage boost');
 assert.equal(TANKS.A.ability,'radar','A-TANK has radar');
 assert.equal(TANKS.S.ability,'invisible','S-TANK can cloak');
 assert.ok(WEAPONS.nuke.arc>0&&WEAPONS.nuke.proximity>0,'nuclear artillery is arcing airburst flak');
 assert.equal(WEAPONS.harpoon_missile.homing,true);
 assert.equal(WEAPONS.cloaking_mine.mine,true);
 assert.equal(WEAPONS.cloaking_mine.hidden,true);
 assert.equal(WEAPONS.mine.hidden,undefined);
 assert.ok(['flak','flak_2','flak_3'].every(k=>WEAPONS[k].proximity>0));
 assert.ok(WEAPONS.laser.beam&&WEAPONS.skull_thunder.beam);
});
