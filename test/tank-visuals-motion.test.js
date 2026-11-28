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
