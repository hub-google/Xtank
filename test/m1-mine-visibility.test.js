import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,projectileVisibleTo,combatSnapshotForViewer} from '../src/simulation.js';
function fixture(mode='TDM'){
 const g=new Game({mode,size:4,selectedTank:'X',botKinds:['X','X','X']});
 const p=g.tanks[0],ally=g.tanks[1],enemy=g.tanks[2];
 Object.assign(p,{x:100,z:100,weapon:'cloaking_mine'});Object.assign(ally,{x:102,z:104});Object.assign(enemy,{x:120,z:100});
 assert.ok(g.fire(p));const hidden=g.projectiles[0];p.cooldown=0;p.weapon='mine';assert.ok(g.fire(p));const visible=g.projectiles[1];
 return {g,p,ally,enemy,hidden,visible,snapshot:{mode,tanks:g.tanks,projectiles:g.projectiles,events:[...g.events,{type:'explosion',weapon:'cloaking_mine',x:100,z:100}]}};
}
test('hidden mine coordinates and placement events never enter ordinary enemy or spectator snapshots',()=>{
 const {p,ally,enemy,hidden,visible,snapshot}=fixture();
 for(const viewer of [enemy,null]){
  const filtered=combatSnapshotForViewer(snapshot,viewer);
  assert.deepEqual(filtered.projectiles.map(b=>b.id),[visible.id]);
  assert.equal(filtered.events.some(e=>e.type==='fire'&&e.weapon==='cloaking_mine'),false);
  assert.ok(filtered.events.some(e=>e.type==='explosion'&&e.weapon==='cloaking_mine'));
 }
 for(const viewer of [p,ally])assert.equal(combatSnapshotForViewer(snapshot,viewer).projectiles.length,2);
 assert.equal(snapshot.projectiles.length,2);
});
test('active radar reveals nearby hidden mine and expiry, death or distance conceals it',()=>{
 const {enemy,hidden,snapshot}=fixture();
 enemy.radarTime=5;assert.equal(projectileVisibleTo(hidden,enemy,'TDM'),true);
 assert.equal(combatSnapshotForViewer(snapshot,enemy).projectiles.length,2);
 enemy.x=161;assert.equal(projectileVisibleTo(hidden,enemy,'TDM'),false);
 enemy.x=120;enemy.radarTime=0;assert.equal(projectileVisibleTo(hidden,enemy,'TDM'),false);
 enemy.kind='A';enemy.abilityTime=1;assert.equal(projectileVisibleTo(hidden,enemy,'TDM'),true);
 enemy.alive=false;assert.equal(projectileVisibleTo(hidden,enemy,'TDM'),false);
});
test('FFA has no friendly mine privilege even if team metadata matches',()=>{
 const {p,enemy,hidden}=fixture('FFA');enemy.team=p.team;
 assert.equal(projectileVisibleTo(hidden,enemy,'FFA'),false);
 assert.equal(projectileVisibleTo(hidden,p,'FFA'),true);
});
