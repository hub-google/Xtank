import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/simulation.js';
test('authoritative update alternates red-first and blue-first actor order every step',()=>{
 const g=new Game({mode:'FLAG_HOLD',seed:11});
 g.humanIds=new Set();
 const visits=[];g.ai=t=>{visits.push(t.id);};
 const expected=g.tanks.map(t=>t.id);
 g.update(.05);assert.deepEqual(visits,expected);
 visits.length=0;g.update(.05);assert.deepEqual(visits,expected.toReversed());
 visits.length=0;g.update(.05);assert.deepEqual(visits,expected);
});
test('opposing actor order does not alter stable tank slot indices or roster identities',()=>{
 const g=new Game({mode:'TDM',seed:42}),ids=g.tanks.map(t=>t.id);
 g.humanIds=new Set();g.ai=()=>{};
 for(let i=0;i<12;i++)g.update(.05);
 assert.deepEqual(g.tanks.map(t=>t.id),ids);
 assert.equal(g.updateStep,12);
});
