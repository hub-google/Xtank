import {TANKS} from './simulation.js';

// This is a PREVIEW of an offline AI match, not a network player lobby.
// Real tank kinds and their spawn locations are decided by Game at start.
export const LOCAL_TANK_KINDS=Object.freeze(Object.keys(TANKS));
// Keep committed AI-room settings out of the shared lobby creation controls.
// Those controls also feed multiplayer Create and Quick Match.
const localRoomSettings=new WeakMap();
export function setLocalRoomSettings(panel,settings){
 if(settings===null)localRoomSettings.delete(panel);
 else localRoomSettings.set(panel,Object.freeze({...settings}));
}
export function getLocalRoomSettings(panel){return localRoomSettings.get(panel)??null;}

export function localRoomRoster({capacity=8,mode='TDM',teamCount=2,playerName='玩家',tankKind='X'}={}){
 const count=Math.max(2,Math.min(8,Math.trunc(Number(capacity))||8));
 const teams=mode==='TDM'?Math.max(2,Math.min(count,Math.trunc(Number(teamCount))||2)):2;
 const aiKinds=LOCAL_TANK_KINDS.filter(kind=>kind!==tankKind);
 const assigned=(seat)=>{
  if(mode==='FFA')return null;
  if(mode==='TDM'&&teams>2)return seat%teams;
  return seat<Math.ceil(count/2)?0:1;
 };
 return Array.from({length:count},(_,seat)=>({
  seat:seat+1,
  isHuman:seat===0,
  name:seat===0?String(playerName||'玩家').slice(0,32):'電腦 AI '+seat,
  tankKind:seat===0?tankKind:aiKinds[(seat-1)%aiKinds.length],
  team:assigned(seat)
 }));
}
export function localRoomSummary({capacity=8,mode='TDM',mapName='巨型書桌',minutes=10,killTarget=30,flagTarget=5,teamCount=2}={}){
 const roster=localRoomRoster({capacity,mode,teamCount});
 const modeLabel=mode==='FLAG_HOLD'?'奪旗':mode==='FFA'?'個人混戰':'團隊人頭數';
 const finish=mode==='FLAG_HOLD'?'先取得 '+flagTarget+' 旗分':
  mode==='FFA'?minutes+' 分鐘結束':
  '先達 '+killTarget+' 擊殺或 '+minutes+' 分鐘結束';
 return `${mapName} · ${modeLabel} · ${roster.length} 台（1 真人＋${roster.length-1} 電腦） · ${finish}`;
}

/** Ordered by visible seat with human in seat 1; drives actual local combat. */
export function normalizeLocalRoomTeams(seats,{capacity=8,mode='TDM',teamCount=2}={}){
 if(mode==='FFA')return null;
 const count=Math.max(2,Math.min(8,Math.trunc(Number(capacity))||8));
 const teams=mode==='FLAG_HOLD'?2:Math.max(2,Math.min(count,Math.trunc(Number(teamCount))||2));
 if(!Array.isArray(seats)||seats.length!==count)throw Error('房間席位與分隊資料不一致');
 const selected=seats.map(value=>Number(value));
 if(selected.some(value=>!Number.isInteger(value)||value<0||value>=teams))throw Error('房間隊伍編號無效');
 if(new Set(selected).size!==teams)throw Error('每一隊至少需要一台坦克');
 return selected;
}

/** Tank type selections are seat-ordered, excluding the human in seat 1. */
export function normalizeLocalRoomBotKinds(kinds,{capacity=8}={}){
 const count=Math.max(2,Math.min(8,Math.trunc(Number(capacity))||8));
 if(!Array.isArray(kinds)||kinds.length!==count-1)throw Error('AI 坦克席位數量不一致');
 if(kinds.some(kind=>typeof kind!=='string'||!Object.hasOwn(TANKS,kind)))throw Error('AI 坦克型號無效');
 return [...kinds];
}
