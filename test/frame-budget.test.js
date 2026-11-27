import test from 'node:test';
import assert from 'node:assert/strict';
import {frameBudget} from '../src/frame-budget.js';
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
