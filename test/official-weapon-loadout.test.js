import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';
import {battleWeaponKeys,LEGACY_WEAPON_KEYS} from '../src/weapon-loadout.js';

test('official battle shortcuts display only weapons carried by the selected vehicle',()=>{
 assert.deepEqual(battleWeaponKeys(new Set(['plasma']),'hurricane'),['plasma']);
 assert.deepEqual(battleWeaponKeys(new Set(['chemical','plasma','chemical']),'hurricane'),['chemical','plasma']);
 assert.deepEqual(battleWeaponKeys(new Set(['not-a-weapon']),'hurricane'),[]);
});

test('local practice retains its independent legacy shortcuts',()=>{
 const keys=battleWeaponKeys(null,'flak');
 assert.equal(keys.length,LEGACY_WEAPON_KEYS.length);
 assert.equal(keys[4],'flak');
 assert.ok(keys.includes('hurricane'));
});

test('ammo double affects only finite ammunition of carried weapons',()=>{
 const game=new Game({mode:'FFA',selectedTank:'X',size:2});
 const player=game.tanks[0];
 player.itemSlots=['ammo_double'];
 player.equippedWeapons=['chemical','hurricane'];
 player.ammo.chemical=4;
 player.ammo.flak=5;
 const unchangedFlak=player.ammo.flak;
 assert.equal(game.useItem(player,1),true);
 assert.equal(player.ammo.chemical,8);
 assert.equal(player.ammo.flak,unchangedFlak,'unowned or unequipped weapon must not receive ammo');
 assert.equal(player.itemCooldowns.ammo_double,25);
});

test('ammo double is not consumed when no carried finite ammunition can increase',()=>{
 const game=new Game({mode:'FFA',selectedTank:'X'});
 const player=game.tanks[0];
 player.itemSlots=['ammo_double'];
 player.equippedWeapons=['hurricane','chemical'];
 player.ammo.chemical=0;
 assert.equal(game.useItem(player,1),false);
 assert.equal(player.itemCooldowns.ammo_double,undefined);
});
