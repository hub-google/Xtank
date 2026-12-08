// Static broad phase for dense arenas. Exact collision remains in simulation.
// Only immutable arrays are cached; custom/mutable test and game layouts keep
// their original direct scan, so moving obstacles cannot become stale.
const cache=new WeakMap(),CELL=20,EMPTY=Object.freeze([]);
function indexFor(obstacles){
 let index=cache.get(obstacles);if(index)return index;
 index=new Map();
 for(const o of obstacles){
  const x1=o.type==='box'?o.x1:o.x-o.r,z1=o.type==='box'?o.z1:o.z-o.r;
  const x2=o.type==='box'?o.x2:o.x+o.r,z2=o.type==='box'?o.z2:o.z+o.r;
  for(let x=Math.floor(x1/CELL);x<=Math.floor(x2/CELL);x++)
   for(let z=Math.floor(z1/CELL);z<=Math.floor(z2/CELL);z++){
    const key=x+','+z;
    if(!index.has(key))index.set(key,[]);
    index.get(key).push(o);
   }
 }
 cache.set(obstacles,index);return index;
}
export function nearbyObstacles(obstacles,x,z,r){
 if(!Object.isFrozen(obstacles)||obstacles.length<16||!Number.isFinite(r)||r<0)return obstacles;
 const index=indexFor(obstacles),x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),z0=Math.floor((z-r)/CELL),z1=Math.floor((z+r)/CELL);
 if(x0===x1&&z0===z1)return index.get(x0+','+z0)||EMPTY;
 if((x1-x0+1)*(z1-z0+1)>64)return obstacles;
 const found=new Set();
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)
  for(const o of index.get(i+','+j)||EMPTY)found.add(o);
 return found;
}
