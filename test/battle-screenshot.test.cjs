const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {captureBattleScreenshot}=require('../scripts/battle-screenshot.cjs');

function testPage({fail=false}={}) {
  let seq=0, frames=0, saved;
  const pending=new Map();
  function request(cb){const id=++seq;pending.set(id,cb);return id;}
  function cancel(id){pending.delete(id);}
  const window={requestAnimationFrame:request,cancelAnimationFrame:cancel};
  const tick=()=>{
    const queue=[...pending.entries()];
    for(const [id,cb] of queue)if(pending.delete(id))cb(frames*16);
  };
  const animate=()=>{frames++;window.requestAnimationFrame(animate);};
  request(animate);
  return {
    page:{
      async evaluateHandle(fn){
        const result=vm.runInNewContext('('+fn.toString()+')()', {window,setTimeout,clearTimeout});
        tick();
        const resume=await result;
        return {evaluate:fn=>fn(resume),dispose:()=>{}};
      },
      async screenshot(options){
        assert.equal(frames,1,'already queued frame drained before capture');
        tick();
        assert.equal(frames,1,'no new WebGL frames get scheduled during capture');
        assert.equal(pending.size,0);
        saved=options;
        if(fail)throw Error('capture failed');
        return Buffer.from('viewport');
      },
    },
    assertRestored(){
      assert.equal(saved.path,'real.png');
      assert.equal(window.requestAnimationFrame,request);
      assert.equal(window.cancelAnimationFrame,cancel);
      assert.equal(pending.size,1);
      tick();
      assert.equal(frames,2,'game loop resumed after capture');
    },
  };
}

test('captures an actual pending viewport frame without ongoing animation submissions',async()=>{
  const {page,assertRestored}=testPage();
  assert.equal((await captureBattleScreenshot(page,{path:'real.png'})).toString(),'viewport');
  assertRestored();
});

test('resumes battle animation even when Chromium rejects the screenshot',async()=>{
  const {page,assertRestored}=testPage({fail:true});
  await assert.rejects(captureBattleScreenshot(page,{path:'real.png'}),/capture failed/);
  assertRestored();
});
