import test from 'node:test';
import assert from 'node:assert/strict';
import {createArenaBackdrop} from '../src/world-environment.js';
const themes=['desk','chess','circuit','seoul','railway'];
test('each diorama has a distinct silhouette and uses bounded instanced draw calls',()=>{
 const shapes=[];
 for(const id of themes){
  const group=createArenaBackdrop(id,300,300);
  assert.equal(group.userData.art,'miniature-diorama-v2');
  assert.ok(group.children.length<=75,id+' draw calls');
  assert.ok(group.children.reduce((n,m)=>n+m.count,0)>=25,id+' scenery');
  assert.ok(group.children.some(m=>m.name.includes('sphere')||m.name.includes('curtain')||m.name.includes('roof')),id+' needs curved silhouettes');
  const names=group.children.map(m=>m.name).sort();shapes.push(names.join('|'));
  assert.ok(group.children.every(m=>m.instanceColor&&m.isInstancedMesh));
 }
 assert.equal(new Set(shapes).size,5);
});
test('all four sides have scenery at actual arena scale',()=>{
 for(const id of themes){
  const group=createArenaBackdrop(id,300,300),counts=[0,0,0,0];
  const matrix=new (group.matrix.constructor)();
  for(const mesh of group.children)for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);
   const x=matrix.elements[12],y=matrix.elements[13],z=matrix.elements[14];
   if(y<5)continue;
   if(x<0)counts[0]++;else if(x>300)counts[1]++;
   else if(z<0)counts[2]++;else if(z>300)counts[3]++;
  }
  assert.ok(counts.every(n=>n>=4),id+' missing scenery '+counts);
 }
});
test('desk and chess include fabric and rounded furniture, circuit includes a curved fan, and outdoor maps have curved roofs',()=>{
 const expects={desk:['curtain','round'],chess:['curtain','cylinder'],circuit:['torus','sphere'],seoul:['k-roof','sphere'],railway:['r-roof','cylinder']};
 for(const [id,types] of Object.entries(expects)){
  const group=createArenaBackdrop(id,300,300);
  for(const type of types)assert.ok(group.children.some(m=>m.name.startsWith('scenery-'+type+'-')),id+' '+type);
 }
});
