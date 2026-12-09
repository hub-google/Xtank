'use strict';
// Actual eight-vehicle battle, normal input, three camera views, a driven approach and frame measurements.
// Software WebGL CI is visual evidence, never a hardware FPS certification.
const {spawn}=require('node:child_process');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {withParkedBattleFrame}=require('./battle-screenshot.cjs');
const maps=['railway','chess','desk','circuit','seoul'];
const map=process.env.XTANK_MAP;
assert.ok(maps.includes(map),'XTANK_MAP required');
const out='five-map-review/'+map;fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
const manifest={source:process.env.GITHUB_SHA||null,map,captures:[],errors:[]};
// CDP captures the actual browser surface without waiting for Playwright's
// fonts/animation synchronization while software GL is rendering.
async function actualScreenshot(page,path){
 const cdp=await page.context().newCDPSession(page);
 let timer;
 try{
  const result=await Promise.race([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('CDP screenshot timeout')),30000)})]);
  const png=Buffer.from(result.data,'base64');
  assert.equal(png.readUInt32BE(16),1920);assert.equal(png.readUInt32BE(20),1080);
  fs.writeFileSync(path,png);
 }catch(error){
  console.warn('CDP screenshot failed, retrying with parked frame:',error.message);
  await page.screenshot({path,timeout:60000});
 }finally{clearTimeout(timer);await cdp.detach().catch(()=>{});}
}
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
(async()=>{
 let browser;
 const {CAMERA_VIEWS}=await import('../src/camera-presets.js');
 try{
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}if(i===59)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,300))}
  browser=await chromium.launch({headless:true,args:process.env.XTANK_HARDWARE==='1'?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  let page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  page.on('pageerror',e=>manifest.errors.push(e.message));
  await page.goto(url+'&qa_native_art=1',{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:45000});
  await page.selectOption('#graphicsQuality','high');
  await page.selectOption('#tankSelect','X');
  await page.selectOption('#roomCapacity','8');
  await page.selectOption('#mapSelect',map);
  await page.selectOption('#modeSelect',map==='railway'?'FLAG_HOLD':'TDM');
  if(map==='railway'){
   // Capture the production map preview, rendered from the same authoritative
   // obstacle array and spawn rules as the actual game, not a mock diagram.
   const preview=page.locator('#mapPreview');
   await preview.screenshot({path:out+'/layout-preview.png',timeout:45000});
   manifest.layoutPreview='layout-preview.png';
  }
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:90000});
  const state=()=>page.evaluate(()=>{const d=window.xtankDiagnostics(),c=document.querySelector('#viewport canvas');return {map:d.match.mapId,vehicles:d.match.tanks.length,view:d.view,graphics:d.graphics,qualityReduced:d.qualityReduced,softwareGPU:d.softwareGPU,gpu:d.gpuRenderer,framebuffer:[c.width,c.height],render:d.render,tick:d.match.tick,camera:d.camera,player:(()=>{const p=d.match.tanks.find(t=>t.id==='player');return p?{x:p.x,z:p.z,alive:p.alive}:null})()}});
  const shot=async(name)=>{
   const mode=name==='overhead'?2:name==='close'?4:3;
   for(let attempt=0;attempt<3;attempt++){
    await page.waitForFunction(({mode,height,tolerance})=>{const d=window.xtankDiagnostics(),p=d.match?.tanks.find(t=>t.id==='player');return !!p?.alive&&d.view.mode===mode&&Math.abs(d.camera[1]-height)<tolerance},{mode,height:CAMERA_VIEWS[mode].height,tolerance:mode===2?1:.2},{timeout:90000});
    const captured=await withParkedBattleFrame(page,async()=>{
     const d=await state();
     if(!d.player?.alive||d.view.mode!==mode||Math.abs(d.camera[1]-CAMERA_VIEWS[mode].height)>=(mode===2?1:.2))return false;
     assert.equal(d.map,map);assert.equal(d.vehicles,8);
     await actualScreenshot(page,out+'/'+name+'.png');
     const end=await state();
     assert.equal(end.render.frame,d.render.frame,'capture must preserve exact rendered frame');
     assert.equal(end.player?.alive,true,'captured live player');
     manifest.captures.push({name,...d});fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest.captures.at(-1)));
     return true;
    });
    if(captured)return;
   }
   throw Error('No valid living rendered '+name+' frame');
  };
  await page.waitForFunction(()=>{const d=window.xtankDiagnostics();return d.view.mode===3&&Math.abs(d.camera[1]-3.7)<.2&&d.render.frame>0},null,{timeout:30000});
  await shot('chase');
  // Additional real approach shot, not just three camera angles at spawn.
  // Use ordinary gameplay keys, and keep this separate from frame benchmarks.
  const beforeMove=await state();
  if(beforeMove.player?.alive){
   await page.keyboard.down('w');
   try{
    await page.waitForFunction(({tick,x,z})=>{const d=window.xtankDiagnostics(),p=d.match?.tanks.find(t=>t.id==='player');return !!p&&(!p.alive||Math.hypot(p.x-x,p.z-z)>=12||d.match.tick>=tick+3)}, {tick:beforeMove.tick,x:beforeMove.player.x,z:beforeMove.player.z},{timeout:60000});
   }finally{await page.keyboard.up('w');}
   const afterMove=await state();
   manifest.approach={distance:Math.hypot(afterMove.player.x-beforeMove.player.x,afterMove.player.z-beforeMove.player.z),alive:afterMove.player.alive};
   if(afterMove.player.alive&&manifest.approach.distance>=2)await shot('approach');
  }
  const switchView=async(mode,height,tolerance)=>{
   const frame=(await state()).render.frame;
   await page.keyboard.press('c');
   await page.waitForFunction(({mode,height,tolerance,frame})=>{const d=window.xtankDiagnostics();return d.view.mode===mode&&Math.abs(d.camera[1]-height)<tolerance&&d.render.frame>frame&&d.match?.tanks.find(t=>t.id==='player')?.alive}, {mode,height,tolerance,frame},{timeout:60000});
  };
  await switchView(4,1.2,.2);
  await shot('close');
  await switchView(2,CAMERA_VIEWS[2].height,1);
  await shot('overhead');
  // Start a second normal session without the native-art QA override.
  // Performance is measured with the actual public balanced setting and
  // automatic software-GPU reduction, never from deliberately forced HD.
  await page.close();
  page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  page.on('pageerror',e=>manifest.errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:45000});
  await page.selectOption('#graphicsQuality','balanced');
  await page.selectOption('#tankSelect','X');
  await page.selectOption('#roomCapacity','8');
  await page.selectOption('#mapSelect',map);
  await page.selectOption('#modeSelect',map==='railway'?'FLAG_HOLD':'TDM');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>1,null,{timeout:90000});
  // Measure actual render counts, elapsed wall time and simulation progress
  // without screenshot parking during the sampling period.
  manifest.performance=await page.evaluate(async()=>{const first=window.xtankDiagnostics(),start=performance.now(),frames=[];let prior=first.render.frame,last=start;await new Promise(resolve=>{const sample=t=>{const d=window.xtankFrameSample();if(d.frame!==prior){frames.push(t-last);prior=d.frame;last=t;}if(t-start>=5000)resolve();else requestAnimationFrame(sample);};requestAnimationFrame(sample);});const end=window.xtankDiagnostics(),elapsed=performance.now()-start;frames.sort((a,b)=>a-b);return {elapsedMs:elapsed,frames:frames.length,fps:(end.render.frame-first.render.frame)*1000/elapsed,p95FrameMs:frames.length?frames[Math.min(frames.length-1,Math.floor(frames.length*.95))]:null,simulationSeconds:end.match.tick-first.match.tick,softwareGPU:end.softwareGPU,qualityReduced:end.qualityReduced,pixelRatio:end.graphics.pixelRatio,gpu:end.gpuRenderer,graphics:end.graphics,render:end.render,camera:end.camera};});
  console.log(JSON.stringify(manifest.performance));
  assert.equal(manifest.errors.length,0,manifest.errors.join('\n'));
 }finally{fs.writeFileSync(out+'/manifest.json',JSON.stringify(manifest,null,2));if(browser)await browser.close();server.kill('SIGTERM')}
})().catch(e=>{console.error(e);process.exitCode=1});
