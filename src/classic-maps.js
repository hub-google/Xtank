// Independently authored candidate layouts, NOT recovered original assets.
// Real world units: rendering, movement, radar and projectile rules share
// these exact solid obstacle volumes. Every structure is grounded.
const box=(name,x1,z1,x2,z2,height,style)=>Object.freeze({type:'box',name,x1,z1,x2,z2,height,style});
const mirrored=(prefix,entries)=>entries.flatMap(([name,x1,z1,x2,z2,h,style])=>[
 box(prefix+'-'+name,x1,z1,x2,z2,h,style),
 box(prefix+'-'+name+'-opposite',300-x2,300-z2,300-x1,300-z1,h,style)
]);
export const CLASSIC_MAPS=Object.freeze({
 seoul:Object.freeze({name:'韓國京城（復刻候選）',candidate:true,obstacles:Object.freeze(mirrored('seoul',[
  ['palace-west',60,55,110,85,14,'palace'],
  ['palace-east',190,55,240,85,14,'palace'],
  ['side-wall',65,115,82,185,6,'wall'],
  ['court-wall',119,88,181,100,6,'wall'],
  ['pavilion',104,116,130,137,11,'palace']
 ]))}),
 railway:Object.freeze({name:'鐵路迷宮（復刻候選）',candidate:true,obstacles:Object.freeze(mirrored('rail',[
  ['wagon-a',80,55,100,100,8,'wagon'],
  ['wagon-b',80,115,100,140,7,'wagon'],
  ['wagon-c',80,160,100,185,7,'wagon'],
  ['wagon-d',80,200,100,245,8,'wagon'],
  ['station',125,52,175,70,10,'station'],
  ['service',55,142,70,158,6,'station']
 ]))})
});
export const isClassicMap=id=>Object.hasOwn(CLASSIC_MAPS,id);
