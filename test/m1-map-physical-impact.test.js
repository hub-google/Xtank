import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,MAPS,WEAPONS,RADIUS} from '../src/simulation.js';
function arena(mapId){
 const g=new Game({mapId,mode:'TDM',size:2,selectedTank:'X',botKinds:['X']});
 g.humanIds=new Set(g.tanks.map(t=>t.id));return g;
}
function approach(g,o){
 const x=o.type==='box'?(o.x1+o.x2)/2:o.x,z=o.type==='box'?(o.z1+o.z2)/2:o.z;
 const rx=o.type==='box'?(o.x2-o.x1)/2:o.r,rz=o.type==='box'?(o.z2-o.z1)/2:o.r;
 for(const [dx,dz,extent] of [[1,0,rx],[-1,0,rx],[0,1,rz],[0,-1,rz]]){
  const edge={x:x+dx*extent,z:z+dz*extent};
  const start={x:edge.x+dx*5,z:edge.z+dz*5},end={x:x-dx*(extent+5),z:z-dz*(extent+5)};
  if(!g.isWalkable(start.x,start.z)||!g.isWalkable(end.x,end.z))continue;
  if(!g.lineClear(start.x,start.z,edge.x+dx*.6,edge.z+dz*.6))continue;
  return {start,end,edge,dx,dz,aimYaw:Math.atan2(dx,dz)};
 }
 throw Error('no legal opposing approach: '+o.name);
}
function place(g,o,weapon){
 const a=approach(g,o),[p,e]=g.tanks;
 Object.assign(p,{...a.start,aimYaw:a.aimYaw,weapon,cooldown:0});
 Object.assign(e,a.end);return {...a,p,e};
}
const direct=Object.keys(WEAPONS).filter(id=>!WEAPONS[id].mine&&!WEAPONS[id].arc);
for(const [mapId,map] of Object.entries(MAPS))for(const o of map.obstacles){
 test(mapId+'/'+o.name+' blocks physical tank movement',()=>{
  const g=arena(mapId),{p,edge,dx,dz}=place(g,o,'hurricane');
  for(let i=0;i<40;i++)g.update(.05,{},{[p.id]:{dx:-dx,dz:-dz}});
  assert.ok(g.isWalkable(p.x,p.z));const separation=(p.x-edge.x)*dx+(p.z-edge.z)*dz;
  assert.ok(separation>=RADIUS-.01&&separation<RADIUS+.8,'tank stops at solid face '+separation);
 });
 for(const weapon of direct)test(mapId+'/'+o.name+' blocks '+weapon,()=>{
  const g=arena(mapId),{p,e,edge,dx,dz}=place(g,o,weapon),hp=e.hp,shield=e.shield;
  assert.ok(g.fire(p));let impact;
  for(let i=0;i<60&&!impact;i++){
   const ev=g.update(.05);
   impact=ev.find(v=>v.weapon===weapon&&v.type===(WEAPONS[weapon].beam?'beam':'explosion'));
  }
  assert.ok(impact,'shot must terminate with an actual impact event');
  assert.equal(g.projectiles.length,0);assert.equal(e.hp,hp);assert.equal(e.shield,shield);
  const ix=WEAPONS[weapon].beam?impact.endX:impact.x,iz=WEAPONS[weapon].beam?impact.endZ:impact.z;
  const separation=(ix-edge.x)*dx+(iz-edge.z)*dz;
  assert.ok(Math.abs(separation)<1,'impact at solid face: '+separation);
  if(!WEAPONS[weapon].beam){assert.equal(impact.cause,'obstacle');assert.equal(impact.y,.84);}
 });
}
test('arcing projectile collides with a high wall at actual flight height, but clears a low obstacle',()=>{
 for(const height of [1,30]){
  const g=arena('desk'),[p,e]=g.tanks;
  g.obstacles=[{type:'box',x1:95,x2:105,z1:115,z2:120,height,name:'height-test'}];
  Object.assign(p,{x:100,z:150,weapon:'napalm',aimYaw:0});Object.assign(e,{x:100,z:90});
  assert.ok(g.fire(p));let impact;
  for(let i=0;i<60&&!impact;i++)impact=g.update(.05).find(v=>v.type==='explosion');
  assert.ok(impact);
  if(height===30){assert.equal(impact.cause,'obstacle');assert.ok(impact.z>=120&&impact.z<121);assert.ok(impact.y>10&&impact.y<30);assert.equal(e.hp,e.maxHp);}
  else{assert.ok(impact.z<100);assert.ok(e.hp<e.maxHp);}
 }
});
