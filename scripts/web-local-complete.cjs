'use strict';
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const output='acceptance-results';
const SITE='http://127.0.0.1:4173/Xtank/?qa_guest=1';
const checks=[];
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function assert(value,message){if(!value)throw Error(message)}
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:['ignore','pipe','pipe']});
 let logs='',browser,page;
 preview.stdout.on('data',v=>logs+=v);preview.stderr.on('data',v=>logs+=v);
 try{
  for(let i=0;i<60;i++){
   if(preview.exitCode!==null)throw Error('vite preview exited: '+logs.slice(-500));
   try{if((await fetch(SITE)).ok)break;}catch{}
   if(i===59)throw Error('Vite preview unavailable: '+logs.slice(-500));
   await delay(300);
  }
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  async function openLobby(){
   await page.goto(SITE,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:30000});
   await page.selectOption('#graphicsQuality','low');
  }
  async function check(name,run){
   await run();checks.push(name);
   console.log('PASS',name);
  }
  await openLobby();
  await check('two-mode-cards',async()=>{
   assert(await page.locator('[data-mode-choice]').count()===2,'expected only headcount and capture-the-flag mode cards');
   assert(await page.locator('#joinRoomButton').isHidden(),'inactive multiplayer join is exposed without WSS');
   assert(await page.locator('#makeRoomButton').innerText()==='建立本機 AI 房間','offline room is not primary');
  });
  await check('flag-room-preview-and-capacity',async()=>{
   await page.locator('[data-mode-choice="FLAG_HOLD"]').click();
   await page.locator('#localRoomPanel').waitFor({state:'visible'});
   assert(await page.inputValue('#modeSelect')==='FLAG_HOLD','flag mode not selected');
   assert(await page.locator('#localRoomRoster li').count()===8,'8-seat roster did not stage 1 human + 7 AI');
   await page.selectOption('#roomCapacity','4');
   assert(await page.locator('#localRoomRoster li').count()===4,'4-seat room did not update roster');
   assert((await page.locator('#localRoomSummary').innerText()).includes('1 真人＋3 電腦'),'offline label claims wrong occupants');
   assert(await page.locator('#roomFlagTarget').isVisible(),'flag target hidden in flag mode');
   await page.screenshot({path:output+'/flag-room.png',fullPage:true});
  });
  await check('multi-team-rule-preview',async()=>{
   await page.locator('[data-mode-choice="TDM"]').click();
   await page.selectOption('#roomTeamCount','4');
   assert(await page.locator('#localRoomRoster li').count()===4,'team room player count wrong');
   const teams=await page.locator('#localRoomRoster li span').allTextContents();
   assert(new Set(teams).size===4,'4 seats could not choose 4 distinct teams');
   assert(await page.locator('#roomKillTarget').isVisible(),'kill target hidden in TDM');
   assert(await page.locator('#roomTeamCount option[value="8"]').isDisabled(),'phantom teams not blocked');
   await page.screenshot({path:output+'/four-teams-lobby.png',fullPage:true});
  });
  await check('offline-room-launch',async()=>{
   await page.locator('#startLocalRoomButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.4,null,{timeout:45000});
   const info=await page.evaluate(()=>{const x=window.xtankDiagnostics();return {mode:x.match.mode,count:x.match.tanks.length};});
   assert(info.mode==='TDM'&&info.count===4,'AI room does not match the staged four-seat TDM');
   await page.screenshot({path:output+'/four-teams-battle.png'});
   await page.keyboard.press('c');
   await page.waitForFunction(()=>document.getElementById('cameraModeBadge').textContent.includes('視角 2/3'));
   await page.screenshot({path:output+'/elevated-view.png'});
  });
  for(const mapId of ['desk','chess','circuit','seoul','railway']){
   await check('live-map-'+mapId,async()=>{
    await openLobby();
    await page.selectOption('#mapSelect',mapId);
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.35,null,{timeout:45000});
    const info=await page.evaluate(()=>window.xtankDiagnostics().match.mapId);
    assert(info===mapId,'map selection not applied: '+mapId);
    await page.screenshot({path:output+'/battle-'+mapId+'.png'});
   });
  }
  await openLobby();
  await page.locator('#hubGarageButton').click();
  await page.locator('#xtankGaragePreview select').waitFor({state:'visible'});
  for(const id of ['X','A','H','M','D','O','R','S']){
   await check('garage-'+id,async()=>{
    await page.selectOption('#xtankGaragePreview select',id);
    // This artifact is only the garage canvas. Read its existing preserved
    // WebGL buffer after the selected model has had a rendering frame, without
    // queueing a browser scroll/stability check and another compositor copy.
    const frame=await page.waitForFunction(async tank=>{
     const select=document.querySelector('#xtankGaragePreview select');
     const canvas=document.querySelector('#xtankGaragePreview canvas');
     if(!canvas||select?.value!==tank)return false;
     await new Promise(requestAnimationFrame);
     if(!canvas.isConnected||select.value!==tank)return false;
     const gl=canvas.getContext('webgl2');
     if(!gl||gl.isContextLost()||!gl.getContextAttributes()?.preserveDrawingBuffer)
      throw Error('Garage WebGL buffer unavailable: '+tank);
     const box=canvas.getBoundingClientRect();
     if(canvas.width<120||canvas.height<100||box.width<=0||box.height<=0||getComputedStyle(canvas).visibility!=='visible')
      throw Error('Garage canvas hidden or too small: '+tank);
     const sample=document.createElement('canvas');
     sample.width=24;sample.height=16;
     const ctx=sample.getContext('2d',{willReadFrequently:true});
     ctx.drawImage(canvas,0,0,24,16);
     const pixels=ctx.getImageData(0,0,24,16).data, colors=new Set();
     for(let i=0;i<pixels.length;i+=4)colors.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);
     if(colors.size<24)throw Error('Garage canvas is blank: '+tank);
     return canvas.toDataURL('image/png');
    },id,{timeout:30000});
    const png=await frame.jsonValue(), prefix='data:image/png;base64,';
    assert(typeof png==='string'&&png.startsWith(prefix),'Garage screenshot missing PNG: '+id);
    fs.writeFileSync(output+'/tank-'+id+'.png',Buffer.from(png.slice(prefix.length),'base64'));
   });
  }
  assert(errors.length===0,'Browser JS exceptions: '+errors.join('; '));
  fs.writeFileSync(output+'/results.json',JSON.stringify({status:'PASS',checks,errors},null,2));
 }catch(error){
  console.error(error);
  fs.writeFileSync(output+'/results.json',JSON.stringify({status:'FAIL',checks,error:String(error),stack:error.stack},null,2));
  if(page)try{await page.screenshot({path:output+'/failure.png',fullPage:true,timeout:5000})}catch{}
  process.exitCode=1;
 }finally{
  if(browser)await browser.close();
  preview.kill('SIGTERM');
 }
})();
