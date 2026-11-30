import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WEAPONS} from '../src/simulation.js';
function setup(id){const g=new Game({mode:'FFA',size:2});g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));const [p,e]=g.tanks;Object.assign(p,{x:150,z:280,weapon:id,aimYaw:0,cooldown:0});Object.assign(e,{x:150,z:25});return {g,p,e};}
for(const id of ['laser','skull_thunder']){test(id+' hits 255m in one tick',()=>{const {g,p,e}=setup(id);const hp=e.hp;g.fire(p);const events=g.update(.05,{},{});assert.ok(e.hp<hp);const beam=events.find(x=>x.type==='beam');assert.ok(beam&&beam.z-beam.endZ>250);assert.equal(g.projectiles.length,0);});test(id+' stops at solid wall',()=>{const {g,p,e}=setup(id);g.obstacles=[{type:'box',x1:140,x2:160,z1:145,z2:155,height:10}];const hp=e.hp;g.fire(p);const events=g.update(.05,{},{});assert.equal(e.hp,hp);assert.ok(events.find(x=>x.type==='beam').endZ>=155);});}
test('three separate flak weapons with different blast radii',()=>{assert.ok(WEAPONS.flak.splash<WEAPONS.flak_2.splash);assert.ok(WEAPONS.flak_2.splash<WEAPONS.flak_3.splash);for(const id of ['flak','flak_2','flak_3'])assert.ok(WEAPONS[id].proximity>0);});
