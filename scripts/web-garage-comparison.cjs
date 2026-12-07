'use strict';
// Standalone public-guest garage comparison, not a release condition.
const {spawn}=require('node:child_process'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const port=process.env.XTANK_QA_PORT||'4265',url='http://127.0.0.1:'+port+'/Xtank/';
(async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 try{
  for(let n=0;;n++){try{if((await fetch(url)).ok)break}catch{}if(n>=60)throw Error('Build the web app first');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-compositing']});
  const result=[];
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   const mobile=viewport.width===390, p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference',deviceScaleFactor:1});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.locator('#xtankGuestContinue').click();
   await p.getByRole('button',{name:'快捷鍵與設定'}).click();
   await p.locator('#graphicsQuality').selectOption('low');
   await p.locator('[data-view="battle"]').click();
   await p.locator('#hubGarageButton').click();
   await p.locator('#xtankGaragePreview select').waitFor();
   const card=p.locator('[data-guest-tank="M"]'), rear=p.locator('#xtankGaragePreview button[data-preview-angle="rear"]');
   // Inspect an arbitrary body detail, including while changing vehicles.
   const root=p.locator('#xtankGaragePreview'),canvas=root.locator('canvas');
   const angle=root.getByRole('slider',{name:'模型水平角度'});
   const spin=root.getByRole('button',{name:'自動旋轉'});
   assert.equal(await spin.getAttribute('aria-pressed'),String(!mobile));
   await root.locator('select').selectOption('D');
   await rear.click();
   assert.equal(await angle.inputValue(),'180');
   const before=await canvas.screenshot();
   await canvas.scrollIntoViewIfNeeded();
   const box=await canvas.boundingBox(),sx=box.x+box.width*.40,sy=box.y+box.height*.50;
   if(mobile){
    const cdp=await p.context().newCDPSession(p);
    for(const [type,x] of [['touchStart',sx],['touchMove',sx+18],['touchMove',sx+48],['touchEnd',0]]){
     await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:sy}]});
    }
   }else{
    await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx+48,sy,{steps:4});await p.mouse.up();
   }
   await p.waitForFunction(()=>document.querySelector('#xtankGaragePreview input[type=range]').value!=='180');
   const held=await angle.inputValue();
   assert.equal(await spin.getAttribute('aria-pressed'),'false');
   assert.equal(await rear.getAttribute('aria-pressed'),'false');
   const after=await canvas.screenshot();
   assert.notDeepEqual(after,before,'actual D model changed after the drag');
   await p.waitForTimeout(450);
   assert.deepEqual(await canvas.screenshot(),after,'released D model stays visibly still');
   await card.click();
   assert.equal(await angle.inputValue(),held,'custom comparison angle survives selecting a card');
   await angle.focus();await p.keyboard.press('ArrowRight');
   assert.equal(Number(await angle.inputValue()),Number(held)+1);
   const manual=await angle.inputValue();
   await spin.click();
   await p.waitForFunction(value=>document.querySelector('#xtankGaragePreview input[type=range]').value!==value,manual);
   await spin.click();
   const paused=await angle.inputValue();await p.waitForTimeout(400);
   assert.equal(await angle.inputValue(),paused,'spin toggle pauses without jumping');
   if(mobile){await rear.tap();}
   else{await rear.focus();await p.keyboard.press('Enter');}
   await p.locator('#xtankGaragePreview select').selectOption('D');
   assert.equal(await rear.getAttribute('aria-pressed'),'true','native preview selection is the comparison baseline');
   await p.evaluate(()=>{window.qaGarageCanvas=document.querySelector('#xtankGaragePreview canvas');});
   if(mobile)await card.tap();
   else{await card.focus();await p.keyboard.press('Enter');}
   await p.waitForFunction(()=>document.querySelector('#tankSelect').value==='M');
   const comparison=await p.evaluate(()=>{
    const r=document.getElementById('xtankGaragePreview'),v=r.querySelector('canvas');
    return {angle:r.dataset.previewAngle||null,pressed:r.querySelector('button[data-preview-angle="rear"]').getAttribute('aria-pressed'),
      selector:r.querySelector('select').value,focused:document.activeElement?.dataset.guestTank||null,
      sameCanvas:v===window.qaGarageCanvas,canvasCount:r.querySelectorAll('canvas').length,
      vwidth:v.width,vheight:v.height};
   });
   await p.locator('#xtankAccountClose').click();
   await p.locator('#hubGarageButton').click();
   await p.locator('#xtankGaragePreview select').waitFor();
   const reset=await p.evaluate(()=>{
    const r=document.getElementById('xtankGaragePreview');
    return {angle:r.dataset.previewAngle||null,selector:r.querySelector('select').value,
      oldCanvasConnected:window.qaGarageCanvas.isConnected,count:r.querySelectorAll('canvas').length};
   });
   await p.locator('#xtankAccountClose').click();
   await p.locator('#lobbyCreateToggle').click();
   await p.locator('#roomCapacity').selectOption('2');
   await p.locator('#modeSelect').selectOption('FFA');
   await p.locator('#makeRoomButton').click();
   await p.locator('#localRoomSeats .local-seat').first().waitFor();
   await p.locator('#startButton').click();
   await p.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3);
   const played=await p.evaluate(()=>window.xtankDiagnostics().match.tanks.find(t=>t.id==='player').kind);
   assert.deepEqual(errors,[]);
   result.push({width:viewport.width,comparison,reset,played});await p.close();
  }
  console.log(JSON.stringify(result));
  for(const {width,comparison,reset,played} of result){
   assert.equal(comparison.angle,'rear');assert.equal(comparison.pressed,'true');
   assert.equal(comparison.selector,'M');assert.equal(comparison.sameCanvas,true);assert.equal(comparison.canvasCount,1);
   assert.ok(comparison.vwidth>100&&comparison.vheight>100);
   if(width===1366)assert.equal(comparison.focused,'M');
   assert.deepEqual(reset,{angle:null,selector:'M',oldCanvasConnected:false,count:1});
   assert.equal(played,'M');
  }
  console.log('PASS fixed angle, guest keyboard focus, one unchanged canvas, normal reopen reset and actual tank in play');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
