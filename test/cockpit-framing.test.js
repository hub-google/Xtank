import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTankVisual,animateTankVisual,disposeTankVisual,TANK_VISUALS} from '../src/tank-visuals.js';
import {placeFirstPersonModel} from '../src/cockpit-framing.js';

test('all eight first-person tank models clear the crosshair with real mesh bounds',()=>{
 for(const kind of Object.keys(TANK_VISUALS)){
  const model=placeFirstPersonModel(createTankVisual(kind));
  let bounds=new THREE.Box3().setFromObject(model);
  assert.ok(bounds.max.y<=-.49,kind+' blocks the center sightline: '+bounds.max.y);
  assert.ok(bounds.max.y>-.9,kind+' disappeared below the sightline');
  assert.equal(model.position.z,-1.95);
  assert.equal(model.scale.x,.68,'cockpit model should be small enough to leave the battlefield visible');
  // Hover idle animation can lift the upper chassis but must not obstruct aim.
  animateTankVisual(model,{vx:0,vz:0,cooldown:0,x:0},.05,Math.PI/10);
  bounds=new THREE.Box3().setFromObject(model);
  assert.ok(bounds.max.y<-.20,kind+' hover animation blocks crosshair');
  disposeTankVisual(model);
 }
});

test('cockpit geometry framing does not alter the world model or shared combat statistics',()=>{
 const model=createTankVisual('A');
 const original=new THREE.Box3().setFromObject(model).max.y;
 placeFirstPersonModel(model);
 const framed=new THREE.Box3().setFromObject(model).max.y;
 assert.ok(framed<original);
 assert.ok(model.userData.radar.isGroup,'A radar was lost in cockpit framing');
 disposeTankVisual(model);
});

test('invalid camera bounds are rejected',()=>{
 assert.throws(()=>placeFirstPersonModel(null),TypeError);
 assert.throws(()=>placeFirstPersonModel(new THREE.Group()),/empty tank/);
 assert.throws(()=>placeFirstPersonModel(createTankVisual('X'),{scale:0}),RangeError);
});
