import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
const arcs=Object.keys(WEAPONS).filter(id=>WEAPONS[id].arc);
function fixture(id,dist=60){
 const g=new Game({mode:'TDM',size:2,selectedTank:'X',botKinds:['X']});
 g.humanIds=new Set(g.tanks.map(t=>t.id));g.obstacles=[];
 const [p,e]=g.tanks;Object.assign(p,{x:150,z:220,weapon:id});Object.assign(e,{x:150,z:220-dist});
 return {g,p,e,w:WEAPONS[id]};
}
for(const id of arcs){
 for(const dist of [30,60,85])test(id+' manual lead hits continuously moving target at '+dist,()=>{
  const {g,p,e,w}=fixture(id,dist);
  for(let n=0;n<4;n++)g.update(.05,{},{[e.id]:{dx:1}});
  const flight=Math.hypot(e.x-p.x,e.z-p.z)/w.speed;
  const yaw=Math.atan2(-(e.x+e.vx*flight-p.x),-(e.z+e.vz*flight-p.z));
  const ev=g.update(.05,{},{[p.id]:{fire:true,aimYaw:yaw},[e.id]:{dx:1}});
  assert.ok(ev.some(v=>v.type==='fire'&&v.weapon===id));
  const shot=g.projectiles[0],vx=shot.vx,vz=shot.vz,range=shot.arcRange;
  assert.ok(range<w.range,'aimed shot must not overshoot to maximum range');
  for(let n=0;n<120&&g.projectiles.length;n++){
   g.update(.05,{},{[e.id]:{dx:1}});
   for(const b of g.projectiles){assert.equal(b.vx,vx);assert.equal(b.vz,vz);assert.equal(b.arcRange,range);}
  }
  assert.ok(e.hp<e.maxHp,id+' moving target must receive real damage');
 });
 test(id+' hidden and smoked targets never set implicit artillery range',()=>{
  for(const conceal of ['cloak','smoke']){
   const {g,p,e,w}=fixture(id);p.aimYaw=0;
   if(conceal==='cloak'){e.kind='S';e.abilityTime=5;}else g.smokes=[{x:e.x,z:e.z,radius:5,time:5}];
   assert.ok(g.fire(p));assert.equal(g.projectiles[0].arcRange,w.range);
  }
 });
 test(id+' intentionally missed shot retains original heading and maximum range',()=>{
  const {g,p,w}=fixture(id);p.aimYaw=.5;assert.ok(g.fire(p));
  const b=g.projectiles[0];assert.equal(b.arcRange,w.range);assert.ok(Math.abs(b.vx+Math.sin(.5)*w.speed)<1e-8);
 });
}
