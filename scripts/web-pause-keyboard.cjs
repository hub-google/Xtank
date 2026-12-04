// Standalone local acceptance (not invoked by Pages).
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4180';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function run(){
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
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
  await page.addInitScript(()=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({
   slots:['radar_ping'],
  })));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.selectOption('#graphicsQuality','low');
  await page.selectOption('#roomCapacity','2');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
  await page.keyboard.press('Escape');
  await page.locator('#pauseBadge').waitFor({state:'visible'});
  const initialFocus=await page.evaluate(()=>document.activeElement?.id||document.activeElement?.tagName);
  // Put the actual Resume action in focus even in the broken prior version,
  // so the result isolates the swallowed Space key from the missing focus.
  await page.locator('#resumeButton').focus();
  await page.keyboard.press('Space');
  try{await page.waitForFunction(()=>!window.xtankDiagnostics().paused,null,{timeout:3500});}catch{}
  const firstResume=await page.evaluate(()=>({paused:window.xtankDiagnostics().paused,focus:document.activeElement?.id||document.activeElement?.tagName}));
  console.log('PAUSE-KEYBOARD',JSON.stringify({initialFocus,afterSpace:firstResume}));
  assert.equal(firstResume.paused,false,'Space should activate focused Resume while paused');
  assert.equal(initialFocus,'resumeButton','opening menu should focus the resume action');
  const role=page.getByRole('dialog',{name:/暫停中/});
  await page.keyboard.press('Escape');
  await role.waitFor({state:'visible'});
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'fullscreenPause');
  await page.keyboard.press('Escape');
  await role.waitFor({state:'hidden'});
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='radar'&&e.id==='player'),null,{timeout:10000});
  console.log('PASS focus, Space resume, Tab navigation, Escape, and unchanged in-match Space item input');
  await page.close();

  const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await touch.goto(url,{waitUntil:'domcontentloaded'});
  await touch.selectOption('#graphicsQuality','low');
  await touch.selectOption('#roomCapacity','2');
  await touch.locator('#startButton').tap();
  await touch.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
  await touch.locator('[data-touch="pause"]').tap();
  const menu=touch.getByRole('dialog',{name:/暫停中/});
  await menu.waitFor({state:'visible'});
  const tick=await touch.evaluate(()=>window.xtankDiagnostics().match.tick);
  await touch.waitForTimeout(300);
  assert.equal(await touch.evaluate(()=>window.xtankDiagnostics().match.tick),tick,'solo match remains paused');
  await menu.getByRole('button',{name:'繼續對戰'}).tap();
  await touch.waitForFunction(t=>!window.xtankDiagnostics().paused&&window.xtankDiagnostics().match.tick>t,tick);
  console.log('PASS touch Pause, real click Resume, and solo simulation freeze/resume');
 }finally{if(browser)await browser.close();server.kill('SIGTERM');}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
