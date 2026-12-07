import * as THREE from 'three';
import {renderLegacySolid} from './legacy-map-render.js';
export function chessPieceType(name){
 if(/king/.test(name))return 'king';
 if(/rook/.test(name))return 'rook';
 if(/bishop/.test(name))return 'bishop';
 if(/pawn/.test(name))return 'pawn';
 throw Error('UNKNOWN_CHESS_PIECE');
}

export function createChessPieceVisual(o){
 const type=chessPieceType(o.name||'');
 if(o.type!=='box'&&o.type!=='circle')throw Error('INVALID_CHESS_OBSTACLE');
 const x=o.type==='box'?(o.x1+o.x2)/2:o.x,z=o.type==='box'?(o.z1+o.z2)/2:o.z;
 if(![x,z,o.height].every(Number.isFinite)||o.height<=0)throw Error('INVALID_CHESS_DIMENSIONS');
 const dark=/black|north|east/.test(o.name);
 const root=new THREE.Group();root.name='chess-'+type;root.position.set(x,0,z);root.userData.chessType=type;
 const enamel=new THREE.MeshPhysicalMaterial({color:dark?0x27303b:0xf2e3c4,metalness:dark?.27:.12,roughness:dark?.31:.26,clearcoat:.31,clearcoatRoughness:.21});
 const trim=new THREE.MeshStandardMaterial({color:dark?0x8297a9:0x9b703f,metalness:.68,roughness:.31});
 return renderLegacySolid(root,o,{base:enamel,body:enamel,trim});
}
