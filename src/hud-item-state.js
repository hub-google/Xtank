import {itemAvailability} from './item-availability.js';

// Derive desktop and touch status from the same combat limits and snapshot.
export function hudItemState(tank,itemId){
 if(!itemId)return {empty:true,disabled:true,remaining:null,seconds:0,label:'未裝備'};
 const {stock,life,cooldown,reason}=itemAvailability(tank,itemId);
 const remaining=stock??life;
 const seconds=Math.ceil(cooldown);
 const empty=reason==='stock'||(reason==='life'&&stock===null);
 const label=reason==='stock'?'耗盡':reason==='life'?'本命已用完':reason==='cooldown'?'冷卻 '+seconds+' 秒':
   reason==='hp_full'?'生命已滿':reason==='shield_full'?'護盾已滿':'就緒';
 return {empty,disabled:reason!==null,remaining,seconds,label};
}
