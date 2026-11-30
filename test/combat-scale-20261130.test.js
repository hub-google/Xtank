import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,TANKS,WEAPONS,WIDTH,DEPTH,TANK_SIZE,tankHit} from '../src/simulation.js';
test('all eight NPC classes take player projectile damage and die',()=>{
 assert.equal(WIDTH,300);assert.equal(DEPTH,300);assert.equal(TANK_SIZE,1.5);assert.equal(WIDTH/TANKS.X.speed,30);
 for(const kind of Object.keys(TANKS)){
  const g=new Game({mode:'FFA',size:2,selectedTank:'X'}),[p,e]=g.tanks;g.obstacles=[];g.humanIds=new Set([p.id,e.id]);
  Object.assign(p,{x:100,z:100,aimYaw:0});Object.assign(e,{kind,x:100,z:85,hp:TANKS[kind].hp,maxHp:TANKS[kind].hp,shield:TANKS[kind].shield,maxShield:TANKS[kind].shield});
  const before=e.hp;g.fire(p);for(let i=0;i<10;i++)g.update(.05,{},{});assert.ok(e.hp<before,kind+' initial HP damage');assert.ok(e.shield<e.maxShield);
  for(let i=0;i<400&&e.alive;i++)g.update(.05,{},{[p.id]:{fire:true,aimYaw:0}});
  assert.equal(e.alive,false,kind+' must die');assert.equal(p.kills,1);
  for(let i=0;i<82;i++)g.update(.05,{},{});assert.equal(e.alive,true);assert.equal(e.hp,e.maxHp);
 }
});
test('square corner hit and upgraded bilateral collision damage',()=>{
 assert.equal(tankHit(.74,.74,{x:0,z:0,yaw:0},.01),true);assert.equal(tankHit(.9,.9,{x:0,z:0,yaw:0},.01),false);
 const run=points=>{const g=new Game({mode:'FFA',size:2}),[a,b]=g.tanks;g.obstacles=[];Object.assign(a,{x:100,z:100,vx:10,upgrades:{collision:points}});Object.assign(b,{x:101,z:100,vx:0});const aa=a.hp+a.shield,bb=b.hp+b.shield;g.resolveTankCollisions();return [aa-a.hp-a.shield,bb-b.hp-b.shield];};
 const base=run(0),up=run(10);assert.ok(base[0]>0&&base[1]>0);assert.equal(up[0],base[0]);assert.ok(up[1]>base[1]*2);
});

test('all 1600 attacker × defender × weapon combinations cause actual HP and shield loss',()=>{
 for(const attacker of Object.keys(TANKS))for(const defender of Object.keys(TANKS))for(const weapon of Object.keys(WEAPONS)){
  const g=new Game({mode:'FFA',size:2,selectedTank:attacker}),[p,e]=g.tanks;
  g.obstacles=[];g.humanIds=new Set([p.id,e.id]);
  Object.assign(p,{x:100,z:100,aimYaw:0,weapon});
  Object.assign(e,{kind:defender,x:100,z:85,hp:TANKS[defender].hp,maxHp:TANKS[defender].hp,shield:TANKS[defender].shield,maxShield:TANKS[defender].shield});
  assert.equal(g.fire(p),true);
  if(WEAPONS[weapon].mine){p.z=105;for(let i=0;i<20;i++)g.update(.05);e.z=99;}
  for(let i=0;i<40;i++)g.update(.05);
  const label=attacker+' / '+defender+' / '+weapon;
  assert.ok(e.hp<e.maxHp,label+' HP');assert.ok(e.shield<e.maxShield,label+' shield');
 }
});
test('all eight moving and shooting NPC classes can be defeated with actual player firing inputs',()=>{
 for(const kind of Object.keys(TANKS)){
  const g=new Game({mode:'FFA',selectedTank:'X',size:2,seed:42}),[p,e]=g.tanks;g.obstacles=[];
  Object.assign(p,{x:150,z:150,weapon:'plasma'});
  Object.assign(e,{kind,x:150,z:125,hp:TANKS[kind].hp,maxHp:TANKS[kind].hp,shield:TANKS[kind].shield,maxShield:TANKS[kind].shield,weapon:kind==='D'?'death_knight':'hurricane'});
  let hits=0,repairs=0;
  for(let n=0;n<400&&!p.kills;n++){
   const flight=Math.hypot(e.x-p.x,e.z-p.z)/WEAPONS.plasma.speed;
   const aimYaw=Math.atan2(-(e.x+e.vx*flight-p.x),-(e.z+e.vz*flight-p.z));
   const events=g.update(.05,{aimYaw,fire:true,item:p.hp<45?1:0});
   hits+=events.filter(x=>x.type==='hit'&&x.owner==='player'&&x.id===e.id).length;
   repairs+=events.filter(x=>x.type==='repair'&&x.id===e.id).length;
  }
  assert.ok(hits>0,kind+' received player shots');assert.ok(repairs>0,kind+' actively repaired');
  assert.equal(p.kills,1,kind+' defeated');assert.equal(e.hp,0);assert.equal(e.alive,false);
 }
});
