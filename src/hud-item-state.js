// Derive desktop and touch status from the same combat snapshot.
export function hudItemState(tank,itemId){
  if(!itemId)return {empty:true,disabled:true,remaining:null,seconds:0,label:'未裝備'};
  const stock=tank.itemsRemaining?.[itemId];
  const remaining=stock??(itemId==='repair'?tank.repair:itemId==='shield_cell'?tank.shieldCells:null)??null;
  const seconds=Math.ceil(Math.max(0,tank.itemCooldowns?.[itemId]||0));
  const empty=remaining===0;
  const label=empty?'耗盡':seconds>0?'冷卻 '+seconds+' 秒':'就緒';
  return {empty,disabled:empty||seconds>0,remaining,seconds,label};
}
