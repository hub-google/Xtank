'use strict';
// Screenshots prove the current art is rendered; original fidelity still
// requires authorized side-by-side material and human QA.
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const tanks=['X','D','M','R','H','A','O','S'];
const maps=['desk','chess','circuit'];
const output='visual-results';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// Software WebGL can stall screenshot capture; retry only timeouts, never assertions.
async function capture(target, options){
 for(let attempt=1;attempt<=2;attempt++){
  try{return await target.screenshot({...options,timeout:60000});}
  catch(error){if(error.name!=='TimeoutError'||attempt===2)throw error;console.warn('Retry screenshot:',options.path);}
 }
}
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 const manifest={scope:'render-and-capture only; not original-art verification',timestamp:new Date().toISOString(),vehicles:[],maps:[],errors:[]};
 try{
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===59)throw Error('Vite preview not ready');await delay(300)}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>manifest.errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
  await page.locator('#hubGarageButton').click();
  await page.locator('#xtankGaragePreview select').waitFor();
  const selector=page.locator('#xtankGaragePreview select');
  const canvas=page.locator('#xtankGaragePreview canvas');
  const directions=['angle-a','angle-b','angle-c','angle-d'];
  for(const tank of tanks){
   await selector.selectOption(tank);
   await delay(150);
   const box=await canvas.boundingBox();
   if(!box||box.width<120||box.height<100)throw Error('Garage model missing canvas: '+tank);
   for(let index=0;index<directions.length;index++){
    if(index>0){
     const x=box.x+box.width*.35,y=box.y+box.height*.48;
     await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+Math.min(131,box.width*.4),y,{steps:8});await page.mouse.up();
    }
    await delay(110);
    const name='tank-'+tank+'-'+directions[index]+'.png';
    await capture(page.locator('#xtankGaragePreview'),{path:output+'/'+name,timeout:15000});
    manifest.vehicles.push({tank,view:directions[index],file:name});
   }
  }
  await page.locator('#xtankAccountClose').click();
  for(const [width,height] of [[1366,768],[1920,1080]]){
   await page.setViewportSize({width,height});
   for(const mapId of maps){
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
    await page.selectOption('#graphicsQuality','balanced');
    await page.selectOption('#mapSelect',mapId);
    await capture(page,{path:output+'/lobby-'+mapId+'-'+width+'.png',timeout:20000});
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.2,null,{timeout:45000});
    const state=await page.evaluate(()=>window.xtankDiagnostics());
    if(state.match.mapId!==mapId||state.view.mode!==4)throw Error('Wrong battle map or camera '+mapId);
    await capture(page,{path:output+'/battle-'+mapId+'-'+width+'.png',timeout:25000});
    manifest.maps.push({mapId,width,height,mode:state.view.name,bounds:state.mapBounds});
   }
  }
  if(manifest.errors.length)throw Error('Uncaught browser errors: '+manifest.errors.join('; '));
  if(manifest.vehicles.length!==32||manifest.maps.length!==6)throw Error('Incomplete visual evidence');
  console.log('Captured',manifest.vehicles.length,'vehicle views and',manifest.maps.length,'map battles');
 }catch(error){
  manifest.errors.push(String(error));process.exitCode=1;console.error(error);
 }finally{
  fs.writeFileSync(output+'/manifest.json',JSON.stringify(manifest,null,2));
  if(browser)await browser.close();server.kill('SIGTERM');
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
