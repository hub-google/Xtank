// Playable classic-themed arenas; layouts independently authored, not recovered original assets.
// Real world units: rendering, movement, radar and projectile rules share
// these exact solid obstacle volumes. Every structure is grounded.
const box=(name,x1,z1,x2,z2,height,style)=>Object.freeze({type:'box',name,x1,z1,x2,z2,height,style});
const mirrored=(prefix,entries)=>entries.flatMap(([name,x1,z1,x2,z2,h,style])=>[
 box(prefix+'-'+name,x1,z1,x2,z2,h,style),
 box(prefix+'-'+name+'-opposite',300-x2,300-z2,300-x1,300-z1,h,style)
]);
export const CLASSIC_MAPS=Object.freeze({
 seoul:Object.freeze({name:'韓國京城',obstacles:Object.freeze(mirrored('seoul',[
  // Gyeongbokgung-inspired ceremonial axis: main hall, gate wings,
  // courtyard enclosure and pavilion. Opposite side is rotated for fairness.
  ['geunjeong-main-hall',119,52,181,81,22,'hall'],
  ['gwanghwamun-west-wing',70,88,106,106,12,'gate'],
  ['gwanghwamun-east-wing',194,88,230,106,12,'gate'],
  ['courtyard-wall',64,120,76,185,6,'wall'],
  ['side-pavilion',98,118,120,137,11,'palace']
 ]))}),
 railway:Object.freeze({name:'鐵路迷宮',obstacles:Object.freeze(mirrored('rail',[
  // Standing rolling stock with deliberate walkable gaps between cars.
  ['locomotive',80,55,100,96,11,'locomotive'],
  ['boxcar',80,113,100,142,8,'wagon'],
  ['passenger-coach',80,159,100,188,9,'coach'],
  ['freight-car',80,205,100,245,8,'freight'],
  ['station',125,52,175,70,10,'station'],
  ['service',55,142,70,158,6,'station']
 ]))})
});
export const isClassicMap=id=>Object.hasOwn(CLASSIC_MAPS,id);
