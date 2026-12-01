// Independent headless core acceptance: does a real AI-only remainder of a
// one-human local room ever finish a first-to-one capture without WSS?
// The human deliberately provides NO commands. We never alter match state,
// HP, score, clock, pathfinding or enemy positioning.
import fs from 'node:fs';
import {Game,MAPS} from '../src/simulation.js';
const mapId=process.argv[2];
if(!Object.hasOwn(MAPS,mapId))throw Error('INVALID_MAP');
const seeds=[21,32,54,89,144,233];
const results=[];
for(const seed of seeds){
 const game=new Game({mode:'FLAG_HOLD',mapId,seed,size:8,flagTarget:1});
 let scoreEvents=0,pickups=0,deaths=0,respawns=0;
 let steps=0;
 for(;steps<18000&&!game.ended;steps++){
  const events=game.update(.05,{});
  for(const e of events){
   if(e.type==='flagScore')scoreEvents++;
   else if(e.type==='flagPickup')pickups++;
   else if(e.type==='death')deaths++;
   else if(e.type==='respawn')respawns++;
  }
 }
 const entry={mapId,seed,completed:game.ended,secondsSimulated:Number((steps*.05).toFixed(2)),
  scores:[...game.scores],scoreEvents,pickups,deaths,respawns,
  lastFlag:{holder:game.flag.holder,x:game.flag.x,z:game.flag.z}};
 results.push(entry);
 console.log('LOCAL_FLAG_MATCH',JSON.stringify(entry));
}
const finished=results.filter(r=>r.completed&&r.scores.some(s=>s>=1)).length;
const report={mapId,scope:'7 AI + 1 human who supplies no keyboard input; fully simulated without browser/GPU/WSS',finished,total:seeds.length,results,
 status:finished>=4?'PASS':'FAIL'};
fs.mkdirSync('balance-results',{recursive:true});
fs.writeFileSync('balance-results/local-flag-'+mapId+'.json',JSON.stringify(report,null,2));
console.log('LOCAL_FLAG_SUMMARY',JSON.stringify({mapId,finished,total:seeds.length,status:report.status}));
if(report.status!=='PASS')process.exitCode=1;
