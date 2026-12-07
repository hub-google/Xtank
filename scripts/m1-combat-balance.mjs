// M1 baseline: deterministic actual Game.update, not a browser acceptance or balance verdict.
import {Game,WEAPONS,ITEMS} from '../src/simulation.js';
const round=x=>Math.round(x*100)/100;
function arena(size=2){
 const g=new Game({mode:'TDM',size,selectedTank:'X',botKinds:Array(size-1).fill('X'),killTarget:30});
 g.obstacles=[];g.humanIds=new Set(g.tanks.map(t=>t.id));return g;
}
function trial(weapon,distance,moving,lead=false){
 const g=arena(),[p,e]=g.tanks;Object.assign(p,{x:150,z:260,weapon,aimYaw:0});Object.assign(e,{x:150,z:260-distance});
 let shots=0,hits=0,damage=0,hpDamage=0,shieldDamage=0,ttk=null;
 for(let n=0;n<400;n++){
  const flight=WEAPONS[weapon].beam?0:Math.hypot(e.x-p.x,e.z-p.z)/WEAPONS[weapon].speed;
  const aimYaw=Math.atan2(-(e.x+(lead?e.vx*flight:0)-p.x),-(e.z+(lead?e.vz*flight:0)-p.z));
  const ev=g.update(.05,{},{[p.id]:{fire:true,aimYaw},[e.id]:{dx:moving?(Math.floor(n/50)%2?-1:1):0}});
  for(const event of ev){
   if(event.type==='fire'&&event.owner===p.id&&event.weapon===weapon)shots++;
   if(event.type==='hit'&&event.owner===p.id&&event.id===e.id&&event.weapon===weapon){hits++;damage+=event.damage;hpDamage+=event.hpDamage;shieldDamage+=event.shieldDamage;}
  }
  if(!e.alive){ttk=round(g.tick);break;}
 }
 return {distance,moving,lead,shots,hits,hitEventsPerShot:shots?round(hits/shots):null,damage:round(damage),hpDamage:round(hpDamage),shieldDamage:round(shieldDamage),ttk};
}
function mineTrial(weapon){
 const g=arena(),[p,e]=g.tanks;Object.assign(p,{x:100,z:100,weapon});Object.assign(e,{x:100,z:95});
 let hit=null,blast=null,shots=0;
 for(let n=0;n<80;n++){
  const ev=g.update(.05,{},{[p.id]:{fire:n===0,dx:n<20?1:0},[e.id]:{dz:n<9?1:0}});
  for(const event of ev){
   if(event.type==='fire'&&event.owner===p.id)shots++;
   if(event.type==='explosion'&&event.weapon===weapon)blast={time:round(g.tick),x:event.x,z:event.z};
   if(event.type==='hit'&&event.owner===p.id&&event.id===e.id&&event.weapon===weapon)hit={damage:round(event.damage),hpDamage:round(event.hpDamage),shieldDamage:round(event.shieldDamage)};
  }
 }
 return {shots,blast,hit,hidden:!!WEAPONS[weapon].hidden};
}
function itemTrial(item){
 const g=arena(4),p=g.tanks[0],ally=g.tanks.find(t=>t.id!==p.id&&t.team===p.team),enemies=g.tanks.filter(t=>t.team!==p.team),e=enemies[0];
 Object.assign(p,{x:100,z:100,hp:50,shield:20,itemSlots:[item],itemsRemaining:{[item]:2},itemsUsed:{},equippedWeapons:['flak']});
 Object.assign(ally,{x:100,z:104,hp:50});
 Object.assign(e,{x:100,z:110});Object.assign(enemies[1],{x:100,z:130});
 p.ammo.flak=4;
 const before={hp:p.hp,shield:p.shield,ally:ally.hp,enemyHp:e.hp,enemyShield:e.shield,ammo:p.ammo.flak};
 const ev=g.update(.05,{},{[p.id]:{item:1}});
 const state={hp:p.hp,shield:p.shield,ally:ally.hp,enemyHp:e.hp,enemyShield:e.shield,ammo:p.ammo.flak,boost:p.boostTime,radar:p.radarTime,smokes:g.smokes.length,fields:g.repairFields.length,vampire:p.vampireTime,stun:e.stunTime,slow:e.slowTime,enemyAlive:enemies.filter(t=>t.alive).length};
 const px=p.x,ex=e.x;
 for(let n=0;n<20;n++)g.update(.05,{},{[p.id]:{dx:item==='speed_boost'?1:0},[e.id]:{dx:['stun','slow'].includes(item)?1:0}});
 const after={hp:round(p.hp),shield:round(p.shield),ally:round(ally.hp),enemyHp:round(e.hp),enemyShield:round(e.shield),playerMove:round(p.x-px),enemyMove:round(e.x-ex)};
 const checks={
  repair:state.hp-before.hp===30,shield_cell:state.shield-before.shield===35,
  speed_boost:state.boost===5&&Math.abs(after.playerMove-12.5)<.01,
  radar_ping:state.radar===5,smoke:state.smokes===1,team_repair:state.fields===1&&after.ally>before.ally,
  battlefield:state.enemyAlive===0&&ally.alive,vampire:after.enemyHp<before.enemyHp&&after.hp>before.hp&&after.enemyShield===before.enemyShield,
  ammo_double:state.ammo===8,stun:state.stun>=4.949&&state.stun<=5&&after.enemyMove===0,slow:state.slow>=9.949&&state.slow<=10&&Math.abs(after.enemyMove-5)<.01
 };
 const stock=p.itemsRemaining[item],used=p.itemsUsed[item],cooldown=round(p.itemCooldowns[item]);
 g.update(.05,{},{[p.id]:{item:1}});
 return {item,effect:!!checks[item],stock,used,cooldown,repeatBlocked:p.itemsRemaining[item]===stock,before,state,after,events:ev.map(x=>x.type)};
}
const weapons=Object.entries(WEAPONS).map(([id,w])=>({id,damage:w.damage,cooldown:w.cooldown,range:w.range,ammo:w.ammo,splash:w.splash,nominalDps:round(w.damage/w.cooldown),trials:w.mine?[mineTrial(id)]:[...([15,60,110,220].map(d=>trial(id,d,false))),trial(id,60,true),trial(id,60,true,true)]}));
const items=Object.keys(ITEMS).map(itemTrial);
const report={method:'Open field, two identical X tanks, zero upgrades, 20 s maximum, moving target zigzags; both current-position aim and a simple velocity-lead aim at 60 units. Mines tested by actual movement. Items use normal input; 1 s follow-up; not full browser or balance acceptance.',weapons,items};
console.log(JSON.stringify(report,null,2));
