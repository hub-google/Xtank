import * as THREE from 'three';
import {renderLegacySolid} from './legacy-map-render.js';
import {applyMapFinish} from './map-materials.js';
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
 const dark=/north-rook|black-bishop|pawn-east/.test(o.name);
 const color=o.name==='black-king'?0x856137:dark?0x1c354d:0xe7e2cf;
 const root=new THREE.Group();root.name='chess-'+type;root.position.set(x,0,z);root.userData.chessType=type;
 const stone=applyMapFinish(new THREE.MeshStandardMaterial({color,metalness:0,roughness:.64}),'marble',{repeatX:2,repeatY:3,bump:.032});
 // A darker polished plinth and subtly contrasting turned collar separate
 // the existing physical profiles, without adding solid or decorative meshes.
 const base=stone.clone();base.color.multiplyScalar(.79);base.roughness=.56;
 const trim=stone.clone();trim.color.multiplyScalar(.91);trim.roughness=.48;trim.bumpScale=.018;
 return renderLegacySolid(root,o,{base,body:stone,trim});
}
