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
 railway:Object.freeze({name:'鐵路迷宮',obstacles:Object.freeze([
  ...mirrored('rail',[
   // Staggered rail-yard baffles: five outer blocks, four rolling-stock
   // blocks and four inner blocks per half. No continuous sealed wall.
   // All parallel lanes and end gaps are at least 12 world units wide.
   ['outer-north',52,14,66,45,8,'freight'],
   ['outer-upper',52,63,66,98,10,'station'],
   ['outer-middle',52,116,66,151,8,'wagon'],
   ['outer-lower',52,169,66,204,9,'coach'],
   ['outer-south',52,222,66,266,10,'freight'],
   ['locomotive',84,32,100,76,11,'locomotive'],
   ['boxcar',84,98,100,146,8,'wagon'],
   ['passenger-coach',84,168,100,212,9,'coach'],
   ['freight-car',84,234,100,282,8,'freight'],
   ['inner-north',120,18,136,56,9,'station'],
   ['inner-upper',120,92,136,126,10,'locomotive'],
   ['inner-lower',120,174,136,208,8,'freight'],
   ['inner-south',120,244,136,282,9,'coach'],
   // Cross-yard islands break the long north/south sightline. The two
   // side baffles preserve all existing team and free-for-all spawn points.
   ['cross-yard',114,68,186,80,8,'station'],
   ['side-switch-north',12,76,40,82,6,'freight'],
   ['side-switch-middle',12,132,40,138,6,'wagon']
  ]),
  box('rail-central-island',144,138,156,162,7,'station')
 ])})
});
export const isClassicMap=id=>Object.hasOwn(CLASSIC_MAPS,id);
