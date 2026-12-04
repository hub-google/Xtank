import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePracticeGear,readPracticeGear,savePracticeGear,GUEST_ITEMS} from '../src/guest-gear.js';
test('practice defaults are playable and bounded to seven equipped slots among known items',()=>{
 const g=normalizePracticeGear(null);assert.equal(g.weapon,'hurricane');
 assert.equal(Object.keys(g.items).length,11);assert.equal(g.slots.length,7);assert.ok(Object.values(g.items).every(Boolean));
});
test('saved practice gear is applied after a reload',()=>{
 const saved=new Map();const store={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
 const g=savePracticeGear(store,{weapon:'plasma',items:{smoke:false,repair:true}});
 assert.deepEqual(readPracticeGear(store),g);assert.equal(g.items.smoke,false);
});
test('malformed data cannot activate imaginary weapons or items',()=>{
 assert.equal(readPracticeGear({getItem:()=>'{bad'}).weapon,'hurricane');
 const g=normalizePracticeGear({weapon:'imaginary_weapon',items:{nuke:true,repair:false}});
 assert.equal(g.weapon,'hurricane');assert.equal(g.items.repair,false);
 assert.equal(Object.keys(g.items).length,GUEST_ITEMS.length);
});

test('empty shortcut positions survive save/reload without moving slot seven to slot one',()=>{
 const saved=new Map();const store={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
 const gear=savePracticeGear(store,{slots:['',null,'repair','repair','','','shield_cell']});
 assert.deepEqual(gear.slots,[null,null,'repair',null,null,null,'shield_cell']);
 assert.deepEqual(readPracticeGear(store).slots,gear.slots);
});
