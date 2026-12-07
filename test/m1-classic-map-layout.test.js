import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,WIDTH,DEPTH,RADIUS,flagSpawnCandidates} from '../src/simulation.js';
import {planGroundRoute,walkableSegment} from '../src/navigation.js';
for(const id of ['seoul','railway']){
 test(id+' all three modes, eight legal spawns, flags and reachable routes',()=>{
  for(const mode of ['FFA','TDM','FLAG_HOLD']){
   const g=new Game({mapId:id,mode,size:8,seed:42});
   assert.equal(g.tanks.length,8);
   const flags=flagSpawnCandidates(g.obstacles);assert.ok(flags.length>=2);
   const walkable=(x,z)=>g.isWalkable(x,z,RADIUS);
   for(const t of g.tanks){
    assert.ok(walkable(t.x,t.z),id+' spawn '+t.id);
    for(const [x,z] of flags){
     const route=planGroundRoute(t,{x,z},{width:WIDTH,depth:DEPTH,walkable});
     assert.ok(route.length,id+' route '+t.id);
     let last=t;
     for(const p of route){assert.ok(walkableSegment(last.x,last.z,p.x,p.z,walkable));last=p;}
    }
   }
  }
 });
 test(id+' rotationally fair, valid and unique solid footprints',()=>{
  const m=MAPS[id];assert.ok(m.name&&!m.name.includes('候選'));
  assert.ok(m.obstacles.length>=10);
  assert.equal(new Set(m.obstacles.map(o=>o.name)).size,m.obstacles.length);
  for(const o of m.obstacles){
   assert.ok(o.x1>0&&o.z1>0&&o.x2<WIDTH&&o.z2<DEPTH&&o.x2>o.x1&&o.z2>o.z1&&o.height>1);
   assert.ok(m.obstacles.some(p=>p.x1===WIDTH-o.x2&&p.x2===WIDTH-o.x1&&p.z1===DEPTH-o.z2&&p.z2===DEPTH-o.z1&&p.height===o.height));
  }
 });
}

test('palace ceremonial avenue and railway rolling-stock identities are present',()=>{
 const hall=MAPS.seoul.obstacles.find(o=>o.style==='hall');
 assert.ok(hall&&hall.x1<WIDTH/2&&hall.x2>WIDTH/2&&hall.height>=20);
 assert.equal(MAPS.seoul.obstacles.filter(o=>o.style==='gate').length,4);
 for(const style of ['locomotive','wagon','coach','freight','station'])assert.ok(MAPS.railway.obstacles.some(o=>o.style===style),style);
});
