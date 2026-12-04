'use strict';
// Standalone browser audio acceptance; instrumentation observes real WebAudio
// scheduling and engine events, rather than inventing or injecting gameplay.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {createHost}=require('../server/host.cjs');
const port=process.env.XTANK_QA_PORT||'4206';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

(async()=>{
 let browser,server,lan;
 const errors=[];
 try{
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===65)throw Error('Build web before running this check');await delay(200);}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  async function watchAbility(page,own,expectedId=null){
   await page.evaluate(({own,expectedId})=>{
    const audio=window.xtankAudio,originalEvent=audio.event,originalPlay=audio.play,originalOsc=audio.ctx.createOscillator.bind(audio.ctx);
    window.qaAbilityAudio=[];
    let capture=null;
    audio.ctx.createOscillator=function(){
     const osc=originalOsc();
     if(capture){
      const start=osc.start.bind(osc);
      osc.start=function(...args){capture.waveforms.push(osc.type);return start(...args);};
     }
     return osc;
    };
    audio.play=function(...args){if(capture)capture.envelopes.push(args);return originalPlay.apply(this,args);};
    audio.event=function(event,...args){
     if(event.type!=='ability'||(event.id==='player')!==own||(expectedId!==null&&event.id!==expectedId))return originalEvent.call(this,event,...args);
     const receipt={waveforms:[],envelopes:[],masterVolume:this.volume,hpAtEvent:own?window.xtankDiagnostics().match.tanks[0].hp:null};
     capture=receipt;
     try{return originalEvent.call(this,event,...args);}
     finally{capture=null;window.qaAbilityAudio.push(receipt);}
    };
   },{own,expectedId});
  }
  async function recordAbility(kind,{mobile=false,mute=false}={}){
   const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1366,height:768}});
   page.on('pageerror',error=>errors.push(kind+': '+error.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.selectOption('#graphicsQuality','low');
   await page.selectOption('#roomCapacity','2');
   await page.selectOption('#tankSelect',kind);
   if(mute)await page.locator('#masterVolume').press('Home');
   if(mobile)await page.locator('#startButton').tap();
   else await page.locator('#startButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.35&&window.xtankAudio?.ctx?.state==='running');
   await watchAbility(page,true);
   const before=await page.evaluate(()=>window.xtankDiagnostics().match.tanks[0].hp);
   if(mobile)await page.locator('[data-touch="ability"]').tap();
   else await page.keyboard.press('e');
   await page.waitForFunction(()=>window.qaAbilityAudio.length>0&&window.xtankDiagnostics().events.some(e=>e.type==='ability'&&e.id==='player'));
   const result=await page.evaluate(()=>{
    const d=window.xtankDiagnostics(),p=d.match.tanks[0];
    return {hp:p.hp,kind:p.kind,cooldown:p.abilityCooldown,active:p.abilityTime,audio:window.qaAbilityAudio[0]};
   });
   assert.equal(result.kind,kind);
   assert.equal(before-result.audio.hpAtEvent,12,'ordinary skill activation has unchanged upfront HP cost');
   assert.ok(Math.abs(result.audio.hpAtEvent-result.hp-2*(6-result.active))<1e-6,'unchanged ongoing ability drain accounts for frames after activation');
   assert.ok(result.cooldown>19&&result.active>5);
   if(mute){
    assert.equal(result.audio.masterVolume,0);
    assert.deepEqual(result.audio.waveforms,[],'muted user receives no scheduled oscillator');
   }else{
    assert.equal(result.audio.waveforms.length,1);
    assert.ok(result.audio.envelopes[0][3]<=.15,'peak envelope no louder than the prior cue');
   }
   await page.close();
   return result.audio;
  }
  const profiles=[];
  for(const kind of ['X','M','R','A','S'])profiles.push({kind,...await recordAbility(kind)});
  console.log('KEYBOARD SKILL AUDIO',JSON.stringify(profiles));
  assert.equal(new Set(profiles.map(({waveforms,envelopes})=>JSON.stringify([waveforms,envelopes]))).size,5,'the five distinct abilities must not share one cue');
  const muted=await recordAbility('A',{mobile:true,mute:true});
  assert.equal(muted.waveforms.length,0);
  lan=await createHost({host:'127.0.0.1',port:0});
  async function lanPage(kind,name){
   const page=await browser.newPage({viewport:{width:1366,height:768}});
   page.on('pageerror',error=>errors.push(name+': '+error.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.selectOption('#graphicsQuality','low');
   await page.selectOption('#roomCapacity','4');
   await page.selectOption('#modeSelect','TDM');
   await page.selectOption('#tankSelect',kind);
   await page.locator('#playerName').fill(name);
   await page.locator('#advancedNetworkSetup summary').click();
   await page.locator('#serverAddress').fill('ws://127.0.0.1:'+lan.port);
   return page;
  }
  const observer=await lanPage('X','Observer');
  await observer.locator('#makeRoomButton').click();
  await observer.waitForFunction(()=>document.querySelector('#roomCode').value.length===6);
  const emitter=await lanPage('A','Radar user');
  await emitter.locator('#roomCode').fill(await observer.locator('#roomCode').inputValue());
  await emitter.locator('#joinRoomButton').click();
  await emitter.locator('#teamChoose').selectOption('0');
  await observer.waitForFunction(()=>document.querySelector('#roomPeople').textContent.includes('Radar user [第1隊]'));
  await observer.locator('#startNetworkButton').click();
  for(const page of [observer,emitter])await page.waitForFunction(()=>window.xtankDiagnostics()?.online&&window.xtankDiagnostics().match?.tick>.35&&window.xtankAudio?.ctx?.state==='running');
  const emitterSlot=await emitter.evaluate(()=>window.xtankDiagnostics().networkSlot);
  await watchAbility(observer,false,emitterSlot==='player'?'remote-host':emitterSlot);
  await watchAbility(emitter,true);
  await emitter.keyboard.press('e');
  for(const page of [observer,emitter])await page.waitForFunction(()=>window.qaAbilityAudio.length>0);
  const local=await emitter.evaluate(()=>window.qaAbilityAudio[0]);
  const remote=await observer.evaluate(()=>window.qaAbilityAudio[0]);
  assert.deepEqual(remote.waveforms,local.waveforms,'real network recipient selects the emitter tank skill cue');
  assert.deepEqual(remote.envelopes[0].slice(0,3),local.envelopes[0].slice(0,3));
  assert.ok(remote.envelopes[0][3]>0&&remote.envelopes[0][3]<local.envelopes[0][3],'remote mixing still attenuates');
  console.log('PASS real localhost authority forwards a radar event and recipient plays the same attenuated radar cue');

  const {battleAudio:fallbackAudio}=await import('../src/audio.js');
  const fallback=[];
  fallbackAudio.play=(...parameters)=>fallback.push(parameters);
  fallbackAudio.event({type:'ability'},true,1,'unknown');
  assert.deepEqual(fallback,[[310,950,.25,.15,'triangle']],'unknown ability keeps precisely the previous cue');
  assert.deepEqual(errors,[]);
  console.log('PASS five normal keyboard ability actions schedule different waveforms/envelopes and muted touch still activates without playing audio');
 }finally{
  if(browser)await browser.close();
  if(server)server.kill('SIGTERM');
  if(lan)await lan.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
