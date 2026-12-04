export function matchScoreboard(match,player){
  const entries=match.mode==='FFA'
    ? ['你的擊殺 '+player.kills,'榜首 '+Math.max(...match.tanks.map(tank=>tank.score))]
    : match.scores.map((value,i)=>(match.mode==='FLAG_HOLD'?(i===0?'紅':'藍'):'第'+(i+1)+'隊')+' '+value);
  const target=match.mode==='FFA'?'':'勝利目標 '+match.target;
  const seconds=Math.max(0,Math.ceil(match.time));
  const clock=match.time===null?'不限時':String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  return {entries,target,clock};
}
