import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
function arena(size=4){
 const g=new Game({mode:'TDM',size,selectedTank:'X',botKinds:Array(size-1).fill('X')});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 const p=g.tanks[0],ally=g.tanks.find(t=>t!==p&&t.team===p.team),foes=g.tanks.filter(t=>t.team!==p.team);
 Object.assign(p,{x:150,z:150,aimYaw:0});if(ally)Object.assign(ally,{x:240,z:240});
 return {g,p,ally,foes};
}
const angle=b=>Math.atan2(b.vz,b.vx),delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
for(const weapon of ['tomahawk','harpoon_missile','ion_missile','humming_missile']){
 test(weapon+' tracks moving enemy within turn rate and inflicts damage',()=>{
  const {g,p,foes:[e]}=arena(2);p.weapon=weapon;Object.assign(e,{x:165,z:115});
  assert.ok(g.fire(p));const b=g.projectiles[0],before=angle(b);
  g.update(.05,{},{[e.id]:{dx:1}});assert.equal(b.targetId,e.id);
  assert.ok(b.vx>0);assert.ok(delta(angle(b),before)<=(WEAPONS[weapon].turnRate||2.4)*.05+1e-9);
  for(let i=0;i<80&&g.projectiles.length;i++)g.update(.05,{},{[e.id]:{dx:1}});
  assert.ok(e.hp<e.maxHp);
 });
 for(const reason of ['cloak','smoke','dead','out-of-range']){
  test(weapon+' loses '+reason+' target and acquires an eligible enemy',()=>{
   const {g,p,foes:[e,other]}=arena();p.weapon=weapon;
   Object.assign(e,{x:162,z:120,kind:'S'});Object.assign(other,{x:130,z:110});
   assert.ok(g.fire(p));const b=g.projectiles[0];g.update(.05);assert.equal(b.targetId,e.id);
   if(reason==='cloak')e.abilityTime=5;
   if(reason==='smoke')g.smokes.push({x:e.x,z:e.z,radius:5,time:6,team:e.team});
   if(reason==='dead')Object.assign(e,{alive:false,respawn:30});
   if(reason==='out-of-range')Object.assign(e,{x:290,z:290});
   g.update(.05);assert.equal(b.targetId,other.id);
  });
 }
 test(weapon+' cannot lock through cover and stops on the obstacle',()=>{
  const {g,p,foes:[e]}=arena(2);p.weapon=weapon;Object.assign(e,{x:150,z:110});
  g.obstacles=[{type:'box',x1:140,x2:160,z1:125,z2:130,height:5}];
  assert.ok(g.fire(p));const b=g.projectiles[0];g.update(.05);assert.equal(b.targetId,null);
  let impact;for(let i=0;i<40&&!impact;i++)impact=g.update(.05).find(v=>v.type==='explosion');
  assert.ok(impact);assert.equal(impact.cause,'obstacle');assert.ok(impact.z>=130&&impact.z<131);assert.equal(e.hp,e.maxHp);
 });
}
for(const weapon of ['mine','cloaking_mine']){
 test(weapon+' triggers on physical contact rather than nearby hull',()=>{
  const {g,p,foes:[e]}=arena(2);p.weapon=weapon;Object.assign(e,{x:150,z:148.5});
  assert.ok(g.fire(p));p.x=155;
  for(let i=0;i<20;i++)g.update(.05);
  assert.equal(g.projectiles.length,1);assert.equal(e.hp,e.maxHp);
  let impact;for(let i=0;i<3&&!impact;i++)impact=g.update(.05,{},{[e.id]:{dz:1}}).find(v=>v.type==='explosion');
  assert.ok(impact);assert.equal(g.projectiles.length,0);assert.ok(e.hp<e.maxHp);
 });
 test(weapon+' teammate immunity, finite ammo and lifetime',()=>{
  const {g,p,ally,foes}=arena();p.weapon=weapon;foes.forEach((e,i)=>Object.assign(e,{x:240,z:220+i*5}));
  const ammo=p.ammo[weapon];assert.ok(g.fire(p));assert.equal(p.ammo[weapon],ammo-1);p.x=155;Object.assign(ally,{x:150,z:150});
  for(let i=0;i<25;i++)g.update(.05);assert.equal(g.projectiles.length,1);
  for(let i=0;i<300;i++)g.update(.05);assert.equal(g.projectiles.length,0);assert.equal(ally.hp,ally.maxHp);
 });
 test(weapon+' three mine cap and expiry after owner death',()=>{
  const {g,p,foes}=arena();p.weapon=weapon;foes.forEach((e,i)=>Object.assign(e,{x:240,z:220+i*5}));
  for(let i=0;i<4;i++){p.x=150+i*4;p.cooldown=0;assert.ok(g.fire(p));g.update(.05);}
  assert.equal(g.projectiles.length,3);assert.equal(g.projectiles[0].x,154);
  g.hit(p,1000,foes[0].id,'hurricane');assert.equal(p.alive,false);
  for(let i=0;i<102;i++)g.update(.05);assert.equal(g.projectiles.length,0);
 });
 test(weapon+' does not explode during arming delay',()=>{
  const {g,p,foes:[e]}=arena(2);p.weapon=weapon;Object.assign(e,{x:150,z:147});
  assert.ok(g.fire(p));p.x=155;Object.assign(e,{x:150,z:150});
  for(let i=0;i<15;i++)g.update(.05);assert.equal(g.projectiles.length,1);assert.equal(e.hp,e.maxHp);
  for(let i=0;i<3;i++)g.update(.05);assert.equal(g.projectiles.length,0);assert.ok(e.hp<e.maxHp);
 });
}
