'use strict';
// No QA writes to the engine. Use a guest loadout and normal controls in a real
// local match; player diagnostics are consulted only to verify game outcomes.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4299',url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';
async function main(){
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;;i++){
   if(server.exitCode!==null)throw Error('Vite preview exited');
   try{if((await fetch(url)).ok)break;}catch{}
   if(i===59)throw Error('Build the web app before running QA');
   await new Promise(r=>setTimeout(r,200));
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  for(const [width,height,touch] of [[1366,768,false],[390,844,true]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({
    slots:['repair',null,'shield_cell',null,null,null,null],
   })));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.selectOption('#graphicsQuality','low');
   await page.selectOption('#roomCapacity','2');
   if(touch)await page.locator('#startButton').tap();else await page.locator('#startButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics().match?.tick>.25);
   const use=page.locator('#touchUseItem'),switchItem=page.locator('#touchItemButton');
   const state=page.locator(touch?'#touchItemState':'#hudItemStatus');
   const select=async slot=>{if(touch)await switchItem.tap();else await page.keyboard.press('F'+slot);};
   const waitState=(slot,label)=>page.waitForFunction(({slot,label,touch})=>{
    const node=document.getElementById(touch?'touchItemState':'hudItemStatus');
    return window.xtankDiagnostics().controls.selectedItem===slot&&!node.hidden&&node.textContent.startsWith(label);
   },{slot,label,touch},{timeout:12000});
   const charge=()=>page.evaluate(()=>window.xtankDiagnostics().match.tanks[0].itemsRemaining.repair);
   await waitState(1,'生命已滿');assert.equal(await state.isVisible(),true);
   const initial=await charge();
   if(touch)assert.equal(await use.isDisabled(),true);
   else{
    await page.keyboard.press('Space');
    await waitState(1,'生命已滿');
    assert.equal(await charge(),initial);
   }
   await select(3);await waitState(3,'護盾已滿');assert.equal(await state.isVisible(),true);
   if(touch)assert.equal(await use.isDisabled(),true);
   await select(1);await waitState(1,'生命已滿');
   // The game's own activated ability consumes some HP. No engine fixture
   // mutates the browser match; all events are produced by the player's UI.
   if(touch)await page.locator('[data-touch="ability"]').tap();else await page.keyboard.press('e');
   await page.waitForFunction(()=>{
    const {match}=window.xtankDiagnostics(),own=match.tanks[0];
    return own.hp<own.maxHp&&own.abilityTime>0;
   });
   if(touch){
    await waitState(1,'就緒');assert.equal(await use.isEnabled(),true);await use.tap();
   }else{
    await state.waitFor({state:'hidden'});
    await page.keyboard.press('Space');
   }
   await waitState(1,'冷卻');
   assert.equal(await charge(),initial-1);
   assert.equal(await state.isVisible(),true);
   if(touch)assert.equal(await use.isDisabled(),true);
   assert.ok(await page.evaluate(()=>window.xtankDiagnostics().events.some(e=>e.type==='repair'&&e.id==='player')));
   assert.deepEqual(errors,[]);console.log('PASS',width+'×'+height,'full health / shield, actual repair, stock -1, cooldown');
   await page.close();
  }
 }finally{await browser?.close();server.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
