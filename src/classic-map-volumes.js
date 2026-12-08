// Authority for classic arena solid geometry, shared by the renderer and rules.
// A stepped roof is a union of grounded, nested rectangular layers. No phantom
// collider fills the space beside the upper eaves. All ground footprints stay
// unchanged, so existing tank navigation, radar and spawn rules are preserved.
const ROOFS=Object.freeze({
 hall:[.31,[1,.83,.65,.46,.29]], gate:[.27,[1,.82,.58,.34]],
 palace:[.24,[1,.80,.57,.34]], station:[.22,[1,.82,.60,.38]],
 locomotive:[.20,[1,.87,.73,.59]], coach:[.18,[1,.87,.73,.59]]
});
const wagonStyles=new Set(['wagon','locomotive','coach','freight']);
export const isRailwayArmor=o=>o.type==='box'&&typeof o.name==='string'&&o.name.startsWith('rail-');
export const hasSteppedRoof=o=>o.type==='box'&&(isRailwayArmor(o)||Object.hasOwn(ROOFS,o.style));
// Cross-section in (short horizontal axis, height), extruded along the
// long axis. Both rendering and projectile collision use this same solid.
export function railwayArmorProfile(o){
 const w=o.x2-o.x1,d=o.z2-o.z1,h=o.height,alongZ=d>=w;
 const half=(alongZ?w:d)/2,length=alongZ?d:w;
 const shoulder=Math.min(1.55,h*.28),top=half*(o.style==='station'?.46:o.style==='freight'?.68:.34);
 return {alongZ,length,points:[[-half,0],[half,0],[half,shoulder],[top,h],[-top,h],[-half,shoulder]]};
}
function polygonDistanceSquared(x,y,points){
 let inside=false,nearest=Infinity;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[j],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  nearest=Math.min(nearest,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside?0:nearest;
}
export function intersectsRailwayArmor(o,x,y,z,r){
 const p=railwayArmorProfile(o),dx=x-(o.x1+o.x2)/2,dz=z-(o.z1+o.z2)/2;
 const cross=p.alongZ?dx:dz,along=p.alongZ?dz:dx;
 return polygonDistanceSquared(cross,y,p.points)+Math.max(0,Math.abs(along)-p.length/2)**2<(r+.06)**2;
}
export function classicSolidLayers(o){
 const w=o.x2-o.x1,d=o.z2-o.z1,h=o.height,cx=(o.x1+o.x2)/2,cz=(o.z1+o.z2)/2;
 const base=h*(o.style==='hall'?.23:o.style==='gate'?.27:wagonStyles.has(o.style)?.22:.17);
 const spec=hasSteppedRoof(o)?ROOFS[o.style]:[.14,[1]];
 const roof=h*spec[0],wallTop=h-roof;
 const layers=[{kind:'base',w,d,y0:0,y1:base},{kind:'body',w,d,y0:base,y1:wallTop}];
 // Subdivide each sloping roof course to remove the chunky five-step silhouette.
 // Renderer and projectile collision continue to consume the very same volumes.
 const coarse=spec[1],scales=coarse.length===1?coarse:coarse.flatMap((s,i)=>{
  const next=coarse[Math.min(i+1,coarse.length-1)];
  return [s,s+(next-s)/3,s+2*(next-s)/3];
 });
 scales.forEach((scale,i)=>{
  // Roof tiers taper in both axes; longitudinal ridge remains recognisable.
  const longitudinal=w>=d;
  const longScale=.65+.35*scale;
  layers.push({kind:'roof',w:w*(longitudinal?longScale:scale),d:d*(longitudinal?scale:longScale),y0:wallTop+i*roof/scales.length,y1:wallTop+(i+1)*roof/scales.length});
 });
 return layers.map(v=>({...v,x1:cx-v.w/2,x2:cx+v.w/2,z1:cz-v.d/2,z2:cz+v.d/2}));
}
const nearest=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function intersectsClassicRoof(o,x,y,z,r){
 if(!hasSteppedRoof(o))return false;
 if(isRailwayArmor(o))return intersectsRailwayArmor(o,x,y,z,r);
 const rr=r+.06;
 if(x<o.x1-rr||x>o.x2+rr||z<o.z1-rr||z>o.z2+rr||y>o.height+rr||y< -rr)return false;
 return classicSolidLayers(o).some(v=>{
  const dx=x-nearest(x,v.x1,v.x2),dy=y-nearest(y,v.y0,v.y1),dz=z-nearest(z,v.z1,v.z2);
  return dx*dx+dy*dy+dz*dz<rr*rr;
 });
}
