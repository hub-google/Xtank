import * as THREE from 'three';
import {chessBoardTiles} from './map-geometry.js';

// Preserve the exact original tile dimensions, positions, materials and
// per-tile UV quarter turns. Four static instance batches replace 64 meshes.
export function createChessBoardVisual(width,depth,materials){
 const root=new THREE.Group();root.name='chess-board-batched';
 const cells=chessBoardTiles(width,depth),groups=new Map(),temp=new THREE.Matrix4();
 for(const cell of cells){
  const color=(cell.col+cell.row)%2,turn=(cell.col*3+cell.row*5)%4,key=color+':'+turn;
  if(!groups.has(key))groups.set(key,{color,turn,cells:[]});
  groups.get(key).cells.push(cell);
 }
 for(const {color,turn,cells} of groups.values()){
  const size=cells[0].size,geometry=new THREE.BoxGeometry(size-.04,.08,size-.04),uv=geometry.getAttribute('uv');
  for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);for(let k=0;k<turn;k++)[u,v]=[v,1-u];uv.setXY(i,u,v);}
  uv.needsUpdate=true;
  const mesh=new THREE.InstancedMesh(geometry,materials[color],cells.length);
  mesh.name='chess-tile-batch-'+color+'-'+turn;
  mesh.castShadow=false;mesh.receiveShadow=true;
  cells.forEach((cell,i)=>mesh.setMatrixAt(i,temp.makeTranslation(cell.x,.01,cell.z)));
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 }
 return root;
}
