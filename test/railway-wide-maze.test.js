import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createClassicObstacle,createRailwayMazeVisual} from '../src/classic-map-art.js';
import {Game,MAPS,WIDTH,DEPTH,initialTankLayout,flagSpawnCandidates,isWalkable} from '../src/simulation.js';
import {planGroundRoute,walkableSegment} from '../src/navigation.js';
const obstacles=MAPS.railway.obstacles;
const gap=(a,b)=>Math.hypot(Math.max(a.x1-b.x2,b.x1-a.x2,0),Math.max(a.z1-b.z2,b.z1-a.z2,0));
test('railway maze is dense, symmetric and has 12-unit minimum passages',()=>{
 assert.ok(obstacles.length>=32);
 const area=obstacles.reduce((sum,o)=>sum+(o.x2-o.x1)*(o.z2-o.z1),0);
 assert.ok(area/(WIDTH*DEPTH)>=.18&&area/(WIDTH*DEPTH)<=.30);
 for(let i=0;i<obstacles.length;i++){
  const a=obstacles[i];
  assert.ok(Math.min(a.x1,a.z1,WIDTH-a.x2,DEPTH-a.z2)>=12);
  assert.ok(obstacles.some(b=>b.x1===WIDTH-a.x2&&b.x2===WIDTH-a.x1&&b.z1===DEPTH-a.z2&&b.z2===DEPTH-a.z1&&b.height===a.height));
  for(let j=i+1;j<obstacles.length;j++)assert.ok(gap(a,obstacles[j])>=12,a.name+' '+obstacles[j].name);
 }
});
test('wide railway passages form one connected arena and preserve all spawn candidates',()=>{
 const clear=(x,z)=>isWalkable(x,z,5,obstacles),cells=new Set();
 for(let x=6;x<WIDTH-5;x+=2)for(let z=6;z<DEPTH-5;z+=2)if(clear(x,z))cells.add(x+','+z);
 const queue=[cells.values().next().value],seen=new Set(queue);
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i].split(',').map(Number);
  for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
   const key=(x+dx)+','+(z+dz);
   if(cells.has(key)&&!seen.has(key)&&walkableSegment(x,z,x+dx,z+dz,clear)){seen.add(key);queue.push(key);}
  }
 }
 assert.equal(seen.size,cells.size);
 const raw=[[4,6],[4,13],[4,19],[4,26],[44,6],[44,13],[44,19],[44,26],[5,3],[5,10],[5,22],[5,29],[43,3],[43,10],[43,22],[43,29],[4,5],[44,5],[4,27],[44,27],[12,4],[36,28],[12,28],[36,4],[24,1.6],[24,30.4],[6,16],[42,16],[24,12.8],[24,19.2],[19,16],[29,16]];
 for(const [x,z] of raw)assert.ok(clear(x*WIDTH/48,z*DEPTH/32),'spawn clearance');
 const flags=flagSpawnCandidates(obstacles);assert.equal(flags.length,4);
 // Existing game navigation, with an intentionally larger clearance radius.
 const starts=initialTankLayout({mode:'FLAG_HOLD',size:8}).seats;
 for(const start of starts)for(const [x,z] of flags){
  const route=planGroundRoute(start,{x,z},{width:WIDTH,depth:DEPTH,walkable:clear,step:2});
  assert.ok(route.length&&Math.hypot(route.at(-1).x-x,route.at(-1).z-z)<.01);
  let from=start;
  for(const p of route){assert.ok(walkableSegment(from.x,from.z,p.x,p.z,clear));from=p;}
 }
 const g=new Game({mapId:'railway',mode:'FLAG_HOLD',size:8});
 assert.equal(g.lineClear(25,121.875,275,121.875),false,'no direct spawn-to-spawn fire lane');
 assert.ok(g.lineClear(75,20,75,270),'wide longitudinal side lane');
});

test('33 railway armour solids render in four shared-material batches without geometry loss',()=>{
 const merged=createRailwayMazeVisual(obstacles),expected=new THREE.Box3(),mats=new Set();
 let vertices=0;
 for(const o of obstacles){
  const g=createClassicObstacle('railway',o);expected.union(new THREE.Box3().setFromObject(g));
  const m=g.children[0];vertices+=m.geometry.getAttribute('position').count;
  m.geometry.dispose();m.material.map.dispose();m.material.bumpMap.dispose();m.material.dispose();
 }
 try{
  assert.equal(merged.children.length,4);
  assert.equal(merged.children.reduce((n,m)=>n+m.geometry.getAttribute('position').count,0),vertices);
  const actual=new THREE.Box3().setFromObject(merged);
  assert.ok(actual.min.distanceTo(expected.min)<1e-4&&actual.max.distanceTo(expected.max)<1e-4);
  for(const m of merged.children){assert.equal(m.castShadow,true);assert.equal(m.receiveShadow,true);mats.add(m.material);}
  assert.equal(mats.size,1);
  assert.equal([...mats][0].vertexColors,true);
  const palette=new Set();
  for(const m of merged.children){
   const pos=m.geometry.getAttribute('position'),col=m.geometry.getAttribute('color');
   assert.equal(col.count,pos.count);
   for(let i=0;i<col.count;i++){
    const values=[col.getX(i),col.getY(i),col.getZ(i)];
    assert.ok(values.every(v=>Number.isFinite(v)&&v>=.7&&v<=1));
    palette.add(values.map(v=>v.toFixed(2)).join(','));
   }
  }
  assert.ok(palette.size>=4,'maze must retain distinguishable steel styles');
 }finally{
  for(const m of merged.children)m.geometry.dispose();
  for(const m of mats){m.map.dispose();m.bumpMap.dispose();m.dispose();}
 }
});
