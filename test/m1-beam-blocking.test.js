import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
function arena(weapon){
 const g=new Game({mode:'TDM',size:4,selectedTank:'X',killTarget:30});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 const p=g.tanks[0],ally=g.tanks.find(t=>t!==p&&t.team===p.team);
 const [front,rear]=g.tanks.filter(t=>t.team!==p.team);
 for(const t of g.tanks)Object.assign(t,{yaw:0,aimYaw:0,cooldown:0,shield:0});
 Object.assign(p,{x:100,z:280,weapon});Object.assign(ally,{x:110,z:150});
 Object.assign(front,{x:100,z:35});Object.assign(rear,{x:100,z:10});
 return {g,p,ally,front,rear};
}
function fire(g,p){
 const events=g.update(.05,{},{[p.id]:{fire:true,aimYaw:0}});
 const beam=events.find(e=>e.type==='beam'&&e.owner===p.id);
 assert.ok(beam,'accepted shot emits actual beam endpoint');
 assert.equal(beam.weapon,p.weapon);assert.ok(Math.abs(beam.endX-p.x)<.001);
 return beam;
}
for(const weapon of ['laser','skull_thunder']){
 test(weapon+' crosses >200 units and stops at first enemy',()=>{
  const {g,p,front,rear}=arena(weapon),hp=front.hp,back=rear.hp,ammo=p.ammo[weapon];
  const beam=fire(g,p);
  assert.ok(front.hp<hp);assert.equal(rear.hp,back);
  assert.ok(Math.abs(beam.endZ-front.z)<1.1);assert.ok(beam.z-beam.endZ>200);
  assert.equal(p.ammo[weapon],ammo-1);assert.equal(p.cooldown,WEAPONS[weapon].cooldown);
  assert.equal(g.projectiles.length,0);
 });
 test(weapon+' friendly hull blocks without damage or penetration',()=>{
  const {g,p,ally}=arena(weapon);ally.x=p.x;
  const health=g.tanks.map(t=>t.hp),beam=fire(g,p);
  assert.ok(Math.abs(beam.endZ-ally.z)<1.1);
  assert.deepEqual(g.tanks.map(t=>t.hp),health);
  assert.equal(g.events.filter(e=>e.type==='hit').length,0);
 });
 test(weapon+' stops at box and circular buildings',()=>{
  for(const obstacle of [{type:'box',x1:95,x2:105,z1:170,z2:180,height:5},{type:'circle',x:100,z:175,r:5,height:5}]){
   const {g,p,front,rear}=arena(weapon);g.obstacles=[obstacle];
   const hp=front.hp,back=rear.hp,beam=fire(g,p);
   assert.equal(front.hp,hp);assert.equal(rear.hp,back);
   assert.ok(beam.endZ>=180&&beam.endZ<181);
   const impacts=g.events.filter(e=>e.type==='explosion'&&e.weapon===weapon);
   assert.equal(impacts.length,1);
   assert.equal(impacts[0].cause,'obstacle');
   assert.deepEqual([impacts[0].x,impacts[0].y,impacts[0].z],[beam.endX,.84,beam.endZ]);
   assert.equal(g.events.filter(e=>e.type==='hit').length,0);
  }
 });
 test(weapon+' ignores dead hulls but stops at first living enemy',()=>{
  const {g,p,ally,front,rear}=arena(weapon);
  Object.assign(ally,{x:100,alive:false,respawn:30});
  const hp=front.hp,back=rear.hp,beam=fire(g,p);
  assert.ok(front.hp<hp);assert.equal(rear.hp,back);assert.ok(Math.abs(beam.endZ-front.z)<1.1);
 });
}
