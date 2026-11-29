import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';
test('ram at tick zero cannot damage the same pair again before cooldown',()=>{
 const g=new Game({mode:'FFA',size:2});
 const [a,b]=g.tanks;
 const overlap=()=>{a.x=7;a.z=7;b.x=7.5;b.z=7;a.vx=5;b.vx=-5;a.vz=b.vz=0;};
 overlap();g.resolveTankCollisions();
 assert.equal(g.events.filter(e=>e.type==='ram').length,1);
 const shield=a.shield;
 g.tick=.1;overlap();g.resolveTankCollisions();
 assert.equal(g.events.filter(e=>e.type==='ram').length,1);
 assert.equal(a.shield,shield);
 g.tick=.61;overlap();g.resolveTankCollisions();
 assert.equal(g.events.filter(e=>e.type==='ram').length,2);
 assert.ok(a.shield<shield);
});
