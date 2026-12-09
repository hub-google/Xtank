import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WEAPONS} from '../src/simulation.js';
import {createProjectileTrail,updateProjectileTrail,trailStyle,recordTrailPoint} from '../src/projectile-trail.js';
test('visible flying weapons have bounded trails, but hidden, ground and beam weapons never expose trails',()=>{
 for(const [kind,w] of Object.entries(WEAPONS)){
  const t=createProjectileTrail(kind,w);
  if(w.mine||w.beam||w.hidden||kind==='roller'){assert.equal(t,null);continue;}
  assert.ok(t);assert.ok(t.style.duration<=210);assert.ok(t.style.length<=7.5);
  t.mesh.geometry.dispose();t.mesh.material.dispose();
 }
});
test('trail follows real turning positions, is bounded, clears hidden or stale snapshots',()=>{
 const t=createProjectileTrail('hurricane',WEAPONS.hurricane),p=new THREE.Object3D(),c=new THREE.PerspectiveCamera();
 c.position.set(1,4,7);c.updateMatrixWorld();
 for(let i=0;i<20;i++){p.position.set(i*.4,.8,Math.sin(i*.3));updateProjectileTrail(t,p,c,i*10);}
 assert.ok(t.history.length<=9);assert.ok(t.mesh.visible);
 assert.equal(t.mesh.geometry.drawRange.count,(t.history.length-1)*6);
 let length=0;for(let i=1;i<t.history.length;i++)length+=t.history[i].point.distanceTo(t.history[i-1].point);
 assert.ok(length<=t.style.length+1e-6);
 assert.ok(t.history.at(-1).point.equals(p.position));
 p.visible=false;updateProjectileTrail(t,p,c,220);assert.equal(t.history.length,0);assert.equal(t.mesh.visible,false);
 p.visible=true;updateProjectileTrail(t,p,c,240);p.position.x+=100;updateProjectileTrail(t,p,c,260);assert.equal(t.history.length,1);
 t.mesh.geometry.dispose();t.mesh.material.dispose();
});

test('one slow render retains a real path recorded by simulation ticks',()=>{
 const trail=createProjectileTrail('hurricane',WEAPONS.hurricane),p=new THREE.Object3D(),camera=new THREE.PerspectiveCamera(),history=[];
 for(let i=0;i<4;i++)recordTrailPoint(history,trail.style,new THREE.Vector3(i,.84,-i),100+i*20);
 p.position.copy(history.at(-1).point);updateProjectileTrail(trail,p,camera,165,history);
 assert.ok(trail.mesh.visible);assert.ok(trail.history.length>=3);
 assert.ok(trail.history.at(-1).point.equals(p.position));
 trail.mesh.geometry.dispose();trail.mesh.material.dispose();
});

test('far visible trails widen only within the cosmetic cap',()=>{
 const tr=createProjectileTrail('hurricane',WEAPONS.hurricane),p=new THREE.Object3D(),cam=new THREE.PerspectiveCamera();cam.position.set(0,1,200);cam.updateMatrixWorld();
 p.position.set(0,.84,0);updateProjectileTrail(tr,p,cam,1);p.position.x=1;updateProjectileTrail(tr,p,cam,20);
 const pos=tr.mesh.geometry.attributes.position;const width=new THREE.Vector3().fromBufferAttribute(pos,2).distanceTo(new THREE.Vector3().fromBufferAttribute(pos,3))/2;
 assert.ok(width>tr.style.width);assert.ok(width<=.32001);tr.mesh.geometry.dispose();tr.mesh.material.dispose();
});


test('colored trail fades through vertex alpha and its culling sphere contains every live vertex',()=>{
 const t=createProjectileTrail('plasma',WEAPONS.plasma),p=new THREE.Object3D(),cam=new THREE.PerspectiveCamera();
 cam.position.set(0,3,10);cam.lookAt(0,1,0);cam.updateMatrixWorld(true);
 for(let i=0;i<6;i++){p.position.set(i*.5,.84,-i*.3);updateProjectileTrail(t,p,cam,i*12);}
 try{
  assert.equal(t.mesh.material.blending,THREE.NormalBlending);
  assert.equal(t.mesh.frustumCulled,true);
  const {position,color}=t.mesh.geometry.attributes,ball=t.mesh.geometry.boundingSphere;
  assert.equal(color.itemSize,4);assert.ok(t.mesh.visible);
  for(let i=0;i<t.history.length*2;i++){
   assert.ok(new THREE.Vector3().fromBufferAttribute(position,i).distanceTo(ball.center)<=ball.radius+1e-5);
   assert.ok(color.getW(i)>=0&&color.getW(i)<=1);
   if(i>=2)assert.ok(color.getW(i)>=color.getW(i-2));
  }
  assert.ok(color.getW(0)<.1);assert.equal(color.getW(t.history.length*2-1),1);
  p.visible=false;updateProjectileTrail(t,p,cam,100);assert.equal(t.mesh.visible,false);assert.equal(t.mesh.geometry.drawRange.count,0);
 }finally{t.mesh.geometry.dispose();t.mesh.material.dispose();}
});
