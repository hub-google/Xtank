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
 const shape=[
  [r*.72,0],[r*.91,h*.02],[r*.94,h*.065],
  [r*.91,h*.105],[r*.75,h*.135],[r*.67,h*.16],
  [r*.47,h*.225],[r*.40,h*.34],[r*.37,h*.48],
  [r*.37,h*.63],[r*.43,h*.68],[r*.43,h*.72],
  [r*.31,h*.75],[r*.31,h*.78],[0,h*.78]
 ];
 const profile=shape.map(([pr,py])=>new THREE.Vector2(pr,py));
 add(new THREE.LatheGeometry(profile,32),enamel);
 const ring=(y,rr,t=.027)=>{const o=add(new THREE.TorusGeometry(rr,t*r,8,32),trim,0,y,0);o.rotation.x=Math.PI/2;return o;};
 ring(h*.10,r*.84,.022);
 ring(h*.68,r*.40,.025);
 if(type==='pawn'){
  // Recognisable pawn head with circular collar.
  ring(h*.76,r*.31,.036);
  add(new THREE.SphereGeometry(r*.29,20,14),enamel,0,h*.79,0);
 }else if(type==='bishop'){
  // Pointed mitre, contrasting diagonal seam and orb.
  const cap=add(new THREE.ConeGeometry(r*.39,h*.26,24,1),enamel,0,h*.84,0);
  cap.rotation.z=.07;
  const slit=add(new THREE.BoxGeometry(r*.065,h*.23,r*.10),inset,r*.07,h*.82,r*.29);
  slit.rotation.z=.39;
  add(new THREE.SphereGeometry(r*.095,14,10),trim,0,h*.985,0);
 }else if(type==='rook'){
  // Castle tower: upper parapet with eight distinct merlons, not a plain box.
  add(new THREE.CylinderGeometry(r*.53,r*.50,h*.19,16),enamel,0,h*.83,0);
  ring(h*.91,r*.52,.044);
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const m=add(new THREE.BoxGeometry(r*.29,h*.15,r*.28),enamel,
    Math.cos(angle)*r*.41,h*.96,Math.sin(angle)*r*.41);
   m.rotation.y=-angle;
  }
 }else if(type==='king'){
  // Raised imperial crown with a true three-dimensional cross.
  add(new THREE.SphereGeometry(r*.43,22,14),enamel,0,h*.84,0);
  ring(h*.84,r*.43,.04);
  add(new THREE.BoxGeometry(r*.13,h*.23,r*.13),trim,0,h*.93,0);
  add(new THREE.BoxGeometry(r*.43,h*.075,r*.13),trim,0,h*.95,0);
 }
 return root;
}
