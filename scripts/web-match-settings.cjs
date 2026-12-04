// Standalone local acceptance (not invoked by Pages).
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {createHost}=require('../server/host.cjs');
const port=process.env.XTANK_QA_PORT||'4180';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function run(){
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser,host;
 try{
  for(let i=0;;i++){
   if(server.exitCode!==null)throw Error('Vite preview exited');
   try{if((await fetch(url)).ok)break;}catch{}
   if(i===59)throw Error('Preview unavailable; build with npm run build:web first');
   await new Promise(r=>setTimeout(r,200));
  }
  browser=await chromium.launch({
   headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage'],
  });
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.selectOption('#graphicsQuality','low');
  await page.selectOption('#roomCapacity','2');
  const homeVolume=await page.locator('#masterVolume').elementHandle();
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
  await page.keyboard.press('Escape');
  const pause=page.getByRole('dialog',{name:/暫停中/});
  await pause.waitFor({state:'visible'});
  const settings=pause.getByText('遊戲設定',{exact:true});
  console.log('Actual Esc dialog controls:',await pause.getByRole('button').allTextContents());
  assert.equal(await settings.count(),1,'active match should expose settings without leaving battle');
  const tick=await page.evaluate(()=>window.xtankDiagnostics().match.tick);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'resumeButton');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'fullscreenPause');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.parentElement.id),'pauseSettings');
  await page.keyboard.press('Enter');
  const vol=pause.locator('#masterVolume');
  await vol.waitFor({state:'visible'});
  assert.equal(await page.evaluate(original=>original===document.querySelector('#pauseSettingsContent #masterVolume'),homeVolume),true,'settings must reuse the existing live node');
  await vol.press('Home');
  assert.equal(await page.evaluate(()=>window.xtankAudio.volume),0);
  await pause.locator('#graphicsQuality').selectOption('balanced');
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().graphics.quality),'balanced');
  await pause.getByText('自訂快捷鍵',{exact:true}).click();
  const key=pause.getByRole('button',{name:'修改切換視角的快捷鍵'});
  await key.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.bindingAction),'camera');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().controls.bindings.camera),'ArrowUp');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.bindingAction),'camera');
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().match.tick),tick,'editing keeps the solo match frozen');
  const view=await page.evaluate(()=>window.xtankDiagnostics().view.mode);
  await pause.getByRole('button',{name:'繼續對戰'}).click();
  await page.waitForFunction(t=>window.xtankDiagnostics().match.tick>t,tick);
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'CANVAS');
  assert.equal(await page.evaluate(original=>original===document.querySelector('#startMenu #masterVolume'),homeVolume),true);
  await page.keyboard.press('c');
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().view.mode),view);
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(v=>window.xtankDiagnostics().view.mode!==v,view);
  await page.keyboard.press('Escape');
  await pause.getByRole('button',{name:'返回主畫面'}).click();
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().match),null);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
  assert.equal(await page.locator('#masterVolume').inputValue(),'0');
  assert.equal(await page.locator('#graphicsQuality').inputValue(),'balanced');
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().controls.bindings.camera),'ArrowUp');
  console.log('PASS desktop keyboard menu, real muted volume/display change/rebinding, exact solo freeze, same round resume, canvas focus, new bind and persisted settings');

  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await touch.goto(url.replace('?qa_guest=1',''),{waitUntil:'domcontentloaded'});
  await touch.locator('#xtankGuestContinue').tap();
  await touch.locator('#lobbyCreateToggle').tap();
  await touch.locator('#roomCapacity').selectOption('2');
  await touch.locator('#makeRoomButton').tap();
  await touch.locator('#startButton').tap();
  await touch.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
  await touch.locator('[data-touch="pause"]').tap();
  const touchPause=touch.getByRole('dialog',{name:/暫停中/});
  await touchPause.getByText('遊戲設定',{exact:true}).tap();
  const touchSlider=touchPause.locator('#masterVolume');
  await touchSlider.tap();
  assert.notEqual(await touchSlider.inputValue(),'70');
  await touchPause.locator('#graphicsQuality').selectOption('low');
  assert.equal(await touch.evaluate(()=>window.xtankDiagnostics().graphics.quality),'low');
  await touchPause.getByText('自訂快捷鍵',{exact:true}).tap();
  await touchPause.locator('#resetControlBindings').scrollIntoViewIfNeeded();
  assert.ok(await touchPause.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight>e.clientHeight),'mobile keyboard list must scroll vertically without overflowing horizontally');
  await touchPause.getByRole('button',{name:'繼續對戰'}).tap();
  await touch.waitForFunction(()=>!window.xtankDiagnostics().paused);
  await touch.locator('[data-touch="pause"]').tap();
  await touchPause.getByText('遊戲設定',{exact:true}).tap();
  await touchPause.getByRole('button',{name:'返回主畫面'}).tap();
  await touch.getByRole('button',{name:'快捷鍵與設定'}).tap();
  await touch.locator('.lobby-settings #graphicsQuality').waitFor({state:'visible'});
  assert.equal(await touch.locator('.lobby-settings #graphicsQuality').inputValue(),'low');
  console.log('PASS 390px touch from actual public guest entry; settings menu fits, resumes, and returns controls to current lobby');

  host=await createHost({host:'127.0.0.1',port:0});
  const lan=await browser.newPage();
  await lan.goto(url,{waitUntil:'domcontentloaded'});
  await lan.locator('#advancedNetworkSetup summary').click();
  await lan.locator('#serverAddress').fill('ws://127.0.0.1:'+host.port);
  await lan.locator('#roomCapacity').selectOption('2');
  await lan.locator('#makeRoomButton').click();
  await lan.locator('#startNetworkButton').click();
  await lan.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
  await lan.keyboard.press('Escape');
  const localMenu=lan.getByRole('dialog',{name:/連線對局持續進行/});
  await localMenu.getByText('遊戲設定',{exact:true}).click();
  const lanTick=await lan.evaluate(()=>window.xtankDiagnostics().match.tick);
  await localMenu.locator('#graphicsQuality').selectOption('low');
  await lan.waitForFunction(t=>window.xtankDiagnostics().match.tick>t+.25&&window.xtankDiagnostics().paused,lanTick);
  console.log('PASS localhost authoritative LAN tick continues while local settings are open');
 }finally{if(browser)await browser.close();server.kill('SIGTERM');if(host)await host.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
