import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,ITEMS} from '../src/simulation.js';
function arena(item){
 const g=new Game({mode:'TDM',size:4,selectedTank:'X',botKinds:['X','X','X']});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));const p=g.tanks[0],a=g.tanks[1],e=g.tanks[2],f=g.tanks[3];
 Object.assign(p,{x:100,z:100,hp:40,shield:15,itemSlots:[item],itemsRemaining:{[item]:1},itemsUsed:{},equippedWeapons:['flak']});
 Object.assign(a,{x:100,z:104,hp:40});Object.assign(e,{x:100,z:110});Object.assign(f,{x:100,z:130});
 p.ammo.flak=4;return {g,p,a,e,f};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
for(const item of Object.keys(ITEMS)){
 test(item+' actual use and one stock, cooldown and rejection',()=>{
  const {g,p,a,e,f}=arena(item);
  assert.equal(g.useItem(p,1),true);assert.equal(p.itemsRemaining[item],0);assert.equal(p.itemsUsed[item],1);
  assert.equal(p.itemCooldowns[item],ITEMS[item].cooldown);assert.equal(g.useItem(p,1),false);assert.equal(p.itemsUsed[item],1);
  switch(item){
   case 'repair':assert.equal(p.hp,70);break;
   case 'shield_cell':assert.equal(p.shield,50);break;
   case 'speed_boost':assert.equal(p.boostTime,5);break;
   case 'radar_ping':assert.equal(p.radarTime,5);break;
   case 'smoke':assert.equal(g.smokes[0].time,6);break;
   case 'team_repair':assert.equal(g.repairFields[0].time,5);break;
   case 'battlefield':assert.equal(e.alive,false);assert.equal(f.alive,false);assert.equal(a.alive,true);break;
   case 'vampire':assert.equal(p.vampireTime,5);break;
   case 'ammo_double':assert.equal(p.ammo.flak,8);break;
   case 'stun':assert.equal(e.stunTime,5);break;
   case 'slow':assert.equal(e.slowTime,10);break;
  }
 });
}
test('team repair heals exactly 30 HP in 5 seconds even with non-divisible final tick and excludes enemies',()=>{
 const {g,p,a,e}=arena('team_repair');assert.ok(g.useItem(p,1));
 for(let i=0;i<120;i++)g.update(.043);
 close(p.hp,70);close(a.hp,70);assert.equal(e.hp,100);assert.equal(g.repairFields.length,0);
});
test('vampire drains exactly 40 HP per enemy and never their shields or allies',()=>{
 const {g,p,a,e,f}=arena('vampire');assert.ok(g.useItem(p,1));
 for(let i=0;i<120;i++)g.update(.043);
 close(e.hp,60);close(f.hp,60);close(p.hp,100);close(a.hp,40);assert.equal(e.shield,65);assert.equal(p.vampireTime,0);
});
test('temporary smoke, radar and speed expire; immobilize and slow affect real movement',()=>{
 for(const item of ['smoke','radar_ping','speed_boost','stun','slow']){
  const {g,p,e}=arena(item);assert.ok(g.useItem(p,1));const initial=e.x,initialP=p.x;
  for(let i=0;i<20;i++)g.update(.05,{},{[e.id]:{dx:['stun','slow'].includes(item)?1:0},[p.id]:{dx:item==='speed_boost'?1:0}});
  if(item==='stun')close(e.x,initial);
  if(item==='slow')close(e.x-initial,5);
  if(item==='speed_boost')close(p.x-initialP,12.5);
  for(let i=0;i<220;i++)g.update(.05);
  assert.equal(p.boostTime,0);assert.equal(p.radarTime,0);assert.equal(e.stunTime,0);assert.equal(e.slowTime,0);assert.equal(g.smokes.length,0);
 }
});
