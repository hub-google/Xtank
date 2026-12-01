import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createTankVisual,animateTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';

const idle={x:0,vx:0,vz:0,cooldown:0};

test('eight tank models have barrel meshes, and only A has a real radar scanner',()=>{
 assert.deepEqual(Object.keys(TANK_VISUALS),['X','D','M','R','H','A','O','S']);
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=createTankVisual(kind);
  assert.equal(model.userData.kind,kind);
  assert.ok(model.userData.barrels.length>0,kind+' lacks barrel geometry');
  assert.equal(model.userData.radar?.isGroup??false,kind==='A',kind+' has incorrect scanner');
  if(kind==='A'){
   assert.equal(model.userData.radar.name,'A-radar-scanner-P');
   assert.ok(model.userData.radar.children.filter(child=>child instanceof THREE.Mesh).length>=3);
  }
  disposeTankVisual(model);
 }
});

test('A scanner rotates in steps while the geometry remains attached to the turret',()=>{
 const model=createTankVisual('A'),radar=model.userData.radar;
 assert.equal(radar.parent,model.userData.turret);
 const start=radar.rotation.y;
 animateTankVisual(model,idle,.25,1);
 assert.ok(Math.abs(radar.rotation.y-start-.6)<1e-10);
 animateTankVisual(model,idle,.125,1.125);
 assert.ok(Math.abs(radar.rotation.y-start-.9)<1e-10);
 disposeTankVisual(model);
});

test('barrel recoil responds to cooldown and resets across all current weapon mounts',()=>{
 for(const kind of ['X','A','D','S']){
  const model=createTankVisual(kind),gun=model.userData.barrels[0],rest=gun.position.z;
  animateTankVisual(model,{...idle,cooldown:.4},.05,0);
  assert.ok(gun.position.z-rest>.09,kind+' had no recoil');
  animateTankVisual(model,idle,.05,.05);
  assert.ok(Math.abs(gun.position.z-rest)<1e-10,kind+' did not reset');
  disposeTankVisual(model);
 }
});

test('gameplay cockpit and garage actually drive the same animator',()=>{
 const garage=fs.readFileSync(new URL('../src/garage-preview.js',import.meta.url),'utf8');
 const game=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.ok(garage.includes('animateTankVisual(displayedTank,idleTankState,'));
 assert.ok(game.includes('animateTankVisual(firstPersonModel,playerTank,dt,'));
});

test('every cannon muzzle assembly recoils together and returns to rest',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=createTankVisual(kind);
  try{
   for(const barrel of model.userData.barrels){
    const parts=[barrel,...barrel.userData.recoilParts];
    const before=parts.map(p=>p.position.z);
    animateTankVisual(model,{...idle,cooldown:.4},.05,1);
    parts.forEach((p,i)=>assert.ok(Math.abs(p.position.z-before[i]-.10)<1e-8,kind));
    animateTankVisual(model,idle,.05,1.05);
    parts.forEach((p,i)=>assert.ok(Math.abs(p.position.z-before[i])<1e-8,kind));
   }
  }finally{disposeTankVisual(model);}
 }
});
test('O fan rotor turns faster when moving and remains mounted on turret',()=>{
 const model=createTankVisual('O');
 try{
  const rotor=model.userData.fanRotor;
  assert.equal(rotor.parent,model.userData.turret);
  animateTankVisual(model,idle,.1,1);
  const rest=rotor.rotation.z;
  animateTankVisual(model,{...idle,vz:-12},.1,1.1);
  assert.ok(rotor.rotation.z-rest>rest);
 }finally{disposeTankVisual(model);}
});
