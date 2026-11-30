import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,TANKS,WIDTH,DEPTH,TANK_SIZE,tankHit} from '../src/simulation.js';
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
