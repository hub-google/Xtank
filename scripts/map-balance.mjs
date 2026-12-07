// Acceptance diagnostic: automated 8-AI flag games with mirrored spawn sides.
// Does not replace real players, original-game footage or MAP-05's 100-match signoff.
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
import {Game,MAPS,WIDTH,DEPTH} from '../src/simulation.js';
const args=Object.fromEntries(process.argv.slice(2).filter(x=>x.startsWith('--')).map(x=>{
 const [k,...v]=x.slice(2).split('=');return [k,v.join('=')];
}));
const maps=args.map?[args.map]:Object.keys(MAPS);
const seeds=Number(args.seeds||4);
if(!Number.isInteger(seeds)||seeds<1||seeds>100||maps.some(m=>!MAPS[m]))
 throw Error('Expected --seeds=1..100 and an existing --map=desk|chess|circuit|seoul|railway');
const matches=[];
for(const mapId of maps){
 for(let pair=0;pair<seeds;pair++){
  for(const swapped of [false,true]){
   const seed=(0x58a9c+pair*1013)>>>0;
   const game=new Game({mode:'FLAG_HOLD',mapId,seed});
   // By default 'player' is idle. Force all eight real simulation tanks to AI.
   // Otherwise a 3-AI + idle-human red team is compared to four blue AIs.
   game.humanIds=new Set();
   if(swapped){
    // Swap the starting sides of identical tank rosters and mirror the
    // initial flag; no weapon statistics or cooldowns are modified.
    for(const t of game.tanks){
     t.x=WIDTH-t.x;t.z=DEPTH-t.z;t.team=1-t.team;
    }
    game.flag.x=WIDTH-game.flag.x;
    game.flag.z=DEPTH-game.flag.z;
    // Every later flag re-spawn must also rotate with swapped sides;
    // mirroring only the first flag made the matched pair incomparable.
    const ordinarySpawn=game.spawnFlag.bind(game);
    game.spawnFlag=()=>{
      ordinarySpawn();
      game.flag.x=WIDTH-game.flag.x;
      game.flag.z=DEPTH-game.flag.z;
    };
   }
   const initialRed=game.tanks.filter(t=>t.team===0).length;
   const initialBlue=game.tanks.filter(t=>t.team===1).length;
   if(initialRed!==4||initialBlue!==4||game.tanks.length!==8)throw Error('AI_ROSTER_NOT_4V4');
   const counts={picks:0,flagScores:0,kills:0,respawns:0},begin=performance.now();
   let steps=0;
   // Bounded diagnostic observation window, not an in-game time limit.
   const maxSteps=18000;
   for(;steps<maxSteps&&!game.ended;steps++){
    const events=game.update(.05);
    for(const event of events){
     if(event.type==='flagPickup')counts.picks++;
     else if(event.type==='flagScore')counts.flagScores++;
     else if(event.type==='death')counts.kills++;
     else if(event.type==='respawn')counts.respawns++;
    }
   }
   if(!game.tanks.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.z)))
    throw Error('BATTLE_SIMULATION_INCOMPLETE '+mapId+' '+pair+' '+swapped);
   const winner=!game.ended?'unfinished':game.scores[0]===game.scores[1]?'draw':game.scores[0]>game.scores[1]?'red':'blue';
   const initialRedSquadSide=swapped?'blue':'red';
   const initialSquadWin=['draw','unfinished'].includes(winner)?winner:winner===initialRedSquadSide?'initialRedSquad':'initialBlueSquad';
   matches.push({mapId,pair,seed,swapped,seconds:Math.round((performance.now()-begin)),winner,initialSquadWin,completed:game.ended,observationSeconds:steps*.05,scores:game.scores,steps,counts});
   console.log('MATCH',JSON.stringify(matches.at(-1)));
  }
 }
}
const summary={};
for(const mapId of maps){
 const rows=matches.filter(m=>m.mapId===mapId),wins={red:0,blue:0,draw:0,unfinished:0,initialRedSquad:0,initialBlueSquad:0};
 for(const m of rows){wins[m.winner]++;if(!['draw','unfinished'].includes(m.initialSquadWin))wins[m.initialSquadWin]++;}
 const fraction=(wins.red-wins.blue)/rows.length;
 summary[mapId]={
  games:rows.length,sideWins:{red:wins.red,blue:wins.blue,draw:wins.draw,unfinished:wins.unfinished},
  squadWins:{initialRedSquad:wins.initialRedSquad,initialBlueSquad:wins.initialBlueSquad},
  redMinusBluePercentagePoints:Math.round(fraction*1000)/10,
  totalFlagScores:rows.reduce((n,m)=>n+m.counts.flagScores,0),
  totalFlagPickups:rows.reduce((n,m)=>n+m.counts.picks,0),
  totalDeaths:rows.reduce((n,m)=>n+m.counts.kills,0),
  drawRate:Math.round(1000*wins.draw/rows.length)/10,
  // Historical map evidence is missing; 10pp is a P QA warning, NOT PASS.
  sampleWarning:wins.unfinished?'NOT_ACCEPTED: observation ended before target for '+wins.unfinished+' rounds':rows.length<100?'NOT_ACCEPTED: fewer than 100 games':Math.abs(fraction)>.1?'REVIEW: side gap exceeds 10pp':'SAMPLE_OK: needs human and original-game review'
 };
}
const report={status:'EXPLORATORY',scope:'8 autonomous AI, paired spawn mirrors, no humans or actual WSS',seedsPerMap:seeds,summary,matches};
fs.mkdirSync('balance-results',{recursive:true});
fs.writeFileSync('balance-results/flag-balance.json',JSON.stringify(report,null,2));
console.log('BALANCE_SUMMARY',JSON.stringify(summary));
