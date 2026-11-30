import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';
test('timed FFA has no kill cap',()=>{const g=new Game({mode:'FFA',size:2,minutes:10});assert.equal(g.time,600);assert.equal(g.target,null);const [p,b]=g.tanks;p.score=12;g.hit(b,10000,p.id);assert.equal(g.ended,false);g.time=.01;g.humanIds=new Set(g.tanks.map(t=>t.id));g.update(.05,{});assert.equal(g.ended,true);});
test('capturing the flag at the friendly home base awards each point',()=>{
 const g=new Game({mode:'FLAG_HOLD',size:2,flagTarget:2});
 assert.equal(g.time,null);
 const [p,b]=g.tanks;g.humanIds=new Set(g.tanks.map(t=>t.id));
 p.x=25;p.z=121.875;g.flag.holder=p.id;
 g.update(.05,{});assert.equal(g.scores[0],1);assert.equal(g.flag.holder,null);assert.equal(g.flag.respawn,2);
 g.spawnFlag();g.flag.holder=p.id;g.update(.05,{});assert.equal(g.scores[0],2);assert.equal(g.ended,true);
 const other=new Game({mode:'FLAG_HOLD',size:2});const [owner,enemy]=other.tanks;
 other.flag.holder=owner.id;other.hit(owner,10000,enemy.id);
 assert.equal(other.flag.holder,null);assert.equal(other.flag.respawn,0);
});
