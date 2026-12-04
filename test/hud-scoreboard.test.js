import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchScoreboard} from '../src/hud-scoreboard.js';

test('full team list, target and clock are independent values',()=>{
  const match={mode:'TDM',scores:[0,1,2,3,4,5,6,7],target:30,time:44.1};
  const s=matchScoreboard(match,{});
  assert.deepEqual(s.entries,match.scores.map((v,i)=>'第'+(i+1)+'隊 '+v));
  assert.equal(s.target,'勝利目標 30');
  assert.equal(s.clock,'00:45');
});

test('flag teams and classic free-for-all preserve their own scoring labels',()=>{
  const flag=matchScoreboard({mode:'FLAG_HOLD',scores:[2,3],target:5,time:null},{});
  assert.deepEqual(flag,{entries:['紅 2','藍 3'],target:'勝利目標 5',clock:'不限時'});
  const ffa=matchScoreboard({mode:'FFA',tanks:[{score:2},{score:6}],time:63},{kills:2});
  assert.deepEqual(ffa,{entries:['你的擊殺 2','榜首 6'],target:'',clock:'01:03'});
});
