import {test} from 'node:test';
import assert from 'node:assert/strict';
import {radarContact,drawRadarSymbol,RADAR_SYMBOLS} from '../src/radar-symbols.js';

const player={id:'player',alive:true,team:0,x:0,z:0,kind:'X',radarTime:0,abilityTime:0};
const other={...player,id:'bot',x:60,team:1};
test('radar distinguishes ally from opponent without exposing hidden contacts',()=>{
  assert.equal(radarContact(player,player,'TDM'),'self');
  assert.equal(radarContact(player,{...other,team:0,x:200},'TDM'),'ally');
  assert.equal(radarContact(player,{...other,team:0,x:30},'FFA'),'opponent');
  assert.equal(radarContact(player,{...other,alive:false},'TDM'),null);
  assert.equal(radarContact(player,other,'TDM'),'opponent');
  assert.equal(radarContact(player,{...other,x:61},'TDM'),null);
  assert.equal(radarContact({...player,radarTime:1},{...other,x:200},'TDM'),'opponent');
  assert.equal(radarContact({...player,kind:'A',abilityTime:1},{...other,x:200},'TDM'),'opponent');
  assert.equal(radarContact({...player,radarTime:1},{...other,kind:'S',abilityTime:1},'TDM'),null);
});
test('rendered radar symbols have distinct silhouettes even with the same fill color',()=>{
  const outlines=RADAR_SYMBOLS.map(([id])=>{
    const calls=[];
    const ctx=Object.fromEntries(['beginPath','moveTo','lineTo','arc','closePath','fill','stroke'].map(method=>[method,(...args)=>calls.push([method,...args])]));
    drawRadarSymbol(ctx,id,10,10,'#ffffff');
    assert.ok(calls.some(([m])=>m==='stroke'));
    return JSON.stringify(calls);
  });
  assert.equal(new Set(outlines).size,4);
});
