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

test('contested flag is picked by the closer BLUE tank even though RED player appears first in the roster',()=>{
 const g=new Game({mode:'FLAG_HOLD',seed:101});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(const v of g.tanks){v.alive=false;v.respawn=100;}
 const red=g.tanks[0],blue=g.tanks[4],x=WIDTH/2,z=DEPTH/2;
 g.flag={x,z,holder:null,holdTime:0,respawn:0};
 Object.assign(red,{x:x+1.45,z,alive:true});
 Object.assign(blue,{x:x-.20,z,alive:true});
 const events=g.update(.05);
 assert.equal(g.flag.holder,blue.id,'the closer opponent should get the flag');
 assert.deepEqual(events.filter(e=>e.type==='flagPickup').map(e=>e.id),[blue.id]);
});
test('flag tie uses deterministic seeded choice, not fixed team or array order',()=>{
 const g=new Game({mode:'FLAG_HOLD',seed:2026});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(const v of g.tanks){v.alive=false;v.respawn=100;}
 const red=g.tanks[0],blue=g.tanks[4],x=WIDTH/2,z=DEPTH/2;
 g.flag={x,z,holder:null,holdTime:0,respawn:0};
 Object.assign(red,{x:x+1,z,alive:true});
 Object.assign(blue,{x:x-1,z,alive:true});
 g.rng=()=>.99;
 g.update(.05);
 assert.equal(g.flag.holder,blue.id,'a tie cannot always favor the earlier red roster entry');
});

test('a single uncontested flag pickup must not consume match RNG',()=>{
 const g=new Game({mode:'FLAG_HOLD',seed:322});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(const v of g.tanks){v.alive=false;v.respawn=100;}
 const red=g.tanks[0];const x=WIDTH/2,z=DEPTH/2;
 Object.assign(red,{x,z,alive:true});
 g.flag={x,z,holder:null,holdTime:0,respawn:0};
 let calls=0;g.rng=()=>{calls++;return .75;};
 g.update(.05);
 assert.equal(g.flag.holder,red.id);
 assert.equal(calls,0,'uncontested pickup should not alter subsequent bot RNG');
});
test('a genuine equal-distance flag contest consumes exactly one deterministic tie breaker',()=>{
 const g=new Game({mode:'FLAG_HOLD',seed:322});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(const v of g.tanks){v.alive=false;v.respawn=100;}
 const red=g.tanks[0],blue=g.tanks[4],x=WIDTH/2,z=DEPTH/2;
 Object.assign(red,{x:x-1,z,alive:true});Object.assign(blue,{x:x+1,z,alive:true});
 g.flag={x,z,holder:null,holdTime:0,respawn:0};
 let calls=0;g.rng=()=>{calls++;return .95;};
 g.update(.05);
 assert.equal(g.flag.holder,blue.id);
 assert.equal(calls,1);
});
