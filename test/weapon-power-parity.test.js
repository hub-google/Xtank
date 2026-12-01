import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,TANKS} from '../src/simulation.js';

// These are regression cases to execute only during the single final QA gate.
test('weapon class power and active damage buff affect both direct and splash',()=>{
 const game=new Game({mode:'FFA',selectedTank:'D',size:2});
 const [attacker,target]=game.tanks;
 attacker.abilityTime=5;
 attacker.upgrades={attack:0};
 target.x=100;target.z=100;target.shield=0;target.hp=140;target.maxHp=140;
 game.lineClear=()=>true;
 attacker.weapon='napalm';attacker.cooldown=0;
 attacker.x=100;attacker.z=115;attacker.aimYaw=0;
 assert.equal(game.fire(attacker),true);
 const bullet=game.projectiles.at(-1);
 assert.equal(bullet.powerScale,TANKS.D.power*1.2);
 const before=target.hp;
 // Detonation at impact is processed by the authoritative combat simulation.
 bullet.x=100;bullet.z=100;
 game.detonate(bullet);
 assert.ok(target.hp<before);
 assert.ok(Math.abs(target.hp-(before-48*TANKS.D.power*1.2))<.01);
});

test('live fired projectiles retain their launch-time damage bonus',()=>{
 const game=new Game({mode:'FFA',selectedTank:'D',size:2});
 const attacker=game.tanks[0],target=game.tanks[1];
 attacker.abilityTime=5;attacker.weapon='chemical';attacker.cooldown=0;
 assert.equal(game.fire(attacker),true);
 const bullet=game.projectiles.at(-1);
 attacker.abilityTime=0;
 target.shield=0;target.hp=140;target.maxHp=140;
 bullet.x=target.x;bullet.z=target.z;
 game.lineClear=()=>true;
 const start=target.hp;
 game.detonate(bullet);
 assert.ok(target.hp<start);
 assert.equal(bullet.powerScale,TANKS.D.power*1.2);
});
