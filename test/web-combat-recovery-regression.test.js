import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';
import {parseRecoveryCallback,validateRecoveryPasswords} from '../src/auth-recovery.js';
test('blast damage does not pass through a solid obstacle',()=>{
 const g=new Game({mode:'FFA'}),[p,behind,exposed]=g.tanks;
 g.obstacles=[{type:'box',x1:10,z1:9,x2:11,z2:12,height:3}];
 p.x=4;p.z=4;behind.x=12;behind.z=10;exposed.x=8;exposed.z=11;
 const shield=behind.shield,open=exposed.shield;
 g.detonate({kind:'chemical',x:9,z:10,owner:p.id});
 assert.equal(behind.shield,shield);assert.ok(exposed.shield<open);
});
test('authoritative damage excludes overkill and credits helpers once per life',()=>{
 const g=new Game({mode:'TDM'}),[p,helper,,,enemy]=g.tanks;
 g.hit(enemy,10,helper.id,'hurricane');
 const remaining=enemy.hp+enemy.shield;
 g.hit(enemy,999,p.id,'hurricane');g.hit(enemy,999,p.id,'hurricane');
 assert.equal(helper.assists,1);assert.equal(p.kills,1);assert.equal(p.damage,remaining);
 g.respawnTank(enemy);g.hit(enemy,999,p.id,'hurricane');assert.equal(helper.assists,1);
});
test('team repair fields cannot stack for one team',()=>{
 const g=new Game({mode:'TDM'}),[p,a]=g.tanks;
 assert.equal(g.useItem(p,6),true);assert.equal(g.useItem(a,6),false);assert.equal(a.teamRepairCooldown,0);
});
test('a mine expires five seconds after owner death',()=>{
 const g=new Game(),[p,e]=g.tanks;p.weapon='mine';g.fire(p);
 const b=g.projectiles[0];g.hit(p,999,e.id,'hurricane');
 assert.equal(b.expireAt,5);g.humanIds=new Set(g.tanks.map(t=>t.id));
 for(let i=0;i<102;i++)g.update(.05);
 assert.ok(!g.projectiles.some(x=>x.id===b.id));
});
test('recovery callback and matching password validation',()=>{
 assert.equal(parseRecoveryCallback('#type=signup&access_token=a.b.c'),null);
 assert.equal(parseRecoveryCallback('#type=recovery&access_token=a.b.c').token,'a.b.c');
 assert.ok(parseRecoveryCallback('#type=recovery&error_code=otp_expired').error);
 assert.ok(parseRecoveryCallback('#type=recovery&access_token=bad').error);
 assert.throws(()=>validateRecoveryPasswords('short','short'));
 assert.throws(()=>validateRecoveryPasswords('longpass','different'));
 assert.equal(validateRecoveryPasswords('longpass','longpass'),'longpass');
});
