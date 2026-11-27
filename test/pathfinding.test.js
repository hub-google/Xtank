import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,WIDTH,DEPTH,RADIUS} from '../src/simulation.js';
import {walkableSegment,planGroundRoute} from '../src/navigation.js';
test('navigation plans legal continuous routes from all red and blue eight-player spawns to flag zones',()=>{
 for(const mapId of Object.keys(MAPS)){
  const g=new Game({mapId,mode:'FLAG_HOLD',seed:4242});
  const walk=(x,z)=>g.isWalkable(x,z,RADIUS+.08);
  for(const p of g.tanks){
   const start={x:p.x,z:p.z},goal={x:g.flag.x,z:g.flag.z};
   const route=planGroundRoute(start,goal,{width:WIDTH,depth:DEPTH,walkable:walk});
   assert.ok(route.length>0,mapId+' '+p.id+' failed to path to flag');
   let prev=start;
   for(const point of route){
    assert.ok(walk(point.x,point.z),mapId+' blocked nav point '+JSON.stringify(point));
    assert.ok(walkableSegment(prev.x,prev.z,point.x,point.z,walk),mapId+' route crosses obstacle');
    prev=point;
   }
   assert.ok(Math.hypot(prev.x-goal.x,prev.z-goal.z)<1.6,mapId+' cannot reach flag');
  }
 }
});
test('obstacle wall routes around rather than through cover',()=>{
 const blocked=(x,z)=>x>3&&x<7&&z>1&&z<9;
 const walk=(x,z)=>x>=.5&&z>=.5&&x<=12&&z<=10&&!blocked(x,z);
 const start={x:1,z:5},goal={x:10,z:5};
 assert.equal(walkableSegment(start.x,start.z,goal.x,goal.z,walk),false);
 const route=planGroundRoute(start,goal,{width:12,depth:10,walkable:walk,step:1});
 assert.ok(route.length>=2);
 let cur=start;for(const next of route){assert.ok(walkableSegment(cur.x,cur.z,next.x,next.z,walk));cur=next;}
 assert.ok(Math.hypot(cur.x-goal.x,cur.z-goal.z)<.01);
});
test('unreachable target returns empty route without infinite loops',()=>{
 const walk=(x,z)=>x>=.2&&z>=.2&&x<=12&&z<=12&&!(x>5&&x<7);
 const result=planGroundRoute({x:2,z:6},{x:10,z:6},{width:12,depth:12,walkable:walk,step:1});
 assert.deepEqual(result,[]);
});
