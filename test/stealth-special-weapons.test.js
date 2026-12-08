import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
function arena(){const g=new Game({mode:'FFA',size:4});g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));for(const t of g.tanks){t.alive=false;t.respawn=100;}return g;}
function place(t,x,z){Object.assign(t,{x,z,alive:true,cooldown:0,aimYaw:0});}
test('S invisibility persists while energy remains and does not remove physical damage',()=>{const g=arena(),[p,e]=g.tanks;place(p,30,30);place(e,30,35);p.kind='S';assert.ok(g.useAbility(p));assert.ok(p.abilityTime>0);const hp=p.hp;g.hit(p,10,e.id);assert.ok(p.hp<hp);for(let i=0;i<125;i++)g.update(.05,{},{});assert.ok(p.abilityTime>0);assert.ok(g.useAbility(p));assert.equal(p.abilityTime,0);});
test('NPC does not aim or fire at an invisible S when it is the only enemy',()=>{const g=arena(),[p,e]=g.tanks;place(p,30,30);place(e,30,40);p.kind='S';g.useAbility(p);g.ai(e,.05);assert.equal(g.projectiles.length,0);assert.equal(e.z,40);});
test('flak proximity burst damages multiple enemies',()=>{const g=arena(),[p,a,b]=g.tanks;place(p,50,50);place(a,50,32);place(b,53,32);p.weapon='flak';const hp=a.hp,hp2=b.hp;assert.ok(g.fire(p));for(let i=0;i<12;i++)g.update(.05,{},{});assert.ok(a.hp<hp);assert.ok(b.hp<hp2);assert.equal(p.ammo.flak,WEAPONS.flak.ammo-1);});
test('Tomahawk turns toward an off-axis target and loses guidance when it cloaks',()=>{const g=arena(),[p,e]=g.tanks;place(p,50,50);place(e,65,20);p.weapon='tomahawk';e.kind='S';assert.ok(g.fire(p));g.update(.05,{},{});const b=g.projectiles[0];assert.ok(b.vx>0);assert.equal(b.targetId,e.id);assert.ok(g.useAbility(e));const vx=b.vx,vz=b.vz;g.update(.05,{},{});assert.equal(b.vx,vx);assert.equal(b.vz,vz);});
