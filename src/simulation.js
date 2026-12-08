import {killXp,FLAG_XP,effectiveUpgrade} from './progression.js';
export {effectiveUpgrade} from './progression.js';
// Headless, deterministic rules core. All numbers are prototype proposals, not original game data.
import {planGroundRoute,walkableSegment} from './navigation.js';
import {itemAvailability} from './item-availability.js';
import {CLASSIC_MAPS} from './classic-maps.js';
import {nearbyObstacles} from './obstacle-spatial-index.js';
import {hasSteppedRoof,intersectsClassicRoof} from './classic-map-volumes.js';
import {legacyShape,intersectsLegacySolid} from './legacy-map-volumes.js';
export const WIDTH=300, DEPTH=300, TANK_SIZE=1.5, RADIUS=TANK_SIZE/2;
export const MAP_SCALE=WIDTH/48, MAP_SCALE_Z=DEPTH/32;
const enlarge=o=>o.type==='box'?{...o,x1:o.x1*MAP_SCALE,x2:o.x2*MAP_SCALE,z1:o.z1*MAP_SCALE_Z,z2:o.z2*MAP_SCALE_Z,height:o.height*1.75}:{...o,x:o.x*MAP_SCALE,z:o.z*MAP_SCALE_Z,r:o.r*MAP_SCALE,height:o.height*1.75};
const scaleSpawns=points=>points.map(([x,z])=>[x*MAP_SCALE,z*MAP_SCALE_Z]);
export const TANKS = Object.freeze({
  X: {hp:100, shield:65, speed:10, power:1, collision:1.10, color:0xf6cc50, ability:'nitro'},
  D: {hp:140, shield:85, speed:7.5, power:1.12, collision:1.3, color:0x8a8fc4, ability:'nitro'},
  M: {hp:130, shield:75, speed:8.5, power:1.16, collision:1.6, color:0xe58057, ability:'accel'},
  R: {hp:95, shield:40, speed:13, power:.82, collision:.85, color:0x74df93, ability:'defense'},
  H: {hp:95, shield:45, speed:12, power:.88, collision:.90, color:0xf39a6c, ability:'defense'},
  A: {hp:110, shield:60, speed:11, power:1.03, collision:1.05, color:0x86c3f3, ability:'radar'},
  O: {hp:85, shield:95, speed:9.5, power:.92, collision:1.0, color:0xb3a2f2, ability:'defense'},
  S: {hp:90, shield:52, speed:9, power:1.2, collision:.8, color:0xf27daf, ability:'invisible'},
});
export const OBSTACLES = [
  {type:'box', x1:21,z1:22,x2:27,z2:29,height:2.2,name:'north-notebook'},
  {type:'box', x1:21,z1:3,x2:27,z2:10,height:2.2,name:'south-notebook'},
  {type:'box', x1:13,z1:20,x2:18,z2:21.5,height:1,name:'nw-pencil'},
  {type:'box', x1:13,z1:10.5,x2:18,z2:12,height:1,name:'sw-pencil'},
  {type:'box', x1:30,z1:20,x2:35,z2:21.5,height:1,name:'ne-pencil'},
  {type:'box', x1:30,z1:10.5,x2:35,z2:12,height:1,name:'se-pencil'},
  {type:'circle',x:24,z:16,r:2.5,height:3.2,name:'lamp'},
  {type:'circle',x:9,z:16,r:2.3,height:20,name:'left-cup'},
  {type:'circle',x:39,z:16,r:2.3,height:24,name:'right-cup'},
].map(enlarge);

export const MAPS=Object.freeze({
 desk:{name:'巨型書桌',obstacles:OBSTACLES},
 chess:{name:'棋盤戰場',obstacles:[
  {type:'circle',x:24,z:16,r:2.1,height:36,name:'black-king'},
  {type:'box',x1:22,z1:23,x2:26,z2:26,height:21,name:'north-rook'},
  {type:'box',x1:22,z1:6,x2:26,z2:9,height:21,name:'south-rook'},
  {type:'circle',x:14,z:11,r:1.8,height:26,name:'white-bishop-west'},
  {type:'circle',x:34,z:21,r:1.8,height:26,name:'black-bishop-east'},
  {type:'circle',x:14,z:21,r:1.5,height:15,name:'pawn-west'},
  {type:'circle',x:34,z:11,r:1.5,height:15,name:'pawn-east'},
 ].map(enlarge)},
 circuit:{name:'電路板戰場',obstacles:[
  {type:'box',x1:21,z1:12,x2:27,z2:20,height:3.2,name:'main-chip'},
  {type:'box',x1:11,z1:8,x2:17,z2:13,height:2.6,name:'chip-sw'},
  {type:'box',x1:31,z1:19,x2:37,z2:24,height:2.6,name:'chip-ne'},
  {type:'box',x1:14,z1:19,x2:18,z2:22,height:1.5,name:'resistor-nw'},
  {type:'box',x1:30,z1:10,x2:34,z2:13,height:1.5,name:'resistor-se'},
  {type:'circle',x:10,z:23,r:1.7,height:2.1,name:'capacitor-nw'},
  {type:'circle',x:38,z:9,r:1.7,height:2.1,name:'capacitor-se'},
 ].map(enlarge)},
 ...CLASSIC_MAPS
});

export const WEAPONS = Object.freeze({
  hurricane: {name:'颶風飛彈',cooldown:.68,speed:110,damage:23,radius:.19,range:120,splash:0,ammo:-1},
  vulcan: {name:'火神機炮',cooldown:.13,speed:150,damage:7,radius:.11,range:90,splash:0,ammo:-1},
  chemical: {name:'化學爆破彈',cooldown:1.55,speed:80,damage:37,radius:.30,range:105,splash:3.5,ammo:18,arc:12,shieldShare:.45},
  death_knight: {name:'死亡騎士',cooldown:.85,speed:125,damage:30,radius:.18,range:140,splash:0,ammo:-1},
  plasma: {name:'電漿炮',cooldown:.19,speed:140,damage:10,radius:.14,range:100,splash:0,ammo:-1},
  ion_missile: {name:'離子導彈',cooldown:2.5,speed:75,damage:42,radius:.25,range:115,splash:2.1,ammo:8,homing:true},
  flak: {name:'高射炮',cooldown:1.2,speed:90,damage:36,radius:.28,range:100,splash:5.5,ammo:16,proximity:2.8},
  flak_2: {name:'高射炮 II',cooldown:1.9,speed:80,damage:46,radius:.30,range:125,splash:7,ammo:12,proximity:3.5,color:0x57bfff,shieldShare:.85},
  flak_3: {name:'高射炮 III',cooldown:2.1,speed:70,damage:60,radius:.34,range:145,splash:9,ammo:8,proximity:4.5,color:0xff6540,shieldShare:.45},
  tomahawk: {name:'戰斧飛彈',cooldown:3.2,speed:65,damage:55,radius:.28,range:170,splash:3,ammo:6,homing:true,lockRange:125,turnRate:3.2},
  emp: {"name":"EMP 電磁炮","cooldown":0.22,"speed":145,"damage":11,"radius":0.12,"range":115,"splash":0,"ammo":-1,"shieldShare":0.8,"color":8642298},
  fireball: {"name":"火球飛彈","cooldown":0.82,"speed":105,"damage":27,"radius":0.2,"range":110,"splash":0,"ammo":40,"color":16742195},
  assassin: {"name":"刺客飛彈","cooldown":1.05,"speed":135,"damage":39,"radius":0.17,"range":155,"splash":0,"ammo":24,"color":14342399},
  ion_cannon: {"name":"離子炮","cooldown":0.32,"speed":130,"damage":17,"radius":0.14,"range":105,"splash":0,"ammo":60,"shieldShare":0.95,"color":5888255},
  blade: {"name":"刀鋒機炮","cooldown":0.085,"speed":160,"damage":5,"radius":0.1,"range":75,"splash":0,"ammo":180,"color":16777215},
  laser: {"name":"雷射炮","cooldown":1.55,"speed":450,"damage":44,"radius":0.12,"range":425,"splash":0,"ammo":24,"beam":true,"shieldShare":0.35,"color":16727374},
  skull_thunder: {"name":"骷髏雷射","cooldown":2.1,"speed":450,"damage":55,"radius":0.14,"range":425,"splash":0,"ammo":18,"beam":true,"shieldShare":0.95,"color":11826431},
  roller: {"name":"滾輪炮","cooldown":1.7,"speed":65,"damage":43,"radius":0.3,"range":95,"splash":5,"ammo":16,"arc":12,"shieldShare":0.95,"color":7385087},
  napalm: {"name":"凝固汽油彈","cooldown":2.4,"speed":55,"damage":48,"radius":0.3,"range":110,"splash":9,"ammo":10,"arc":16,"color":16747314},
  humming_missile: {"name":"蜂鳴飛彈","cooldown":1.6,"speed":80,"damage":29,"radius":0.2,"range":105,"splash":1.5,"ammo":14,"homing":true,"lockRange":65,"turnRate":2,"color":8450751},
  harpoon_missile: {"name":"魚叉飛彈","cooldown":2.9,"speed":70,"damage":48,"radius":0.25,"range":155,"splash":2.5,"ammo":8,"homing":true,"lockRange":105,"turnRate":2.8,"color":6793215},
  nuke: {"name":"核彈高射炮","cooldown":5,"speed":45,"damage":85,"radius":0.45,"range":130,"splash":13,"ammo":3,"arc":22,"proximity":4.5,"color":15131723},
  cloaking_mine: {"name":"隱形地雷","cooldown":1.8,"speed":0,"damage":50,"radius":0.25,"range":0,"splash":3,"ammo":4,"mine":true,"hidden":true,"color":8031379},
  nitromethane: {"name":"硝基甲烷彈","cooldown":1.45,"speed":85,"damage":38,"radius":0.28,"range":105,"splash":4.5,"ammo":18,"arc":10,"shieldShare":0.45,"color":16766556},
  mine: {name:'接觸地雷',cooldown:1.3,speed:0,damage:45,radius:.25,range:0,splash:2.6,ammo:5,mine:true},
});
// Hidden-mine visibility is a shared authority/UI rule. Radar can detect
// hostile hidden mines within its ordinary 60-unit local detection radius.
// Spectators have no private owner/team/radar privileges.
export function projectileVisibleTo(projectile,viewer,mode){
 if(!WEAPONS[projectile.kind]?.hidden)return true;
 if(!viewer)return false;
 if(projectile.owner===viewer.id||(mode!=='FFA'&&projectile.team===viewer.team))return true;
 return viewer.alive&&(viewer.radarTime>0||(viewer.kind==='A'&&viewer.abilityTime>0))
   &&Math.hypot(projectile.x-viewer.x,projectile.z-viewer.z)<=60;
}
export function combatSnapshotForViewer(snapshot,viewer){
 const ownerOf=id=>snapshot.tanks.find(t=>t.id===id);
 return {...snapshot,
  projectiles:snapshot.projectiles.filter(p=>projectileVisibleTo(p,viewer,snapshot.mode)),
  // A hostile placement event is itself a position leak. Keep explosions
  // public after detonation, but do not broadcast the placement to enemies.
  events:(snapshot.events||[]).filter(e=>e.type!=='fire'||!WEAPONS[e.weapon]?.hidden||
   projectileVisibleTo({kind:e.weapon,owner:e.owner,team:ownerOf(e.owner)?.team,x:e.x,z:e.z},viewer,snapshot.mode))
 };
}
export const ITEMS=Object.freeze({
 repair:{name:'自己回血',cooldown:25},speed_boost:{name:'加速',cooldown:30},
 shield_cell:{name:'護盾',cooldown:25},radar_ping:{name:'雷達',cooldown:35},
 smoke:{name:'煙霧',cooldown:35},team_repair:{name:'團隊回血',cooldown:60},
 battlefield:{name:'大戰場',cooldown:90},vampire:{name:'吸血鬼',cooldown:45},
 ammo_double:{name:'彈藥翻倍',cooldown:25},stun:{name:'定身',cooldown:30},
 slow:{name:'減速',cooldown:25}
});
export const DEFAULT_ITEM_SLOTS=Object.freeze(['repair','speed_boost','shield_cell','radar_ping','smoke','team_repair','battlefield']);
export const initialAmmo=()=>Object.fromEntries(Object.entries(WEAPONS).filter(([,w])=>w.ammo>=0).map(([id,w])=>[id,w.ammo]));
export const BASIC_WEAPON={X:'hurricane',D:'death_knight',M:'hurricane',R:'vulcan',H:'emp',A:'hurricane',O:'hurricane',S:'plasma'};
const RED = 0, BLUE = 1;
const SPAWN_RED=scaleSpawns([[4,6],[4,13],[4,19],[4,26]]);
const SPAWN_BLUE=scaleSpawns([[44,6],[44,13],[44,19],[44,26]]);
// Extra safe lateral slots for local rooms with manually unbalanced teams.
const TEAM_SPAWNS=[
 [...SPAWN_RED,...scaleSpawns([[5,3],[5,10],[5,22],[5,29]])],
 [...SPAWN_BLUE,...scaleSpawns([[43,3],[43,10],[43,22],[43,29]])]
];
// More legal, spaced respawn candidates than the maximum eight vehicles;
// players should not become stuck dead because six spawn markers are occupied.
const FFA_SPAWNS=scaleSpawns([[4,5],[44,5],[4,27],[44,27],[12,4],[36,28],[12,28],[36,4],[24,1.6],[24,30.4],[6,16],[42,16]]);
const FLAG_SPAWNS=scaleSpawns([[24,12.8],[24,19.2],[19,16],[29,16]]);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const len=(x,z)=>Math.hypot(x,z)||1;
const norm=(x,z)=>{const d=len(x,z);return [x/d,z/d]};
function blocked(x,z,r=RADIUS,obstacles=OBSTACLES){
  if(x<r+.8||z<r+.8||x>WIDTH-r-.8||z>DEPTH-r-.8)return true;
  for(const o of nearbyObstacles(obstacles,x,z,r+.06)){
    if(o.type==='box'){const a=clamp(x,o.x1,o.x2),b=clamp(z,o.z1,o.z2);if((x-a)**2+(z-b)**2<(r+.06)**2)return true;}
    else if(Math.hypot(x-o.x,z-o.z)<r+o.r+.06)return true;
  }
  return false;
}
export function isWalkable(x,z,r=RADIUS,obstacles=OBSTACLES){return !blocked(x,z,r,obstacles);}
export function flagSpawnCandidates(obstacles=OBSTACLES){
  return FLAG_SPAWNS.filter(([x,z])=>isWalkable(x,z,.8,obstacles)).map(([x,z])=>[x,z]);
}
export function tankHit(x,z,t,r=0){const dx=x-t.x,dz=z-t.z,c=Math.cos(t.yaw||0),s=Math.sin(t.yaw||0);return Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-RADIUS),Math.max(0,Math.abs(s*dx+c*dz)-RADIUS))<=r;}
// Vertical distance to the same 1.5-unit hull envelope used for direct impacts.
function blastDistance(b,t){return Math.hypot(t.x-b.x,t.z-b.z,Math.max(0,(b.y??.84)-1.5));}
function seeded(seed){let a=seed>>>0;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};}
function tank(id,kind,team,x,z){
  const cfg=TANKS[kind];
  return {id,kind,team,x,z,yaw:0,aimYaw:0,hp:cfg.hp,shield:cfg.shield,maxHp:cfg.hp,maxShield:cfg.shield,
    level:1,totalXp:0,earnedXp:0,alive:true,respawn:0,kills:0,deaths:0,assists:0,score:0,damage:0,cooldown:0,weapon:BASIC_WEAPON[kind],
    ammo:initialAmmo(),itemSlots:[...DEFAULT_ITEM_SLOTS],itemCooldowns:{},vampireTime:0,stunTime:0,slowTime:0, repair:2,repairCooldown:0,boostCooldown:0,boostTime:0,shieldCells:2,shieldCooldown:0,radarCooldown:0,radarTime:0,smokeCooldown:0,teamRepairCooldown:0,abilityCooldown:0,abilityTime:0,abilityDrain:0,
    lastDamage:0,aiDir:0,aiThink:0,aiStrafe:1,vx:0,vz:0};
}
// Deterministic initial seat geometry, not tank selection or respawn.
export function initialTankLayout({mode='FFA',size,teamCount=2,teamAssignments=null}={}){
  const maximumTeams=Number.isInteger(size)?Math.max(2,Math.min(8,size)):8;
  const teams=mode==='TDM'?Math.max(2,Math.min(maximumTeams,Number.isInteger(teamCount)?teamCount:2)):2;
  const usesFfaPool=mode==='FFA'||(mode==='TDM'&&teams>2);
  let seats=[{id:'player',botIndex:null,team:RED,x:4*MAP_SCALE,z:13*MAP_SCALE_Z}];
  const add=([x,z],team)=>{
    const botIndex=seats.length-1;
    seats.push({id:'bot'+botIndex,botIndex,team,x,z});
  };
  if(usesFfaPool){
    const count=Math.max(2,Math.min(8,Number.isInteger(size)?size:4));
    FFA_SPAWNS.slice(1,count).forEach((point,i)=>add(point,mode==='FFA'?i+1:(i+1)%teams));
  }else{
    for(const point of SPAWN_RED)if(point[0]!==4*MAP_SCALE||point[1]!==13*MAP_SCALE_Z)add(point,RED);
    for(const point of SPAWN_BLUE)add(point,BLUE);
    if(Number.isInteger(size)){
      const count=Math.max(2,Math.min(8,size));
      seats=[...seats.filter(t=>t.team===RED).slice(0,Math.ceil(count/2)),...seats.filter(t=>t.team===BLUE).slice(0,Math.floor(count/2))];
    }
  }
  let customTeams=null;
  if(teamAssignments!==null&&teamAssignments!==undefined){
    if(mode==='FFA'||!Array.isArray(teamAssignments)||teamAssignments.length!==seats.length||
      teamAssignments.some(team=>!Number.isInteger(team)||team<0||team>=teams)||
      new Set(teamAssignments).size!==teams)throw Error('INVALID_TEAM_ASSIGNMENTS');
    customTeams=[...teamAssignments];
    const used=new Array(teams).fill(0);
    seats.forEach((seat,i)=>{
      const team=teamAssignments[i];seat.team=team;
      if(teams===2){
        const point=TEAM_SPAWNS[team][used[team]++];
        if(!point)throw Error('TEAM_SPAWN_EXHAUSTED');
        [seat.x,seat.z]=point;
      }
    });
  }
  return {teamCount:teams,usesFfaPool,customTeams,seats};
}
export class Game {
  constructor({mode='FFA',selectedTank='X',seed=42,size,mapId='desk',minutes=10,flagTarget=5,killTarget=30,teamCount=2,teamAssignments=null,botKinds=null}={}){
    if(!['FFA','TDM','FLAG_HOLD'].includes(mode))throw Error('invalid mode');
    if(!TANKS[selectedTank])throw Error('invalid tank');
    if(!MAPS[mapId])throw Error('invalid map');
    this.mapId=mapId;this.obstacles=MAPS[mapId].obstacles;
    // Objective spawns must not shift merely because an AI fires or draws a
    // random tactical decision. Keep a separate deterministic flag sequence.
    this.mode=mode;this.rng=seeded(seed);this.flagRng=seeded((seed^0x6fa04d31)>>>0);this.time=mode==='FLAG_HOLD'?null:Math.max(1,Math.min(60,Number.isInteger(minutes)?minutes:10))*60;this.tick=0;this.ended=false;
    const plan=initialTankLayout({mode,size,teamCount,teamAssignments});
    this.teamCount=plan.teamCount;this.events=[];this.projectiles=[];this.smokes=[];this.repairFields=[];this.scores=Array(this.teamCount).fill(0);this.humanIds=null;this.collisionTimes=new Map();this.damageContributors=new Map();this.nextBullet=0;this.updateStep=0;this.deferVictory=false;this.target=mode==='FFA'?null:mode==='TDM'?Math.max(1,Math.min(200,Number.isInteger(killTarget)?killTarget:30)):Math.max(1,Math.min(20,Number.isInteger(flagTarget)?flagTarget:5));
    const kinds=['X','D','M','R','H','A','O','S'];
    const available=kinds.filter(k=>k!==selectedTank);
    if(!plan.usesFfaPool){
      // Keep the original seeded allocation and RNG sequence across sides.
      for(let n=available.length-1;n>0;n--){
        const j=Math.floor(this.rng()*(n+1));
        [available[n],available[j]]=[available[j],available[n]];
      }
    }
    this.tanks=plan.seats.map(({id,botIndex,team,x,z})=>tank(id,botIndex===null?selectedTank:
      plan.usesFfaPool?kinds[(botIndex+1)%8]:available[botIndex],team,x,z));
    this.customTeams=plan.customTeams;
    // Explicit practice-room choices must create full, correctly statted
    // AI tanks, not cosmetic labels or only a changed model kind.
    if(botKinds!==null&&botKinds!==undefined){
      if(!Array.isArray(botKinds)||botKinds.length!==this.tanks.length-1||botKinds.some(kind=>!Object.hasOwn(TANKS,kind)))
        throw Error('INVALID_BOT_KINDS');
      for(let i=1;i<this.tanks.length;i++){
        const old=this.tanks[i];
        this.tanks[i]=tank(old.id,botKinds[i-1],old.team,old.x,old.z);
      }
    }
    this.flag={x:24*MAP_SCALE,z:4*MAP_SCALE_Z,holder:null,holdTime:0,respawn:0,spawnIndex:0};
    this.spawnFlag();
  }
  blocked(x,z,r=RADIUS){return blocked(x,z,r,this.obstacles);}
  isWalkable(x,z,r=RADIUS){return isWalkable(x,z,r,this.obstacles);}
  // Keep blast and guidance occlusion consistent with the collision geometry.
  lineClear(x1,z1,x2,z2,{allowImpactOrigin=false}={}){
    const distance=Math.hypot(x2-x1,z2-z1),steps=Math.max(1,Math.ceil(distance/.12));
    let exited=!allowImpactOrigin||!this.blocked(x1,z1,.02);
    for(let i=1;i<=steps;i++){
      const t=i/steps,obstructed=this.blocked(x1+(x2-x1)*t,z1+(z2-z1)*t,.02);
      if(obstructed){if(exited||t*distance>.32)return false;}
      else exited=true;
    }
    return exited;
  }
  spawnFlag(){
    const valid=flagSpawnCandidates(this.obstacles);
    if(!valid.length)throw Error('flag map has no valid spawn');
    this.flag.spawnIndex=Math.floor(this.flagRng()*valid.length);
    [this.flag.x,this.flag.z]=valid[this.flag.spawnIndex];
    this.flag.holder=null;this.flag.holdTime=0;this.flag.respawn=0;
  }
  move(t,ax,az,dt){
    if(!t.alive)return;
    let [vx,vz]=norm(ax,az);
    if(Math.abs(ax)+Math.abs(az)<.001){vx=0;vz=0;}
    // Progression bonuses are server-provided, never accepted in client INPUT packets.
    let speed=TANKS[t.kind].speed*(1+.015*(effectiveUpgrade(t.upgrades?.speed||0)))*(t.boostTime>0?1.25:1)*(t.slowTime>0?.5:1);
    if(t.abilityTime>0&&TANKS[t.kind].ability==='accel')speed*=1.3;
    // The flag speed reduction is a prototype rule, not original historical data.
    if(this.mode==='FLAG_HOLD'&&this.flag.holder===t.id)speed*=.9;
    const beforeX=t.x,beforeZ=t.z;
    const nx=t.x+vx*speed*dt,nz=t.z+vz*speed*dt;
    if(!this.blocked(nx,t.z))t.x=nx;
    if(!this.blocked(t.x,nz))t.z=nz;
    t.vx=(t.x-beforeX)/Math.max(dt,.0001);
    t.vz=(t.z-beforeZ)/Math.max(dt,.0001);
    if(vx||vz)t.yaw=Math.atan2(-vx,-vz);
  }
  resolveTankCollisions(){
    for(let i=0;i<this.tanks.length;i++)for(let j=i+1;j<this.tanks.length;j++){
      const a=this.tanks[i],b=this.tanks[j];
      if(!a.alive||!b.alive)continue;
      const dx=b.x-a.x,dz=b.z-a.z,distance=Math.hypot(dx,dz);
      if(distance>=RADIUS*2)continue;
      const nx=distance>.0001?dx/distance:1,nz=distance>.0001?dz/distance:0;
      const overlap=RADIUS*2-distance;
      const ax=a.x-nx*overlap*.5,az=a.z-nz*overlap*.5;
      const bx=b.x+nx*overlap*.5,bz=b.z+nz*overlap*.5;
      if(!this.blocked(ax,az)){a.x=ax;a.z=az;}
      if(!this.blocked(bx,bz)){b.x=bx;b.z=bz;}
      const key=[a.id,b.id].sort().join('|');
      if((this.collisionTimes.get(key)??-100)+.6>this.tick)continue;
      const speed=Math.hypot(a.vx-b.vx,a.vz-b.vz);
      if(speed<2)continue;
      this.collisionTimes.set(key,this.tick);
      this.events.push({type:'ram',x:(a.x+b.x)/2,z:(a.z+b.z)/2});
      if(this.mode==='FFA'||a.team!==b.team){
        const damageA=Math.min(120,(speed-2)*2*TANKS[b.kind].collision*(1+.12*(effectiveUpgrade(b.upgrades?.collision||0))));
        const damageB=Math.min(120,(speed-2)*2*TANKS[a.kind].collision*(1+.12*(effectiveUpgrade(a.upgrades?.collision||0))));
        this.hit(a,damageA,b.id,'collision');this.hit(b,damageB,a.id,'collision');
      }
    }
  }
  fire(t){
    if(!t.alive||t.cooldown>0||this.ended)return false;
    const w=WEAPONS[t.weapon];
    if(!w) return false;
    if(w.ammo>0&&(t.ammo[t.weapon]||0)<=0)return false;
    if(w.ammo>0)t.ammo[t.weapon]--;
    t.cooldown=w.cooldown;
    const dx=-Math.sin(t.aimYaw), dz=-Math.cos(t.aimYaw);
    if(w.mine){
      const owned=this.projectiles.filter(p=>p.alive&&WEAPONS[p.kind]?.mine&&p.owner===t.id);
      if(owned.length>=3)owned[0].alive=false;
    }
    // Ground-aimed artillery: use the distance of the first visible enemy along the aim ray; otherwise land at max range.
    // Artillery has a fixed yaw; only the landing distance is selected at launch.
    // Accept an aimed-at visible enemy's predicted intercept as well as its
    // current position. This preserves manual lead without turning the shell
    // into a homing weapon or changing its speed, damage, arc or max range.
    const arcTarget=w.arc?this.tanks.filter(v=>v.alive&&v.id!==t.id&&(this.mode==='FFA'||v.team!==t.team)&&!(v.kind==='S'&&v.abilityTime>0)&&!this.smokes.some(s=>s.time>0&&Math.hypot(v.x-s.x,v.z-s.z)<s.radius)).flatMap(v=>{
      const x=v.x-t.x,z=v.z-t.z,vx=v.vx||0,vz=v.vz||0;
      const along=x*dx+z*dz,alongVelocity=vx*dx+vz*dz;
      const flight=Math.max(0,(along-.95)/Math.max(1,w.speed-alongVelocity));
      const points=[{x:x+vx*flight,z:z+vz*flight},{x,z}];
      return points.map(q=>({along:q.x*dx+q.z*dz,across:Math.abs(q.x*dz-q.z*dx)}))
        .filter(q=>q.along>2&&q.along<=w.range&&q.across<=Math.min(2,w.splash*.5));
    }).sort((a,b)=>a.across-b.across||a.along-b.along)[0]:null;
    const arcRange=w.arc?Math.max(2,Math.min(w.range,arcTarget?arcTarget.along-.95:w.range)):undefined;
    // Snapshot class power/temporary attack buff when the weapon is fired.
    // Mines, artillery splash and direct projectiles must obey the same rule.
    const powerScale=TANKS[t.kind].power*(t.abilityTime>0&&TANKS[t.kind].ability==='nitro'?1.2:1);
    this.projectiles.push({id:++this.nextBullet,owner:t.id,team:t.team,kind:t.weapon,powerScale,
      x:w.mine?t.x:t.x+dx*.95,z:w.mine?t.z:t.z+dz*.95,
      vx:dx*w.speed,vz:dz*w.speed,travel:0,age:0,y:w.mine?.13:.84,arcRange,alive:true});
    this.events.push({type:'fire',x:t.x,z:t.z,owner:t.id,weapon:t.weapon});
    return true;
  }
  shotPower(b){
    if(Number.isFinite(b.powerScale)&&b.powerScale>0)return b.powerScale;
    // Backward-compatible with older saved combat snapshots lacking powerScale.
    const owner=this.tanks.find(t=>t.id===b.owner);
    if(!owner)return 1;
    return TANKS[owner.kind].power*(owner.abilityTime>0&&TANKS[owner.kind].ability==='nitro'?1.2:1);
  }
  hit(t,damage,owner,weapon=null){
    if(!t.alive||this.ended||damage<=0)return;
    const source=this.tanks.find(x=>x.id===owner);
    if(this.mode!=='FFA'&&source&&source.team===t.team)return;
    if(source&&weapon&&weapon!=='collision')damage*=1+.02*(effectiveUpgrade(source.upgrades?.attack||0));
    // 大戰場是必定擊毀的範圍道具：一般技能和升級減傷不得留下存活敵人。
    if(weapon!=='battlefield'){
      if(t.abilityTime>0&&TANKS[t.kind].ability==='defense')damage*=.75;
      damage*=Math.max(.5,1-.015*(effectiveUpgrade(t.upgrades?.defense||0)));
    }
    const hpBefore=t.hp;
    if(t.kind==='H'&&(WEAPONS[weapon]?.beam||weapon==='plasma'))damage*=.5;
    const absorb=weapon==='vampire'?0:Math.min(t.shield,damage*(WEAPONS[weapon]?.shieldShare??.7));
    t.shield-=absorb;t.hp=Math.max(0,t.hp-(damage-absorb));t.lastDamage=this.tick;
    if(source&&source.id!==t.id){
      source.damage+=absorb+hpBefore-t.hp;
      if(!this.damageContributors.has(t.id))this.damageContributors.set(t.id,new Set());
      this.damageContributors.get(t.id).add(source.id);
    }
    this.events.push({type:'hit',x:t.x,z:t.z,id:t.id,damage:absorb+hpBefore-t.hp,shieldDamage:absorb,hpDamage:hpBefore-t.hp,owner,weapon});
    if(t.hp<=0){
      t.alive=false;t.respawn=4;t.deaths++;
      // P assist rule: another enemy who damaged this target during this life.
      if(source&&source.id!==t.id)for(const id of this.damageContributors.get(t.id)||[]){
        const helper=this.tanks.find(v=>v.id===id);
        if(helper&&id!==source.id&&id!==t.id&&(this.mode==='FFA'||helper.team===source.team))helper.assists++;
      }
      this.damageContributors.delete(t.id);
      for(const b of this.projectiles)if(b.owner===t.id&&WEAPONS[b.kind]?.mine)b.expireAt=Math.min(b.expireAt??Infinity,this.tick+5);
      if(source&&source.id!==t.id){source.kills++;if(this.mode!=='FLAG_HOLD'){source.score++;source.earnedXp=(source.earnedXp||0)+killXp(source.level,t.level);}if(this.mode==='FFA'){/* timed legacy mode: hidden from new room creation */}
        else if(this.mode==='TDM'){this.scores[source.team]++;if(this.scores[source.team]>=this.target&&!this.deferVictory)this.ended=true;}}
      if(this.flag.holder===t.id){this.flag.holder=null;this.flag.respawn=0;this.flag.holdTime=0;this.flag.x=t.x;this.flag.z=t.z;}
      this.events.push({type:'death',x:t.x,z:t.z,id:t.id,owner});
    }
  }
  detonate(b,cause='impact'){
    const w=WEAPONS[b.kind];this.events.push({type:'explosion',x:b.x,y:b.y??.84,z:b.z,weapon:b.kind,cause});
    if(w.splash>0){
      for(const t of this.tanks){
        const d=blastDistance(b,t);
        if(t.alive&&t.id!==b.directHit&&d<w.splash+RADIUS&&this.lineClear(b.x,b.z,t.x,t.z,{allowImpactOrigin:true}))this.hit(t,w.damage*clamp(1-d/(w.splash+RADIUS),.2,1)*this.shotPower(b),b.owner,b.kind);
      }
    }
  }
  respawnTank(t){
    const points=this.mode==='FFA'||this.teamCount>2?FFA_SPAWNS:this.customTeams?TEAM_SPAWNS[t.team]:t.team===RED?SPAWN_RED:SPAWN_BLUE;
    const spots=[...points].filter(([x,z])=>this.isWalkable(x,z)&&this.tanks.every(o=>!o.alive||o.id===t.id||Math.hypot(o.x-x,o.z-z)>=2*RADIUS+.05));
    spots.sort((a,b)=>{
      const dist=p=>Math.min(...this.tanks.filter(o=>o.alive&&o.team!==t.team&&o.id!==t.id).map(o=>Math.hypot(o.x-p[0],o.z-p[1])),99);
      return dist(b)-dist(a);
    });
    if(!spots.length){t.respawn=.25;return;}
    [t.x,t.z]=spots[0];
    this.damageContributors.delete(t.id);t.vx=0;t.vz=0;t.aiRoute=null;t.aiGoalX=null;t.aiGoalZ=null;
    t.hp=t.maxHp;t.shield=t.maxShield;t.alive=true;t.respawn=0;t.cooldown=.8;t.boostTime=0;t.abilityTime=0;t.abilityDrain=0;t.vampireTime=0;t.stunTime=0;t.slowTime=0;t.ammo=initialAmmo();
    // Repair/shield charges are per-life caps. Official matches additionally
    // obey the actual reserved inventory left from all previous lives.
    t.repair=Math.min(2,t.itemsRemaining?.repair??2);
    t.shieldCells=Math.min(2,t.itemsRemaining?.shield_cell??2);
    this.events.push({type:'respawn',id:t.id,x:t.x,z:t.z});
  }
  useItem(t,index){
    if(!t||!t.alive||this.ended||!Number.isInteger(index)||index<1||index>7)return false;
    const item=(t.itemSlots||DEFAULT_ITEM_SLOTS)[index-1];
    if(!Object.hasOwn(ITEMS,item))return false;
    if(itemAvailability(t,item).reason)return false;
    t.itemCooldowns??={};
    const enemies=()=>this.tanks.filter(other=>other.alive&&other.id!==t.id&&(this.mode==='FFA'||other.team!==t.team));
    const nearest=()=>enemies().sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z))[0];
    if(item==='repair'){
      t.hp=Math.min(t.maxHp,t.hp+30);t.repair--;
      this.events.push({type:'repair',id:t.id,x:t.x,z:t.z});
    }else if(item==='shield_cell'){
      t.shield=Math.min(t.maxShield,t.shield+35);t.shieldCells--;
      this.events.push({type:'shield',id:t.id,x:t.x,z:t.z});
    }else if(item==='speed_boost'){
      t.boostTime=5;this.events.push({type:'boost',id:t.id,x:t.x,z:t.z});
    }else if(item==='radar_ping'){
      t.radarTime=5;this.events.push({type:'radar',id:t.id,x:t.x,z:t.z});
    }else if(item==='smoke'){
      this.smokes.push({id:++this.nextBullet,x:t.x,z:t.z,time:6,team:t.team,radius:5});
      this.events.push({type:'smoke',id:t.id,x:t.x,z:t.z});
    }else if(item==='team_repair'){
      if(this.repairFields.some(f=>f.time>0&&(this.mode==='FFA'?f.owner===t.id:f.team===t.team)))return false;
      this.repairFields.push({id:++this.nextBullet,x:t.x,z:t.z,time:5,team:t.team,owner:t.id,radius:7});
      this.events.push({type:'teamRepair',id:t.id,x:t.x,z:t.z});
    }else if(item==='battlefield'){
      const targets=enemies();
      if(!targets.length)return false;
      this.deferVictory=true;
      try{for(const enemy of targets){enemy.shield=0;this.hit(enemy,enemy.hp+1,t.id,'battlefield');}}
      finally{this.deferVictory=false;}
      if(this.mode==='TDM'&&this.scores[t.team]>=this.target)this.ended=true;
      this.events.push({type:'itemEffect',item,id:t.id,x:t.x,z:t.z});
    }else if(item==='vampire'){
      if(!enemies().length)return false;
      t.vampireTime=5;
      this.events.push({type:'itemEffect',item,id:t.id,x:t.x,z:t.z});
    }else if(item==='ammo_double'){
      let changed=false;
      // In official matches, only double ammunition for this vehicle's
      // equipped weapons. Do not silently grant reserves to unowned guns.
      const carried=Array.isArray(t.equippedWeapons)?t.equippedWeapons:Object.keys(WEAPONS);
      for(const weapon of carried){
        const w=WEAPONS[weapon];
        if(!w||w.ammo<0)continue;
        const before=t.ammo[weapon]||0,after=Math.min(9999,before*2);
        if(after>before){t.ammo[weapon]=after;changed=true;}
      }
      if(!changed)return false;
      this.events.push({type:'itemEffect',item,id:t.id,x:t.x,z:t.z});
    }else if(item==='stun'||item==='slow'){
      const victim=nearest();
      if(!victim)return false;
      if(item==='stun')victim.stunTime=Math.max(victim.stunTime||0,5);
      else victim.slowTime=Math.max(victim.slowTime||0,10);
      this.events.push({type:'itemEffect',item,id:t.id,targetId:victim.id,x:victim.x,z:victim.z});
    }
    t.itemCooldowns[item]=ITEMS[item].cooldown;
    if(t.itemsRemaining){
      t.itemsRemaining[item]--;
      t.itemsUsed??={};
      t.itemsUsed[item]=(t.itemsUsed[item]||0)+1;
    }
    return true;
  }
  useAbility(t){
    if(!t||!t.alive)return false;
     if(t.abilityTime>0){t.abilityTime=0;t.abilityDrain=0;return true;}
     if(t.abilityCooldown>0||t.hp<=10)return false;
    t.abilityTime=6;t.abilityCooldown=20;t.abilityDrain=0;
    this.events.push({type:'ability',id:t.id,x:t.x,z:t.z});return true;
  }
  ai(t,dt){
    t.aiThink-=dt;
    const enemies=this.tanks.filter(v=>v.alive&&v.id!==t.id&&(this.mode==='FFA'||v.team!==t.team)&&!(v.kind==='S'&&v.abilityTime>0));
    // A cleared battlefield must not freeze the flag carrier or stop bots
    // pursuing a dropped flag while opponents are dead or cloaked.
    if(!enemies.length&&this.mode!=='FLAG_HOLD'){t.vx=0;t.vz=0;return;}
    enemies.sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z));
    let target=enemies[0];
    let gx=target?.x??t.x,gz=target?.z??t.z;
    if(this.mode==='FLAG_HOLD'){
      const holder=this.tanks.find(v=>v.alive&&v.id===this.flag.holder);
      if(!holder){
        // When the flag is free, converge on its actual position, not a kill.
        gx=this.flag.x;gz=this.flag.z;
      }else if(holder.id===t.id){
        // Capture-at-base rules: the carrier scores only after taking the
        // neutral flag back to its own base, not by surviving in a safe zone.
        gx=(t.team===RED?4:44)*MAP_SCALE;
        gz=13*MAP_SCALE_Z;
      }else if(holder.team!==t.team){
        // The opposing carrier becomes the objective until the flag drops.
        gx=holder.x;gz=holder.z;
      }else{
        // Escort allied carrier from a few metres ahead instead of chasing
        // the enemy across the arena and leaving the flag unprotected.
        if(!target){t.vx=0;t.vz=0;return;}
        const vx=target.x-holder.x,vz=target.z-holder.z;
        const dist=Math.hypot(vx,vz)||1;
        gx=holder.x+vx/dist*Math.min(4,dist);
        gz=holder.z+vz/dist*Math.min(4,dist);
        if(!this.isWalkable(gx,gz)){gx=holder.x;gz=holder.z;}
      }
    }
    if(t.aiThink<=0||!Array.isArray(t.aiRoute)||Math.hypot(gx-(t.aiGoalX??gx),gz-(t.aiGoalZ??gz))>3){
      t.aiThink=.7+this.rng()*.7;t.aiStrafe=this.rng()>.5?1:-1;
      t.aiGoalX=gx;t.aiGoalZ=gz;
      const clear=(x,z)=>this.isWalkable(x,z,RADIUS+.08);
      t.aiRoute=planGroundRoute({x:t.x,z:t.z},{x:gx,z:gz},{width:WIDTH,depth:DEPTH,walkable:clear,step:5});
    }
    while(t.aiRoute?.length&&Math.hypot(t.x-t.aiRoute[0].x,t.z-t.aiRoute[0].z)<1.15)t.aiRoute.shift();
    if(t.aiRoute?.length){gx=t.aiRoute[0].x;gz=t.aiRoute[0].z;}
    const dx=gx-t.x,dz=gz-t.z,d=Math.hypot(dx,dz);
    let vx=d>4?dx:dx*.1-dz*t.aiStrafe*.7;
    let vz=d>4?dz:dz*.1+dx*t.aiStrafe*.7;
    if(this.blocked(t.x+vx/Math.max(1,d)*1.1,t.z+vz/Math.max(1,d)*1.1)){vx=-dz*t.aiStrafe;vz=dx*t.aiStrafe;}
    const [mx,mz]=norm(vx,vz);this.move(t,mx,mz,dt);
    // Travel toward the objective/nearest enemy, but choose a separate
    // *visible* shooting target. Otherwise the closest enemy behind cover
    // makes a bot ignore another enemy standing directly in its line of fire.
    const range=(WEAPONS[t.weapon]?.range||90)*.85;
    const shootingTarget=enemies.find(v=>
      Math.hypot(v.x-t.x,v.z-t.z)<range&&
      this.lineClear(t.x,t.z,v.x,v.z));
    const aimingAt=shootingTarget||target;
    if(aimingAt)t.aimYaw=Math.atan2(-(aimingAt.x-t.x),-(aimingAt.z-t.z));
    if(shootingTarget){
      const targetInSmoke=this.smokes.some(s=>s.time>0&&
        Math.hypot(shootingTarget.x-s.x,shootingTarget.z-s.z)<s.radius);
      if(this.rng()<(targetInSmoke?.13:.70))this.fire(t);
    }
    if(t.hp<t.maxHp*.4&&t.repair>0&&(!t.itemSlots||t.itemSlots[0]==='repair'))this.useItem(t,1);
    if(this.mode==='FLAG_HOLD'&&this.flag.holder===t.id&&!t.boostTime)this.useItem(t,2);
  }
  update(dt,input={},inputsById={}){
    if(this.ended)return [];
    dt=clamp(dt,0,.05);this.events=[];this.tick+=dt;if(this.time!==null)this.time=Math.max(0,this.time-dt);
    // Red tanks are listed before blue in the fixed roster. Updating in that
    // order every 50 ms gives the later team fresher target positions.
    // Alternate the authority's actor order each tick without rearranging
    // the public stable tank slots or changing any class characteristics.
    const reverseActors=(this.updateStep++%2)===1;
    for(let actorIndex=0;actorIndex<this.tanks.length;actorIndex++){
      const t=this.tanks[reverseActors?this.tanks.length-1-actorIndex:actorIndex];
      const activeAbilityDt=Math.min(dt,t.abilityTime||0);
      for(const key of ['cooldown','repairCooldown','boostCooldown','boostTime','shieldCooldown','radarCooldown','radarTime','smokeCooldown','teamRepairCooldown','abilityCooldown','abilityTime','stunTime','slowTime']) t[key]=Math.max(0,(t[key]||0)-dt);
       for(const [item,remaining] of Object.entries(t.itemCooldowns||{}))t.itemCooldowns[item]=Math.max(0,remaining-dt);
      if(!t.alive){t.respawn-=dt;if(t.respawn<=0)this.respawnTank(t);continue;}
      // Shield recovery after the last 6s with no damage (prototype).
      if(this.tick-t.lastDamage>6)t.shield=Math.min(t.maxShield,t.shield+4*dt);
      if(t.abilityTime<1e-8)t.abilityTime=0;
      if(activeAbilityDt>0){t.abilityDrain=(t.abilityDrain||0)+activeAbilityDt;while(t.abilityDrain>=2-1e-8){t.abilityDrain-=2;t.hp=Math.max(1,t.hp-4);if(t.hp<=1){t.abilityTime=0;t.abilityDrain=0;break;}}}
      if(this.humanIds?this.humanIds.has(t.id):t.id==='player'){
        const cmd=this.humanIds ? inputsById[t.id]||{} : input;
        if(t.stunTime<=0)this.move(t,cmd.dx||0,cmd.dz||0,dt);else {t.vx=0;t.vz=0;}
        if(Number.isFinite(cmd.aimYaw))t.aimYaw=cmd.aimYaw;
        if(cmd.weapon&&WEAPONS[cmd.weapon])t.weapon=cmd.weapon;
        if(t.stunTime<=0&&cmd.fire)this.fire(t);
        if(t.stunTime<=0&&cmd.item)this.useItem(t,cmd.item);
        if(t.stunTime<=0&&cmd.ability)this.useAbility(t);
      }else if(t.stunTime<=0)this.ai(t,dt);
      else {t.vx=0;t.vz=0;}
    }
    for(const caster of this.tanks){
      if(!caster.alive||caster.vampireTime<=0)continue;
      const elapsed=Math.min(dt,caster.vampireTime);
      caster.vampireTime=Math.max(0,caster.vampireTime-dt);
      for(const victim of this.tanks){
        if(!victim.alive||victim.id===caster.id||(this.mode!=='FFA'&&victim.team===caster.team))continue;
        const hpBefore=victim.hp;
        this.hit(victim,8*elapsed,caster.id,'vampire');
        caster.hp=Math.min(caster.maxHp,caster.hp+hpBefore-victim.hp);
      }
    }
    for(const field of this.repairFields){
      const elapsed=Math.min(dt,field.time);
      field.time=Math.max(0,field.time-dt);
      for(const ally of this.tanks)if(ally.alive&&(this.mode==='FFA'?ally.id===field.owner:ally.team===field.team)&&Math.hypot(ally.x-field.x,ally.z-field.z)<=field.radius){
        ally.hp=Math.min(ally.maxHp,ally.hp+6*elapsed);
      }
    }
    this.repairFields=this.repairFields.filter(f=>f.time>0);
    for(const smoke of this.smokes)smoke.time=Math.max(0,smoke.time-dt);
    this.smokes=this.smokes.filter(z=>z.time>0);
    this.resolveTankCollisions();
    for(const b of this.projectiles){
      if(!b.alive)continue;
      const w=WEAPONS[b.kind];
      b.age=(b.age||0)+dt;
      if(w.beam){
        const x0=b.x,z0=b.z,dirX=b.vx/w.speed,dirZ=b.vz/w.speed;
        const steps=Math.ceil(Math.hypot(WIDTH,DEPTH)/.12);
        // Every living hull blocks a beam; hit() still prevents friendly damage.
        const candidates=this.tanks.filter(t=>t.alive&&t.id!==b.owner);
        for(let i=1;i<=steps;i++){
          const x=x0+dirX*i*.12,z=z0+dirZ*i*.12;
          if(this.blocked(x,z,w.radius)){
            // Report the last unobstructed endpoint at beam height. The
            // impact is a visual/audio event only; beams never deal splash.
            const edge=x<w.radius+.8||z<w.radius+.8||x>WIDTH-w.radius-.8||z>DEPTH-w.radius-.8;
            this.events.push({type:'explosion',x:b.x,y:.84,z:b.z,weapon:b.kind,owner:b.owner,cause:edge?'arena-edge':'obstacle'});
            break;
          }
          b.x=x;b.z=z;
          const target=candidates.find(t=>tankHit(x,z,t,w.radius));
          if(target){this.hit(target,w.damage*this.shotPower(b),b.owner,b.kind);break;}
        }
        this.events.push({type:'beam',weapon:b.kind,owner:b.owner,x:x0,z:z0,endX:b.x,endZ:b.z});
        b.alive=false;continue;
      }
      if(w.mine){
        if(b.age>15||(b.expireAt!==undefined&&this.tick>=b.expireAt)){b.alive=false;continue;}
        if(b.age>.8&&this.tanks.some(t=>t.alive&&t.id!==b.owner&&(this.mode==='FFA'||t.team!==b.team)
          &&tankHit(b.x,b.z,t,w.radius))){
          b.alive=false;this.detonate(b);
        }
        continue;
      }
      if(w.homing){
        const enemies=this.tanks.filter(t=>t.alive&&t.id!==b.owner&&(this.mode==='FFA'||t.team!==b.team));
        enemies.sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z));
        const valid=t=>!(t.kind==='S'&&t.abilityTime>0)&&this.lineClear(b.x,b.z,t.x,t.z)&&!this.smokes.some(z=>Math.hypot(t.x-z.x,t.z-z.z)<z.radius)&&Math.hypot(t.x-b.x,t.z-b.z)<(w.lockRange||75);
         // Keep a valid sticky lock; drop an invalid lock and acquire another visible enemy.
         const locked=b.kind!=='ion_missile'&&b.targetId?enemies.find(t=>t.id===b.targetId&&valid(t)):null;
         const target=locked||enemies.find(valid);
         b.targetId=target?.id??null;
         if(target){
           const wanted=Math.atan2(target.z-b.z,target.x-b.x);
           const current=Math.atan2(b.vz,b.vx);
           const difference=Math.atan2(Math.sin(wanted-current),Math.cos(wanted-current));
           const turn=w.turnRate||2.4;
           const next=current+clamp(difference,-turn*dt,turn*dt);
           b.vx=Math.cos(next)*w.speed;b.vz=Math.sin(next)*w.speed;
        }
      }
      const step=Math.max(1,Math.ceil(w.speed*dt/.15)),dx=b.vx*dt/step,dz=b.vz*dt/step;
      for(let k=0;k<step;k++){
        b.x+=dx;b.z+=dz;b.travel+=Math.hypot(dx,dz);
        const flightRange=b.arcRange??w.range;
        if(w.arc)b.y=.84+4*w.arc*Math.min(1,b.travel/flightRange)*Math.max(0,1-b.travel/flightRange);
        const inBounds=b.x>w.radius+.8&&b.x<WIDTH-w.radius-.8&&b.z>w.radius+.8&&b.z<DEPTH-w.radius-.8;
        const terrainBlocked=w.arc&&inBounds?
          blocked(b.x,b.z,w.radius,this.obstacles.filter(o=>!hasSteppedRoof(o)&&!legacyShape(o)&&o.height>=b.y-w.radius))||
          this.obstacles.some(o=>o.height>=b.y-w.radius-.06&&(hasSteppedRoof(o)?intersectsClassicRoof(o,b.x,b.y,b.z,w.radius):legacyShape(o)?intersectsLegacySolid(o,b.x,b.y,b.z,w.radius):false)):
          this.blocked(b.x,b.z,w.radius);
        if(terrainBlocked||b.travel>=flightRange){
          b.alive=false;this.detonate(b,terrainBlocked?'obstacle':'range');break;
        }
        if(w.proximity&&this.tanks.some(t=>t.alive&&t.id!==b.owner&&(this.mode==='FFA'||t.team!==b.team)&&blastDistance(b,t)<=w.proximity&&this.lineClear(b.x,b.z,t.x,t.z))){b.alive=false;this.detonate(b);break;}
         const hit=b.y>1.5+w.radius?undefined:this.tanks.find(t=>t.alive&&t.id!==b.owner&&(this.mode==='FFA'||t.team!==b.team)&&tankHit(b.x,b.z,t,w.radius));
        if(hit){b.directHit=hit.id;this.hit(hit,w.damage*this.shotPower(b),b.owner,b.kind);
          b.alive=false;this.detonate(b);break;}
      }
    }
    this.projectiles=this.projectiles.filter(p=>p.alive);
    if(this.mode==='FLAG_HOLD'){
      if(this.flag.respawn>0){this.flag.respawn=Math.max(0,this.flag.respawn-dt);if(!this.flag.respawn)this.spawnFlag();}
      else if(this.flag.holder){
        const h=this.tanks.find(t=>t.id===this.flag.holder);
        if(!h||!h.alive){this.flag.holder=null;this.flag.respawn=0;this.flag.holdTime=0;}
        else {this.flag.x=h.x;this.flag.z=h.z;this.flag.holdTime+=dt;
          // Earn a flag point only after taking the neutral flag back to your base.
          const homeX=(h.team===RED?4:44)*MAP_SCALE,homeZ=13*MAP_SCALE_Z;
          if(Math.hypot(h.x-homeX,h.z-homeZ)<=9){
            this.scores[h.team]++;h.score++;for(const teammate of this.tanks)if(teammate.team===h.team)teammate.earnedXp=(teammate.earnedXp||0)+FLAG_XP;this.events.push({type:'flagScore',team:h.team,id:h.id});
            if(this.scores[h.team]>=this.target)this.ended=true;
            this.flag.respawn=2;this.flag.holder=null;this.flag.holdTime=0;
          }}

      } else {
        // The previous Array.find() always awarded contested flags to the
        // first tank in the roster even when an opponent was much closer.
        // Choose closest by physical distance; a near-exact tie is decided
        // by the match's seeded RNG, not by team/roster iteration order.
        const candidates=this.tanks.filter(t=>t.alive)
          .map(t=>({tank:t,distance:Math.hypot(t.x-this.flag.x,t.z-this.flag.z)}))
          .filter(x=>x.distance<1.6).sort((a,b)=>a.distance-b.distance);
        const nearest=candidates[0]?.distance;
        const tied=nearest===undefined?[]:candidates.filter(x=>x.distance-nearest<=.02);
        // Do not consume RNG for a single uncontested picker: otherwise a
        // scoring change also silently changes every later AI decision.
        const picker=tied.length>1?tied[Math.floor(this.rng()*tied.length)].tank:(tied[0]?.tank||null);
        if(picker){this.flag.holder=picker.id;this.flag.holdTime=0;this.events.push({type:'flagPickup',id:picker.id});}
      }
    }
    if(this.time!==null&&this.time<=0)this.ended=true;
    if(this.ended)this.events.push({type:'gameover'});
    return this.events;
  }
  summary(){
    const p=this.tanks[0];
    if(this.mode==='FFA'){
      // PRD: rank by kills, then fewer deaths, then greater damage.
      // Only exactly identical results share a place.
      const compare=(a,b)=>b.score-a.score||a.deaths-b.deaths||b.damage-a.damage;
      const rank=1+this.tanks.filter(t=>compare(t,p)<0).length;
      const topTied=rank===1&&this.tanks.some(t=>t!==p&&compare(t,p)===0);
      return {title:rank===1?(topTied?'平手':'你贏了！'):'對戰結束',rank,kills:p.kills,deaths:p.deaths,score:p.score,teamScore:null};
    }
    const myTeam=this.tanks[0]?.team??RED;
    const best=Math.max(...this.scores);const winner=this.scores[myTeam]===best&&this.scores.filter(v=>v===best).length>1?'平手':this.scores[myTeam]===best?'你的小隊獲勝！':'敵隊獲勝';
    return {title:winner,rank:null,kills:p.kills,deaths:p.deaths,score:p.score,teamScore:[...this.scores]};
  }
}
