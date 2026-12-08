// Deterministic grid navigation for stationary arena obstacles. No client-only
// hitboxes or forbidden through-wall paths are introduced.
export function walkableSegment(x0,z0,x1,z1,walkable,sample=.5){
 const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/sample));
 for(let i=1;i<=n;i++){
  const t=i/n;
  if(!walkable(x0+(x1-x0)*t,z0+(z1-z0)*t))return false;
 }
 return true;
}
export function planGroundRoute(start,goal,{width,depth,walkable,step=1.75}){
 if(typeof walkable!=='function'||!Number.isFinite(width)||!Number.isFinite(depth)||width<=0||depth<=0||step<=0)throw Error('INVALID_NAVIGATION_MAP');
 if(!walkable(start.x,start.z)||!walkable(goal.x,goal.z))return [];
 if(walkableSegment(start.x,start.z,goal.x,goal.z,walkable))return [{x:goal.x,z:goal.z}];
 const nx=Math.floor(width/step)+1,nz=Math.floor(depth/step)+1,size=nx*nz;
 const xy=id=>({x:(id%nx)*step,z:Math.floor(id/nx)*step});
 const nearest=(x,z)=>{
  const cx=Math.max(0,Math.min(nx-1,Math.round(x/step))),cz=Math.max(0,Math.min(nz-1,Math.round(z/step)));
  for(let ring=0;ring<=Math.max(nx,nz);ring++){
   let best=-1,bestD=Infinity;
   for(let dz=-ring;dz<=ring;dz++)for(let dx=-ring;dx<=ring;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dz))!==ring)continue;
    const ix=cx+dx,iz=cz+dz;
    if(ix<0||iz<0||ix>=nx||iz>=nz)continue;
    const px=ix*step,pz=iz*step;
    // A grid cell across a thin wall is not a usable connector even if
    // its center is walkable. Attach the exact endpoint by a clear segment.
    if(!walkable(px,pz)||!walkableSegment(x,z,px,pz,walkable))continue;
    const dist=Math.hypot(px-x,pz-z);
    if(dist<bestD){bestD=dist;best=iz*nx+ix;}
   }
   if(best!==-1)return best;
  }
  return -1;
 };
 const from=nearest(start.x,start.z),to=nearest(goal.x,goal.z);
 if(from<0||to<0)return [];
 const prev=new Int32Array(size);prev.fill(-1);
 const queue=new Int32Array(size),moves=[[1,0],[-1,0],[0,1],[0,-1]];
 let head=0,tail=1;queue[0]=from;prev[from]=from;
 while(head<tail&&prev[to]===-1){
  const id=queue[head++],x=id%nx,z=Math.floor(id/nx);
  for(const [dx,dz] of moves){
   const xx=x+dx,zz=z+dz;
   if(xx<0||zz<0||xx>=nx||zz>=nz)continue;
   const next=zz*nx+xx;
   if(prev[next]!==-1)continue;
   const target=xy(next),current=xy(id);
   if(!walkable(target.x,target.z)||!walkableSegment(current.x,current.z,target.x,target.z,walkable))continue;
   prev[next]=id;queue[tail++]=next;
  }
 }
 if(prev[to]===-1)return [];
 const path=[];let node=to;
 while(node!==from){path.push(xy(node));node=prev[node];}
 path.push(xy(from));path.reverse();
 const route=[],origin={x:start.x,z:start.z};
 for(let i=0;i<path.length;){
  let candidate=path.length-1;
  while(candidate>i&&!walkableSegment(origin.x,origin.z,path[candidate].x,path[candidate].z,walkable))candidate--;
  const point=path[candidate];route.push(point);origin.x=point.x;origin.z=point.z;i=candidate+1;
 }
 if(!walkableSegment(origin.x,origin.z,goal.x,goal.z,walkable))return [];
 route.push({x:goal.x,z:goal.z});
 return route;
}
