import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,WIDTH,DEPTH} from '../src/simulation.js';

test('flag carrier retreats from nearest enemy instead of chasing it',()=>{
 const g=new Game({mode:'FLAG_HOLD'}),carrier=g.tanks[1],enemy=g.tanks[4];
 g.obstacles=[];
 carrier.x=WIDTH*.5;carrier.z=DEPTH*.5;
 enemy.x=carrier.x+12;enemy.z=carrier.z;
 g.tanks=[carrier,enemy];g.flag.holder=carrier.id;g.flag.holdTime=0;g.rng=()=>0;
 const before=carrier.x;
 g.ai(carrier,.05);
 assert.ok(carrier.x<before,'flag carrier must retreat toward its safe team side');
});
test('same-team escorts protect the flag bearer rather than running at the enemy',()=>{
 const g=new Game({mode:'FLAG_HOLD'}),carrier=g.tanks[1],escort=g.tanks[2],enemy=g.tanks[4];
 g.obstacles=[];carrier.x=20;carrier.z=DEPTH/2;
 escort.x=50;escort.z=DEPTH/2;enemy.x=55;enemy.z=DEPTH/2;
 g.tanks=[carrier,escort,enemy];g.flag.holder=carrier.id;g.rng=()=>0;
 const before=escort.x;
 g.ai(escort,.05);
 assert.ok(escort.x<before,'escort should approach allied carrier and cover, not nearest enemy');
});
test('AI refuses shots through solid cover and shoots after a clear line opens',()=>{
 const g=new Game({mode:'FFA'}),shooter=g.tanks[1],enemy=g.tanks[0];
 shooter.x=25;shooter.z=20;shooter.weapon='hurricane';shooter.cooldown=0;
 enemy.x=35;enemy.z=20;g.tanks=[shooter,enemy];
 g.obstacles=[{type:'box',x1:29,z1:17,x2:31,z2:23,height:3,name:'cover'}];
 g.rng=()=>0;
 g.ai(shooter,.05);
 assert.equal(g.projectiles.length,0,'bots must not shoot through cover');
 g.obstacles=[];shooter.cooldown=0;
 g.ai(shooter,.05);
 assert.equal(g.projectiles.length,1,'bots fire when the obstacle is removed');
});
