import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
function arena(size=4){
 const g=new Game({mode:'TDM',size,selectedTank:'X',botKinds:Array(size-1).fill('X')});
 g.humanIds=new Set(g.tanks.map(t=>t.id));g.obstacles=[];
 const p=g.tanks[0],ally=g.tanks.find(t=>t!==p&&t.team===p.team),foes=g.tanks.filter(t=>t.team!==p.team);
 return {g,p,ally,foes};
}
test('high altitude obstacle explosion cannot damage a ground target outside the actual blast radius',()=>{
 const {g,p,ally,foes:[e,other]}=arena();
 Object.assign(p,{x:100,z:150,weapon:'napalm',aimYaw:0});
 Object.assign(ally,{x:125,z:150});
 Object.assign(e,{x:105,z:124});Object.assign(other,{x:100,z:90});
 g.obstacles=[{type:'box',x1:95,x2:101,z1:115,z2:120,height:30,name:'tall-wall'}];
 assert.ok(g.fire(p));let impact;
 for(let i=0;i<100&&!impact;i++)impact=g.update(.05).find(v=>v.type==='explosion');
 assert.ok(impact);assert.equal(impact.cause,'obstacle');assert.ok(impact.y>10);
 assert.ok(Math.hypot(e.x-impact.x,e.z-impact.z)<WEAPONS.napalm.splash);
 assert.equal(e.hp,e.maxHp);assert.equal(e.shield,e.maxShield);
});
test('nuclear proximity fuse waits until the projectile approaches the hull in 3D',()=>{
 const {g,p,foes:[e]}=arena(2);
 Object.assign(p,{x:100,z:150,weapon:'nuke',aimYaw:0});
 Object.assign(e,{x:100,z:110});
 assert.ok(g.fire(p));let impact;
 for(let i=0;i<100&&!impact;i++)impact=g.update(.05).find(v=>v.type==='explosion');
 assert.ok(impact);assert.ok(Math.hypot(e.x-impact.x,e.z-impact.z,Math.max(0,impact.y-1.5))<=WEAPONS.nuke.proximity+.3);
 assert.ok(e.hp<e.maxHp);
});
for(const weapon of ['flak','flak_2','flak_3','napalm','chemical','nitromethane','nuke','roller','tomahawk','harpoon_missile','ion_missile','humming_missile','mine','cloaking_mine']){
 test(weapon+' blast falloff, multiple targets and friendly immunity',()=>{
  const {g,p,ally,foes:[near,far]}=arena(),w=WEAPONS[weapon];
  Object.assign(p,{x:100,z:130});Object.assign(ally,{x:100,z:100+w.splash*.2});
  Object.assign(near,{x:100+w.splash*.15,z:100});
  Object.assign(far,{x:100-w.splash*.7,z:100});
  const total=t=>t.hp+t.shield,base=total(near);
  g.detonate({kind:weapon,x:100,z:100,y:.84,owner:p.id,team:p.team,powerScale:1});
  assert.ok(total(near)<base);assert.ok(total(far)<base);assert.ok(total(near)<total(far));
  assert.equal(total(ally),ally.maxHp+ally.maxShield);
 });
}
test('a building blocks blast damage to a tank behind it',()=>{
 const {g,p,ally,foes:[near,far]}=arena();
 Object.assign(p,{x:100,z:130});Object.assign(ally,{x:125,z:100});
 Object.assign(near,{x:96,z:100});Object.assign(far,{x:104,z:100});
 g.obstacles=[{type:'box',x1:101,x2:102,z1:95,z2:105,height:4}];
 g.detonate({kind:'napalm',x:100,z:100,y:.84,owner:p.id,team:p.team,powerScale:1});
 assert.ok(near.hp<near.maxHp);assert.equal(far.hp,far.maxHp);assert.equal(far.shield,far.maxShield);
});
