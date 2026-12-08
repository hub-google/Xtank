'use strict';
// Screenshots prove the current art is rendered; original fidelity still
// requires authorized side-by-side material and human QA.
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const tanks=['X','D','M','R','H','A','O','S'];
const maps=['desk','chess','circuit','seoul','railway'];
const output='visual-results';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// Software WebGL can stall screenshot capture; retry only timeouts, never assertions.
async function capture(target, options){
 for(let attempt=1;attempt<=2;attempt++){
  try{return await target.screenshot({...options,timeout:60000});}
  catch(error){if(error.name!=='TimeoutError'||attempt===2)throw error;console.warn('Retry screenshot:',options.path);}
 }
}
// Move between captures through the normal lobby path. goHome stops the old
// battle and each existing start rebuilds the scene and resets the camera.
// Reloading an entire software-WebGL document is not part of these fixtures.
async function leaveBattle(page){
 const result=page.locator('#resultMenu');
 if(await result.isVisible()){
  await page.locator('#returnButton').click();
 }else{
  if(!await page.locator('#pauseBadge').isVisible())await page.keyboard.press('p');
  await page.locator('#pauseHomeButton').click();
 }
 await page.waitForFunction(()=>{
  const state=window.xtankDiagnostics?.();
  return state&&!state.match&&!document.getElementById('startMenu').hidden;
 });
 // Starting a match scrolls the panel to its lower controls. Restore the
 // same top-of-lobby framing as the original fresh-document screenshots.
 const panel=page.locator('#startMenu .panel');
 await panel.evaluate(el=>el.scrollTo(0,0));
 await page.waitForFunction(()=>document.querySelector('#startMenu .panel').scrollTop===0);
}
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 const manifest={scope:'render-and-capture only; not original-art verification',timestamp:new Date().toISOString(),vehicles:[],maps:[],selection:[],combatVehicles:[],errors:[]};
 try{
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===59)throw Error('Vite preview not ready');await delay(300)}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>manifest.errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
  await page.locator('#hubGarageButton').click();
  await page.locator('#xtankGaragePreview select').waitFor();
  const selector=page.locator('#xtankGaragePreview select');
  const canvas=page.locator('#xtankGaragePreview canvas');
  const directions=['front','side','rear','quarter'];
  for(const tank of tanks){
   await selector.selectOption(tank);
   await delay(150);
   const box=await canvas.boundingBox();
   if(!box||box.width<120||box.height<100)throw Error('Garage model missing canvas: '+tank);
   for(const view of directions){
    await page.locator('#xtankGaragePreview button[data-preview-angle="'+view+'"]').click();
    await page.waitForFunction(angle=>document.querySelector('#xtankGaragePreview').dataset.previewAngle===angle,view);
    const name='tank-'+tank+'-'+view+'.png';
    await capture(page.locator('#xtankGaragePreview'),{path:output+'/'+name,timeout:15000});
    manifest.vehicles.push({tank,view,file:name});
   }
  }
  await page.locator('#xtankAccountClose').click();
  const defaultTank=await page.locator('#tankSelect').inputValue();
  // Visual regression of the actual playable tank-select and two supported
  // first-person cameras. These are real Chromium frames from the game renderer.
  for(const tank of tanks){
   await page.locator('#tankSelect').selectOption(tank);
   await capture(page,{path:output+'/tank-select-'+tank+'.png',timeout:25000});
   manifest.selection.push({tank,file:'tank-select-'+tank+'.png'});
   await page.locator('#startButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:45000});
   const active=await page.evaluate(()=>window.xtankDiagnostics());
   const pilot=active.match.tanks.find(t=>t.id==='player');
   if(!pilot||pilot.kind!==tank)throw Error('Selection did not enter the correct tank: '+tank);
   if(active.view.mode!==3)throw Error('Wrong default camera for '+tank);
   await capture(page,{path:output+'/combat-'+tank+'-chase.png',timeout:25000});
   manifest.combatVehicles.push({tank,view:'chase',file:'combat-'+tank+'-chase.png'});
   await page.keyboard.press('c');
   await page.waitForFunction(()=>window.xtankDiagnostics()?.view?.mode===4,null,{timeout:10000});
   await capture(page,{path:output+'/combat-'+tank+'-close.png',timeout:25000});
   manifest.combatVehicles.push({tank,view:'close',file:'combat-'+tank+'-close.png'});
   await page.keyboard.press('c');
   await page.waitForFunction(()=>window.xtankDiagnostics()?.view?.mode===2,null,{timeout:10000});
   await capture(page,{path:output+'/combat-'+tank+'-overhead.png',timeout:25000});
   manifest.combatVehicles.push({tank,view:'overhead',file:'combat-'+tank+'-overhead.png'});
   await leaveBattle(page);
  }
  await page.locator('#tankSelect').selectOption(defaultTank);
  for(const [width,height] of [[1366,768],[1920,1080]]){
   await page.setViewportSize({width,height});
   for(const mapId of maps){
    await page.selectOption('#graphicsQuality',width===1920?'high':'balanced');
    await page.selectOption('#mapSelect',mapId);
    await capture(page,{path:output+'/lobby-'+mapId+'-'+width+'.png',timeout:20000});
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.2,null,{timeout:45000});
    const state=await page.evaluate(()=>window.xtankDiagnostics());
    const pilot=state.match.tanks.find(t=>t.id==='player');
    if(state.match.mapId!==mapId||state.view.mode!==3||pilot?.kind!==defaultTank||
       state.viewport.width!==width||state.viewport.height!==height)throw Error('Wrong battle map, viewport, tank, or camera '+mapId);
    await capture(page,{path:output+'/battle-'+mapId+'-'+width+'.png',timeout:25000});
    manifest.maps.push({mapId,width,height,mode:state.view.name,bounds:state.mapBounds});
    await leaveBattle(page);
   }
  }
  if(manifest.errors.length)throw Error('Uncaught browser errors: '+manifest.errors.join('; '));
  if(manifest.vehicles.length!==32||manifest.maps.length!==maps.length*2||manifest.selection.length!==8||manifest.combatVehicles.length!==24)throw Error('Incomplete visual evidence');
  console.log('Captured',manifest.vehicles.length,'vehicle views and',manifest.maps.length,'map battles');
 }catch(error){
  manifest.errors.push(String(error));process.exitCode=1;console.error(error);
 }finally{
  fs.writeFileSync(output+'/manifest.json',JSON.stringify(manifest,null,2));
  if(browser)await browser.close();server.kill('SIGTERM');
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
