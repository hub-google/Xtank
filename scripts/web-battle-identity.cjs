'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {withParkedBattleFrame}=require('./battle-screenshot.cjs');
const out='battle-identity-results';fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
const manifest={source:process.env.GITHUB_SHA||null,captures:[],errors:[]};
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
(async()=>{let browser;
 try{
  for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break}catch{}if(i===79)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,250));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>manifest.errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
  await page.selectOption('#graphicsQuality','low');await page.selectOption('#tankSelect','X');
  await page.selectOption('#roomCapacity','8');await page.selectOption('#mapSelect','desk');await page.selectOption('#modeSelect','TDM');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.2,null,{timeout:90000});
  const state=()=>page.evaluate(()=>window.xtankDiagnostics());
  const captured=new Set();
  async function shot(name){
   await withParkedBattleFrame(page,async()=>{
    const d=await state(),visible=d.nameplates.filter(p=>p.visible);
    assert.equal(d.match.mapId,'desk');assert.equal(d.match.tanks.length,8);assert.ok(d.match.tanks[0].alive);
    for(const p of visible){
     const t=d.match.tanks.find(t=>t.id===p.id);const self=t.id===d.match.tanks[0].id;
     assert.equal(p.identity.kind,self?'self':t.team===d.match.tanks[0].team?'ally':'enemy');
     assert.equal(p.rect.width,208);assert.ok(p.rect.height>=33);
    }
    const cdp=await page.context().newCDPSession(page);
    try{const image=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(image.data,'base64'));}finally{await cdp.detach();}
    assert.equal((await state()).render.frame,d.render.frame);
    for(const p of visible)captured.add(p.identity.kind);
    manifest.captures.push({name,frame:d.render.frame,tick:d.match.tick,view:d.view,visible,render:d.render,gpu:d.gpuRenderer});
    fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest.captures.at(-1)));
   });
  }
  await shot('01-live-chase');
  // Use the real game's normal mouse handler to turn toward existing live
  // vehicles, without moving/creating actors or injecting labels.
  for(const relation of ['ally','enemy']){
   if(captured.has(relation))continue;
   for(let attempt=0;attempt<6&&!captured.has(relation);attempt++){
    const d=await state(),p=d.match.tanks[0];if(!p.alive)break;
    const targets=d.match.tanks.filter(t=>t.alive&&t.id!==p.id&&(relation==='ally'?t.team===p.team:t.team!==p.team)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
    const target=targets[attempt%targets.length];if(!target)break;
    const wanted=Math.atan2(-(target.x-p.x),-(target.z-p.z)),delta=Math.atan2(Math.sin(d.view.yaw-wanted),Math.cos(d.view.yaw-wanted));
    await page.evaluate(dx=>document.querySelector('#viewport canvas').dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:dx})),Math.round(delta/.0026));
    await page.waitForFunction(frame=>window.xtankDiagnostics().render.frame>frame+1,d.render.frame,{timeout:30000});
    const next=await state();if(next.nameplates.some(p=>p.visible&&p.identity.kind===relation))await shot('02-'+relation);
    else{await page.keyboard.down('w');await page.waitForTimeout(450);await page.keyboard.up('w');}
   }
  }
  if(!captured.has('enemy')||!captured.has('ally')){
   await page.keyboard.press('c');await page.keyboard.press('c');
   await page.waitForFunction(()=>window.xtankDiagnostics().view.mode===2,null,{timeout:30000});await shot('03-overhead');
  }
  assert.ok(captured.has('self'),'self nameplate must be captured');
  assert.ok(captured.has('enemy'),'enemy nameplate must be captured');
  assert.ok(captured.has('ally'),'ally nameplate must be captured');
  assert.deepEqual(manifest.errors,[]);
 }finally{fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2));await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
