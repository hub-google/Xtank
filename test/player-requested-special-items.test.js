import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,ITEMS,DEFAULT_ITEM_SLOTS} from '../src/simulation.js';
const setup=({mode='TDM',size=4,teamCount=2,killTarget=30}={})=>{
 const g=new Game({mode,size,teamCount,killTarget});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(const t of g.tanks){t.x=20+(t.team*30);t.z=60;t.cooldown=0;}
 return g;
};
test('11 consumable types and seven equipped slots are defined',()=>{
 assert.equal(Object.keys(ITEMS).length,11);assert.equal(DEFAULT_ITEM_SLOTS.length,7);
});
test('大戰場 destroys all enemy tanks and never allied tanks',()=>{
 const g=setup(),source=g.tanks[0],foes=g.tanks.filter(t=>t.team!==source.team),allies=g.tanks.filter(t=>t.team===source.team&&t!==source);
 source.itemSlots=['battlefield'];source.itemsRemaining={battlefield:1};source.itemsUsed={};
 assert.equal(g.useItem(source,1),true);
 assert.ok(foes.every(t=>!t.alive));assert.ok(allies.every(t=>t.alive));
 assert.equal(source.itemsRemaining.battlefield,0);assert.equal(source.itemsUsed.battlefield,1);
 assert.equal(g.useItem(source,1),false);
});
test('吸血鬼 drains enemy HP through shield and heals the caster over 5 seconds',()=>{
 const g=setup(),source=g.tanks[0],enemy=g.tanks.find(t=>t.team!==source.team);
 g.tanks=[source,enemy];source.hp=source.maxHp-20;source.itemSlots=['vampire'];
 const beforeHp=enemy.hp,beforeShield=enemy.shield;
 assert.equal(g.useItem(source,1),true);
 for(let i=0;i<20;i++)g.update(.05,{},{});
 assert.ok(enemy.hp<beforeHp);assert.equal(enemy.shield,beforeShield);
 assert.ok(source.hp>source.maxHp-20);
 assert.ok(source.vampireTime>3.5&&source.vampireTime<4.5);
});
test('彈藥翻倍 doubles current finite ammo and never infinite ammo',()=>{
 const g=setup(),p=g.tanks[0];p.itemSlots=['ammo_double'];
 const before=p.ammo.nuke;
 assert.equal(g.useItem(p,1),true);assert.equal(p.ammo.nuke,before*2);
 assert.equal(p.ammo.hurricane,undefined);
 assert.equal(g.useItem(p,1),false);
});
test('定身 5 秒 and 減速 10 秒 select closest living enemy',()=>{
 const g=setup(),p=g.tanks[0],enemies=g.tanks.filter(t=>t.team!==p.team);
 enemies[0].x=p.x+5;enemies[0].z=p.z+5;
 if(enemies[1]){enemies[1].x=p.x+30;enemies[1].z=p.z+30;}
 p.itemSlots=['stun','slow'];
 assert.equal(g.useItem(p,1),true);assert.equal(enemies[0].stunTime,5);
 assert.equal(g.useItem(p,2),true);assert.equal(enemies[0].slowTime,10);
 const [x,z]=[enemies[0].x,enemies[0].z];
 g.update(.05,{},{[enemies[0].id]:{dx:1,dz:0,fire:true}});
 assert.equal(enemies[0].x,x);assert.equal(enemies[0].z,z);
});
test('TDM supports 8 independent teams and configured score-to-win',()=>{
 const g=setup({size:8,teamCount:8,killTarget:1}),p=g.tanks[0],enemy=g.tanks[1];
 assert.equal(g.scores.length,8);assert.equal(new Set(g.tanks.map(t=>t.team)).size,8);
 g.hit(enemy,99999,p.id);
 assert.equal(g.scores[0],1);assert.equal(g.ended,true);
});
