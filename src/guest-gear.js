// Local practice gear, distinct from permanent, server-verified purchases.
export const GUEST_GEAR_KEY='xtank_practice_gear_v1';
export const GUEST_WEAPONS=[['hurricane','颶風飛彈'],['death_knight','死亡騎士'],['vulcan','火神機炮'],['plasma','電漿炮'],['chemical','化學爆破彈'],['ion_missile','離子導彈'],['mine','接觸地雷'],['flak','高射炮'],['tomahawk','戰斧飛彈']];
export const GUEST_ITEMS=[['repair','修理'],['speed_boost','加速'],['shield_cell','護盾'],['radar_ping','雷達'],['smoke','煙霧'],['team_repair','團隊修復']];
export function normalizePracticeGear(data){
 const weapon=GUEST_WEAPONS.some(([id])=>id===data?.weapon)?data.weapon:'hurricane';
 return {weapon,items:Object.fromEntries(GUEST_ITEMS.map(([id])=>[id,data?.items?.[id]!==false]))};
}
export function readPracticeGear(storage){try{return normalizePracticeGear(JSON.parse(storage.getItem(GUEST_GEAR_KEY)||'null'))}catch{return normalizePracticeGear(null)}}
export function savePracticeGear(storage,data){const g=normalizePracticeGear(data);storage.setItem(GUEST_GEAR_KEY,JSON.stringify(g));return g}
