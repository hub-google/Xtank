// Color still identifies the team. Different silhouettes identify its
// relationship to the player even on monochrome or color-deficient displays.
export const RADAR_SYMBOLS=Object.freeze([
  ['self','自己'],['ally','隊友'],['opponent','敵方'],['flag','旗幟'],
]);

export function radarContact(own,t,mode){
  if(!t.alive)return null;
  if(t.id==='player')return 'self';
  if(mode!=='FFA'&&t.team===own.team)return 'ally';
  if(Math.hypot(t.x-own.x,t.z-own.z)>60&&own.radarTime<=0&&!(own.kind==='A'&&own.abilityTime>0))return null;
  if(t.kind==='S'&&t.abilityTime>0)return null;
  return 'opponent';
}

export function drawRadarSymbol(ctx,kind,x,y,color){
  ctx.beginPath();
  const poly=points=>{
    ctx.moveTo(x+points[0][0],y+points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(x+points[i][0],y+points[i][1]);
    ctx.closePath();
  };
  if(kind==='self')poly([[0,-5],[4,3],[-4,3]]);
  if(kind==='ally')ctx.arc(x,y,3,0,Math.PI*2);
  if(kind==='opponent')poly([[0,-4],[3.8,0],[0,4],[-3.8,0]]);
  if(kind==='flag')poly([[-3,-4],[4,-4],[1,0],[-1,0],[-1,4],[-3,4]]);
  ctx.fillStyle=color;ctx.fill();
  ctx.strokeStyle='#071018';ctx.lineWidth=1;ctx.stroke();
}

export function drawRadarLegend(ctx,w,y){
  ctx.fillStyle='#0b1c2b';ctx.fillRect(0,y,w,16);
  ctx.font='11px system-ui,sans-serif';
  ctx.textBaseline='middle';
  const step=w/RADAR_SYMBOLS.length;
  RADAR_SYMBOLS.forEach(([kind,label],i)=>{
    const x=i*step+9;
    drawRadarSymbol(ctx,kind,x,y+8,'#e3effb');
    ctx.fillStyle='#e3effb';ctx.fillText(label,x+7,y+8);
  });
}
