import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, WEAPONS} from '../src/simulation.js';

test('NPC picks a visible firing target when the closest enemy is behind cover',()=>{
 const game=new Game({mode:'FFA',size:3,selectedTank:'X',seed:7});
 const bot=game.tanks[1],near=game.tanks[0],far=game.tanks[2];
 bot.x=120;bot.z=120;bot.weapon='plasma';
 near.x=125;near.z=120;
 far.x=120;far.z=138;
 // Isolate the shooting priority, not pathfinding or projectile geometry.
 game.lineClear=(_x,_z,x,z)=>Math.hypot(x-far.x,z-far.z)<1;
 bot.aiThink=2;bot.aiRoute=[];
 game.rng=()=>0; // guarantee the firing decision while testing target priority
 game.ai(bot,.05);
 const want=Math.atan2(-(far.x-bot.x),-(far.z-bot.z));
 assert.ok(Math.abs(bot.aimYaw-want)<.05,
  'bot must aim at the clear secondary enemy, not at the occluded closest enemy');
 assert.ok(game.events.some(e=>e.type==='fire'&&e.owner===bot.id),
  'bot must be able to fire rather than waiting for the closest enemy to emerge');
});

test('a normal NPC projectile can damage and defeat a player, who respawns',()=>{
 const game=new Game({mode:'FFA',size:2,selectedTank:'X',seed:19});
 const player=game.tanks[0],bot=game.tanks[1];
 // A wide, obstacle-free segment on the desk map.
 player.x=86;player.z=78;player.shield=0;player.hp=23;
 bot.x=86;bot.z=88;bot.weapon='plasma';bot.cooldown=0;
 assert.ok(WEAPONS.plasma.damage>0);
 const seen=[];
 for(let i=0;i<600;i++){
  seen.push(...game.update(.05,{},{}));
  if(seen.some(e=>e.type==='respawn'&&e.id==='player'))break;
 }
 assert.ok(seen.some(e=>e.type==='hit'&&e.id==='player'&&e.owner===bot.id),
  'NPC shots should produce authoritative player hit events');
 assert.ok(seen.some(e=>e.type==='death'&&e.id==='player'),
  'NPC projectiles should be able to kill the player');
 assert.ok(seen.some(e=>e.type==='respawn'&&e.id==='player'),
  'the dead player should respawn in a legal point');
 assert.equal(player.alive,true);
});

test('the player is able to defeat an NPC with ordinary aim/fire input',()=>{
 const game=new Game({mode:'FFA',size:2,selectedTank:'D',seed:41});
 const player=game.tanks[0],bot=game.tanks[1];
 player.x=85;player.z=83;player.aimYaw=0;player.weapon='death_knight';
 bot.x=85;bot.z=74;bot.hp=20;bot.shield=0;
 // Do not inject damage directly. Use the normal simulation INPUT path.
 const events=[];
 for(let i=0;i<260;i++){
  events.push(...game.update(.05,{aimYaw:0,fire:true},{}));
  if(events.some(e=>e.type==='death'&&e.id===bot.id))break;
 }
 assert.ok(events.some(e=>e.type==='hit'&&e.owner==='player'&&e.id===bot.id));
 assert.ok(events.some(e=>e.type==='death'&&e.id===bot.id));
 assert.ok(player.kills>=1);
});
