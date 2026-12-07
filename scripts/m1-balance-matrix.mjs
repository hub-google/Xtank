// Deterministic, reproducible headless balance experiment; not human skill or browser QA.
import {Game,WEAPONS,MAPS} from '../src/simulation.js';
const round=x=>Math.round(x*100)/100;
const original={laser:1.15,skull_thunder:1.5,flak:1.35,flak_2:1.9,flak_3:2.5};
const candidate={laser:1.55,skull_thunder:2.1,flak:1.2,flak_2:1.9,flak_3:2.1};
const selected=['laser','skull_thunder','flak','flak_2','flak_3','tomahawk','harpoon_missile','plasma','death_knight'];
function locate(g,distance,moving){
 for(const x of [40,45,150,255,260,110,190,120,180])for(const z of [270,260,230,210,180,145,100]){
  const eZ=z-distance;if(eZ<3||!g.isWalkable(x,z)||!g.isWalkable(x,eZ)||!g.lineClear(x,z,x,eZ))continue;
  if(moving&&!Array.from({length:11},(_,i)=>g.isWalkable(x+i*2.5,eZ)).every(Boolean))continue;
  return {x,z,eZ};
 }return null;
}
function duel(id,map,defender,dist,moving,lead){
 const g=new Game({mapId:map,mode:'TDM',size:2,selectedTank:'X',botKinds:[defender]});
 g.humanIds=new Set(g.tanks.map(t=>t.id));const [p,e]=g.tanks,loc=locate(g,dist,moving);
 if(!loc)return {id,map,defender,dist,moving,lead,skipped:true};
 Object.assign(p,{x:loc.x,z:loc.z,weapon:id});Object.assign(e,{x:loc.x,z:loc.eZ});
 let shots=0,hits=0,damage=0,ttk=null;
 for(let n=0;n<400;n++){
  const flight=WEAPONS[id].beam?0:Math.hypot(e.x-p.x,e.z-p.z)/WEAPONS[id].speed;
  const yaw=Math.atan2(-(e.x+(lead?e.vx*flight:0)-p.x),-(e.z+(lead?e.vz*flight:0)-p.z));
  for(const event of g.update(.05,{},{[p.id]:{fire:true,aimYaw:yaw},[e.id]:{dx:moving?(Math.floor(n/35)%2?-1:1):0}})){
   if(event.type==='fire'&&event.owner===p.id)shots++;
   if(event.type==='hit'&&event.owner===p.id&&event.id===e.id){hits++;damage+=event.damage;}
  }
  if(!e.alive){ttk=round(g.tick);break;}
 }
 return {id,map,defender,dist,moving,lead,shots,hits,damage:round(damage),ttk};
}
function run(values,ids=selected){
 const previous={};try{
  for(const [id,v] of Object.entries(values)){previous[id]=WEAPONS[id].cooldown;WEAPONS[id].cooldown=v;}
  const rows=[];for(const id of ids)for(const map of Object.keys(MAPS))for(const defender of ['X','H','D'])for(const [dist,moving,lead] of [[60,false,false],[60,true,true],[110,true,true],[220,false,false]])rows.push(duel(id,map,defender,dist,moving,lead));
  return rows;
 }finally{for(const [id,v] of Object.entries(previous))WEAPONS[id].cooldown=v;}
}
const before=run(original),after=run(candidate),rejected=run({...candidate,flak_2:1.65},['flak_2']);
const summary=(rows,id,dist,moving)=>{
 const matched=rows.filter(x=>x.id===id&&x.dist===dist&&x.moving===moving&&!x.skipped),kills=matched.filter(x=>x.ttk!==null);
 return {n:matched.length,kills:kills.length,meanTtkOnKills:kills.length?round(kills.reduce((a,b)=>a+b.ttk,0)/kills.length):null,meanDamage:round(matched.reduce((a,b)=>a+b.damage,0)/Math.max(1,matched.length))};
};
const comparison=selected.map(id=>({id,static60:[summary(before,id,60,false),summary(after,id,60,false)],moving60:[summary(before,id,60,true),summary(after,id,60,true)],moving110:[summary(before,id,110,true),summary(after,id,110,true)],long:[summary(before,id,220,false),summary(after,id,220,false)]}));
console.log(JSON.stringify({method:'Five maps, X attacker vs X/H/D, legal open lanes, scripted stationary or alternating lateral motion, 20s cap, advance aim, no upgrades. Only compare selected cooldowns; no claim of completed competitive balance.',original,candidate,rejectedFlak2:{cooldown:1.65,rows:rejected,moving60:summary(rejected,'flak_2',60,true)},comparison,before,after},null,2));
