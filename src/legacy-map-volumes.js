import {ceramicDimensions} from './desk-props.js';
// Shared, closed volumes for recognisable legacy arena objects.
// Ground pedestals cover the original tank footprint through hull height.
// Above the pedestal, only the actual profile/box volumes block artillery.
const profile=(role,points)=>({type:'profile',role,points});
const box=(role,x,y,z,w,h,d)=>({type:'box',role,x,y,z,w,h,d});
const round=(role,y0,y1,r)=>profile(role,[[0,y0],[r,y0],[r,y1],[0,y1]]);
const cone=(role,y0,y1,r0,r1)=>profile(role,[[0,y0],[r0,y0],[r1,y1],[0,y1]]);
const ball=(role,y,r)=>profile(role,Array.from({length:25},(_,i)=>[r*Math.sin(Math.PI*i/24),y-r*Math.cos(Math.PI*i/24)]));
export function legacyShape(o){
 if(o.type==='box'&&/pencil$/.test(o.name||''))return 'pencil';
 if(o.type==='box'&&/^(main-chip|chip-sw|chip-ne)$/.test(o.name||''))return 'chip';
 if(o.type==='circle'&&/^(left-cup|right-cup)$/.test(o.name||''))return 'cup';
 if(o.type==='circle'&&o.name==='lamp')return 'lamp';
 if(o.type==='circle'&&/^capacitor-/.test(o.name||''))return 'capacitor';
 if(o.type==='circle'&&/^(black-king|white-bishop-west|black-bishop-east|pawn-west|pawn-east)$/.test(o.name||''))return o.name.includes('king')?'king':o.name.includes('bishop')?'bishop':'pawn';
 if(o.type==='box'&&/^(north-rook|south-rook)$/.test(o.name||''))return 'rook';
 return null;
}
const cache=new WeakMap();
export function legacySolidParts(o){
 const type=legacyShape(o);if(!type)return [];
 if(cache.has(o))return cache.get(o);
 const h=o.height,base=Math.min(1.55,h*.48),r=o.type==='circle'?o.r:Math.min(o.x2-o.x1,o.z2-o.z1)*.46;
 let parts=[];
 if(type==='pencil'){
  const w=o.x2-o.x1,d=o.z2-o.z1;
  // Contiguous coloured sections, with real shallow bevel steps above the
  // full-width ground footprint. No invisible tip or corner extension.
  const sections=[[-.5,-.41,'wood'],[-.41,.28,'body'],[.28,.39,'metal'],[.39,.5,'rubber']];
  for(const [a,b,role] of sections)for(const [y0,y1,scale] of [[0,.72,1],[.72,.88,.91],[.88,1,.76]]){
   parts.push(box(role,w*(a+b)/2,h*(y0+y1)/2,0,w*(b-a),h*(y1-y0),d*scale));
  }
 }else if(type==='chip'){
  const w=o.x2-o.x1,d=o.z2-o.z1,foot=Math.max(1.55,h*.32);
  parts=[box('base',0,foot/2,0,w,foot,d),box('body',0,(foot+h*.90)/2,0,w*.86,h*.90-foot,d*.86),box('metal',0,h*.95,0,w*.73,h*.10,d*.73)];
 }else if(type==='cup'){
  const dim=ceramicDimensions(r,h),t=dim.thickness,fill=h*.84;
  // Filled cup plus the actual open ceramic rim. The coffee is not a
  // ghost cylinder extending all the way to the lip.
  parts=[round('coffee',0,fill+.035,r-t),profile('ceramic',[[r-t,0],[r,0],[r,h],[r-t,h]])];
 }else if(type==='lamp'){
  parts=[profile('base',[[0,0],[r,0],[r,base],[r*.90,base+.08],[r*.70,base+.14],[0,base+.14]]),
   round('trim',base+.10,base+.23,r*.69),cone('trim',base+.14,h*.69,r*.095,r*.07),
   profile('shade',[[0,h*.48],[r*.57,h*.48],[r*.55,h*.53],[r*.48,h*.69],[r*.33,h*.86],[r*.15,h*.96],[r*.075,h],[0,h]]),
   round('trim',h*.48,h*.51,r*.57),
   ball('light',h*.49,Math.min(r*.07,h*.06))];
 }else if(type==='capacitor'){
  const y=Math.max(base,h*.77);
  parts=[profile('body',[[0,0],[r,0],[r,y],[r*.96,h*.91],[0,h*.91]]),
   profile('metal',[[0,h*.90],[r*.96,h*.90],[r*.96,h*.965],[r*.87,h],[0,h]]),
   round('trim',h*.06,h*.09,r),box('trim',0,h-.009,0,r*1.30,.018,r*.035),box('trim',0,h-.009,0,r*.035,.018,r*1.30)];
 }else{
  const neck=Math.min(r*.38,h*.29);
  // A rook has a true rectangular pedestal matching the original box;
  // the other chess pieces have circular bases matching their old radius.
  parts.push(o.type==='box'?box('base',0,base/2,0,o.x2-o.x1,base,o.z2-o.z1):round('base',0,base,r));
  const start=base,top=h*(type==='rook'?.78:type==='king'?.80:type==='bishop'?.73:.70);
  const Y=f=>start+(top-start)*f;
  // Turned stone pedestal: rounded foot moulding, concave waist, broad collar.
  // Densify curved sections, without exceeding the original ground footprint.
  const outline=[[0,start],[r*.96,start],[r*.96,Y(.035)],[r*.89,Y(.065)],[r*.86,Y(.10)],[r*.89,Y(.14)],[r*.81,Y(.18)],[r*.72,Y(.22)],[r*.63,Y(.27)],[r*.55,Y(.33)],[neck*1.25,Y(.40)],[neck*1.06,Y(.47)],[neck*.96,Y(.54)],[neck*.95,Y(.62)],[neck*1.01,Y(.70)],[neck*1.14,Y(.78)],[neck*1.31,Y(.85)],[neck*1.46,Y(.88)],[neck*1.48,Y(.92)],[neck*1.38,Y(.96)],[neck*1.36,top],[0,top]];
  if(type==='rook'){for(let i=8;i<outline.length-3;i++)outline[i][0]=Math.max(outline[i][0],neck*1.40);}
  parts.push(profile('body',outline));
  parts.push(round('trim',start,start+Math.min(.18,h*.02),r*.96),round('trim',Y(.88),Y(.915),neck*1.48));
  if(type==='pawn'){
   const radius=Math.min(neck*1.15,h*.15);parts.push(ball('body',h-radius,radius),round('trim',top-.025,top+.025,neck*1.32));
  }else if(type==='bishop'){
   parts.push(profile('body',[[0,top],[neck*1.25,top],[neck*1.20,h*.79],[neck*.98,h*.88],[neck*.38,h*.96],[0,h*.985]]),ball('trim',h*.975,h*.025));
  }else if(type==='rook'){
   parts.push(cone('body',h*.74,h*.88,neck*1.66,neck*1.78));
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;parts.push(box('body',Math.cos(a)*neck*1.35,h*.94,Math.sin(a)*neck*1.35,neck*.61,h*.12,neck*.61));
   }
  }else{
   parts.push(cone('body',h*.74,h*.86,neck*1.49,neck*1.25),box('trim',0,h*.91,0,neck*.32,h*.18,neck*.32),box('trim',0,h*.943,0,neck*1.23,h*.055,neck*.32));
  }
 }
 cache.set(o,parts);return parts;
}
const nearest=(v,a,b)=>Math.max(a,Math.min(b,v));
function polygonDistance2(x,y,points){
 let inside=false,best=Infinity;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[j],[c,d]=points[i],u=c-a,v=d-b;
  const t=nearest(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1);
  best=Math.min(best,(x-a-t*u)**2+(y-b-t*v)**2);
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside?0:best;
}
export function intersectsLegacySolid(o,x,y,z,radius){
 const rr=radius+.06,cx=o.type==='box'?(o.x1+o.x2)/2:o.x,cz=o.type==='box'?(o.z1+o.z2)/2:o.z;
 const dx=x-cx,dz=z-cz,rx=o.type==='box'?(o.x2-o.x1)/2:o.r,rz=o.type==='box'?(o.z2-o.z1)/2:o.r;
 if(Math.abs(dx)>rx+rr||Math.abs(dz)>rz+rr||y>o.height+rr||y< -rr)return false;
 return legacySolidParts(o).some(p=>{
  if(p.type==='profile')return polygonDistance2(Math.hypot(dx,dz),y,p.points)<rr*rr;
  return (dx-nearest(dx,p.x-p.w/2,p.x+p.w/2))**2+(y-nearest(y,p.y-p.h/2,p.y+p.h/2))**2+(dz-nearest(dz,p.z-p.d/2,p.z+p.d/2))**2<rr*rr;
 });
}
