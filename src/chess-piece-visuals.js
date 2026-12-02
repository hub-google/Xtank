import * as THREE from 'three';

// Geometry for individual readable chess silhouettes. Each mesh stays within
// its simulation obstacle's ground footprint; visuals never redefine physics.
// All parts are self-authored Three.js geometry, not copied historical assets.
export function chessPieceType(name){
 if(/king/.test(name))return 'king';
 if(/rook/.test(name))return 'rook';
 if(/bishop/.test(name))return 'bishop';
 if(/pawn/.test(name))return 'pawn';
 throw Error('UNKNOWN_CHESS_PIECE');
}
export function createChessPieceVisual(obstacle){
 const type=chessPieceType(obstacle.name||'');
 const isBox=obstacle.type==='box';
 if(!isBox&&obstacle.type!=='circle')throw Error('INVALID_CHESS_OBSTACLE');
 const x=isBox?(obstacle.x1+obstacle.x2)/2:obstacle.x;
 const z=isBox?(obstacle.z1+obstacle.z2)/2:obstacle.z;
 const radius=isBox?Math.min(obstacle.x2-obstacle.x1,obstacle.z2-obstacle.z1)*.46:obstacle.r*.91;
 const height=obstacle.height;
 if(![x,z,radius,height].every(Number.isFinite)||radius<=0||height<=0)throw Error('INVALID_CHESS_DIMENSIONS');
 const dark=/black|north|east/.test(obstacle.name);
 const root=new THREE.Group();
 root.name='chess-'+type;
 root.position.set(x,0,z);
 root.userData.chessType=type;
 root.userData.collidable=false;
 const enamel=new THREE.MeshPhysicalMaterial({
  color:dark?0x27303b:0xf2e3c4,metalness:dark?.27:.12,
  roughness:dark?.31:.26,clearcoat:.31,clearcoatRoughness:.21
 });
 const trim=new THREE.MeshStandardMaterial({
  color:dark?0x8297a9:0x9b703f,metalness:.68,roughness:.31
 });
 const inset=new THREE.MeshStandardMaterial({
  color:dark?0x111820:0x6e5438,metalness:.26,roughness:.54
 });
 const add=(geometry,material,x=0,y=0,z=0)=>{
  const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);
  part.castShadow=true;part.receiveShadow=true;root.add(part);
  return part;
 };
 const r=radius,h=height;
 // Distinct silhouettes are machined from four independent turned profiles.
 // The original collider envelope is very wide relative to height; use its
 // broad base, but let the recognizable upper piece use its own proportions.
 const neck=Math.min(r*.38,h*.29);
 const base=[[0,0],[r*.72,0],[r*.91,h*.025],[r*.94,h*.065],[r*.91,h*.105],[r*.75,h*.135],[r*.67,h*.16]];
 const profiles={
  pawn:[[r*.49,h*.21],[neck*1.20,h*.29],[neck*.76,h*.48],[neck*.71,h*.60],[neck*1.04,h*.69],[neck*1.15,h*.74],[0,h*.74]],
  bishop:[[r*.51,h*.205],[neck*1.23,h*.27],[neck*.79,h*.44],[neck*.71,h*.62],[neck*1.17,h*.70],[neck*1.24,h*.76],[0,h*.76]],
  rook:[[r*.59,h*.22],[neck*1.50,h*.30],[neck*1.35,h*.65],[neck*1.65,h*.73],[neck*1.68,h*.80],[0,h*.80]],
  king:[[r*.55,h*.22],[neck*1.33,h*.31],[neck*.84,h*.48],[neck*.89,h*.65],[neck*1.42,h*.71],[neck*1.41,h*.77],[0,h*.77]]
 };
 const shape=[...base,...profiles[type]];
 const profile=shape.map(([pr,py])=>new THREE.Vector2(pr,py));
 add(new THREE.LatheGeometry(profile,32),enamel);
 const ring=(y,rr,t=.027)=>{const o=add(new THREE.TorusGeometry(rr,t*r,8,32),trim,0,y,0);o.rotation.x=Math.PI/2;return o;};
 ring(h*.10,r*.84,.022);
 ring(h*.17,r*.62,.018);
 ring(h*.70,neck*(type==='rook'?1.55:1.02),.014);
 if(type==='pawn'){
  // Recognisable pawn head with circular collar.
  ring(h*.74,neck*1.09,.015);
  add(new THREE.SphereGeometry(Math.min(neck*1.12,h*.16),32,24),enamel,0,h*.84,0);
 }else if(type==='bishop'){
  // Pointed mitre, contrasting diagonal seam and orb.
  const cap=add(new THREE.LatheGeometry([[neck*1.12,0],[neck*1.20,h*.05],[neck*.98,h*.14],[neck*.40,h*.22],[0,h*.25]].map(v=>new THREE.Vector2(...v)),40),enamel,0,h*.73,0);
  const slit=add(new THREE.BoxGeometry(neck*.16,h*.15,neck*.11),inset,neck*.17,h*.855,neck*.86);slit.rotation.z=.39;
  add(new THREE.SphereGeometry(Math.min(neck*.17,h*.025),20,12),trim,0,h*.975,0);
 }else if(type==='rook'){
  // Castle tower: upper parapet with eight distinct merlons, not a plain box.
  add(new THREE.CylinderGeometry(neck*1.78,neck*1.66,h*.16,32),enamel,0,h*.82,0);
  ring(h*.90,neck*1.74,.015);
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const m=add(new THREE.BoxGeometry(neck*.67,h*.12,neck*.64),enamel,
    Math.cos(angle)*neck*1.43,h*.94,Math.sin(angle)*neck*1.43);
   m.rotation.y=-angle;
  }
 }else if(type==='king'){
  // Raised imperial crown with a true three-dimensional cross.
  const crown=add(new THREE.CylinderGeometry(neck*1.25,neck*1.49,h*.10,32),enamel,0,h*.79,0);
  ring(h*.84,neck*1.22,.015);
  add(new THREE.BoxGeometry(neck*.32,h*.16,neck*.32),trim,0,h*.92,0);
  add(new THREE.BoxGeometry(neck*1.23,h*.055,neck*.32),trim,0,h*.943,0);
 }
 return root;
}
