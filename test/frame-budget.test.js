import test from 'node:test';
import assert from 'node:assert/strict';
import {frameBudget,renderCadenceMs} from '../src/frame-budget.js';
test('normal foreground at 60 Hz yields one tick per frame',()=>{
 let remainder=0,total=0;
 for(let i=0;i<3600;i++){const b=frameBudget(1/60,remainder);remainder=b.remainder;total+=b.steps;}
 assert.equal(total,3600);assert.ok(remainder<1e-10);
});
test('slow and suspended frames never generate more than six ticks',()=>{
 assert.equal(frameBudget(.12,0).steps,6);
 assert.equal(frameBudget(.6,0).steps,6);
 assert.equal(frameBudget(60,0).steps,6);
 assert.ok(frameBudget(60,0).skipped>59.8);
});
test('remainder cannot accumulate unbounded work debt',()=>{
 let remainder=0;
 for(let i=0;i<500;i++){const b=frameBudget(.4,remainder);assert.ok(b.steps<=6);remainder=b.remainder;}
 assert.ok(remainder<1/60);
});
test('invalid elapsed and parameters cannot emit unexpected input',()=>{
 assert.equal(frameBudget(-100,0).steps,0);
 assert.equal(frameBudget(NaN,0).steps,0);
 assert.equal(frameBudget(Infinity,0).steps,0);
 assert.throws(()=>frameBudget(1,0,{frequency:0}));
});

test('browser clock keeps match time at 20 Hz when software rendering runs at 5 FPS',()=>{
 let remainder=0,steps=0,elapsed=0;
 for(let i=0;i<300;i++){
  const budget=frameBudget(.2,remainder,{frequency:20,maxSteps:6});
  steps+=budget.steps;remainder=budget.remainder;elapsed+=.2;
 }
 assert.equal(steps,1200);
 assert.ok(Math.abs(steps/20-elapsed)<1e-8);
});
test('browser clock preserves fixed time at 12 FPS with mixed inter-frame steps',()=>{
 let remainder=0,steps=0;
 for(let i=0;i<120;i++){
  const budget=frameBudget(1/12,remainder,{frequency:20,maxSteps:6});
  steps+=budget.steps;remainder=budget.remainder;
 }
 assert.equal(steps,200);
 assert.ok(remainder<.05);
});
test('20 Hz browser clock caps long wake-up after suspension',()=>{
 const result=frameBudget(300,0,{frequency:20,maxSteps:6});
 assert.equal(result.steps,6);
 assert.ok(result.skipped>299);
});

test('adaptive redraw throttles only slow/software GPUs, never the fixed 20 Hz simulation',()=>{
 assert.equal(renderCadenceMs({softwareGPU:false,qualityReduced:false,renderFrameLagMs:600}),0);
 assert.equal(renderCadenceMs({softwareGPU:true,renderFrameLagMs:16}),48);
 assert.equal(renderCadenceMs({qualityReduced:true,renderFrameLagMs:200}),500);
 assert.equal(renderCadenceMs({softwareGPU:true,renderFrameLagMs:10000}),950);
 assert.equal(renderCadenceMs({qualityReduced:true,renderFrameLagMs:NaN}),0);
 assert.equal(renderCadenceMs({qualityReduced:true,renderFrameLagMs:16}),0);
 assert.equal(renderCadenceMs({qualityReduced:true,renderFrameLagMs:33}),0);
 const tick=frameBudget(.2,0,{frequency:20,maxSteps:6});
 assert.equal(tick.steps,4,'render throttling must not change authoritative physics steps');
});
