// Local practice gear, distinct from permanent, server-verified purchases.
export const GUEST_GEAR_KEY='xtank_practice_gear_v1';
import {WEAPONS,ITEMS,DEFAULT_ITEM_SLOTS} from './simulation.js';
export const GUEST_WEAPONS=Object.entries(WEAPONS).map(([id,w])=>[id,w.name]);
export const GUEST_ITEMS=Object.entries(ITEMS).map(([id,w])=>[id,w.name]);
export function normalizePracticeGear(data){
 const weapon=GUEST_WEAPONS.some(([id])=>id===data?.weapon)?data.weapon:'hurricane';
 const selected=Array.isArray(data?.slots)?data.slots:[...DEFAULT_ITEM_SLOTS];
 const seen=new Set();
 const slots=Array.from({length:7},(_,i)=>{
  const id=selected[i];
  if(typeof id!=='string'||!Object.hasOwn(ITEMS,id)||seen.has(id))return null;
  seen.add(id);return id;
 });
 return {weapon,items:Object.fromEntries(GUEST_ITEMS.map(([id])=>[id,data?.items?.[id]!==false])),slots};
}
export function readPracticeGear(storage){try{return normalizePracticeGear(JSON.parse(storage.getItem(GUEST_GEAR_KEY)||'null'))}catch{return normalizePracticeGear(null)}}
export function savePracticeGear(storage,data){const g=normalizePracticeGear(data);storage.setItem(GUEST_GEAR_KEY,JSON.stringify(g));return g}
