import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, WEAPONS, MAPS, MAP_SCALE, MAP_SCALE_Z} from '../src/simulation.js';
import {planGroundRoute,walkableSegment} from '../src/navigation.js';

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

test('flag AI returns to base or pursues a free flag when every enemy is dead',()=>{
 for(const mapId of Object.keys(MAPS)){
  for(const carrier of [true,false]){
   const g=new Game({mode:'FLAG_HOLD',size:2,mapId,flagTarget:5,seed:72});
   const [enemy,bot]=g.tanks;
   enemy.alive=false;enemy.respawn=4;
   const homeX=(bot.team===0?4:44)*MAP_SCALE,homeZ=13*MAP_SCALE_Z;
   const x=homeX,z=homeZ+20;
   assert.ok(g.isWalkable(x,z),mapId+' objective fixture is walkable');
   Object.assign(bot,{x,z,aiThink:0,aiRoute:null});
   if(carrier){g.flag.holder=bot.id;g.flag.x=x;g.flag.z=z;}
   else{g.flag.holder=null;g.flag.respawn=0;g.flag.x=homeX;g.flag.z=homeZ;}
   for(let i=0;i<5;i++)g.update(.05);
   assert.equal(bot.aiGoalX,homeX,mapId);
   assert.equal(bot.aiGoalZ,homeZ,mapId);
   assert.ok(Math.hypot(bot.x-x,bot.z-z)>.1,mapId+' objective movement');
   assert.ok(bot.z<z,mapId+' toward objective');
  }
 }
});

test('stunned NPC is stationary and never advertises stale motion to predictive aim',()=>{
 const g=new Game({mode:'FFA',size:2,seed:43});
 const bot=g.tanks[1];Object.assign(bot,{vx:6,vz:-4,stunTime:2});
 const before=[bot.x,bot.z];
 g.update(.05);
 assert.equal(bot.vx,0);assert.equal(bot.vz,0);
 assert.deepEqual([bot.x,bot.z],before);
});

test('navigation connects exact off-grid endpoints without routing through a wall',()=>{
 const start={x:5.2,z:2},goal={x:9,z:2};
 const walkable=(x,z)=>x>=0&&x<=12&&z>=0&&z<=12&&!(x>=5.4&&x<=5.9&&z<=8);
 for(const [from,to] of [[start,goal],[goal,start]]){
  const route=planGroundRoute(from,to,{width:12,depth:12,step:2,walkable});
  assert.ok(route.length>1);
  assert.deepEqual(route.at(-1),to);
  let previous=from;
  for(const point of route){
   assert.ok(walkableSegment(previous.x,previous.z,point.x,point.z,walkable,.1),'no waypoint may cross the wall');
   previous=point;
  }
 }
});
