// Shared simulation/HUD limits. Stock belongs to the round; repair and shield
// allowances belong to the current life. A stock map is authoritative even
// when it has no entry for a particular item.
export function itemAvailability(tank,itemId){
 const stock=tank.itemsRemaining?(tank.itemsRemaining[itemId]||0):null;
 const life=itemId==='repair'?(tank.repair??null):itemId==='shield_cell'?(tank.shieldCells??null):null;
 const cooldown=Math.max(0,tank.itemCooldowns?.[itemId]||0);
 const reason=stock!==null&&stock<=0?'stock':life!==null&&life<=0?'life':cooldown>0?'cooldown':null;
 return {stock,life,cooldown,reason};
}
