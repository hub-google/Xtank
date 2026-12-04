const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 fs.mkdirSync('test-results',{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:['ignore','pipe','pipe']});
 let logs='';server.stdout.on('data',x=>logs+=x);server.stderr.on('data',x=>logs+=x);
 let browser;
 try{
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;i<60;i++){
   if(server.exitCode!==null)throw Error('Vite exited: '+logs);
   try{if((await fetch(url)).ok)break;}catch{}
   if(i===59)throw Error('Preview not ready: '+logs);
   await new Promise(resolve=>setTimeout(resolve,300));
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const login=await browser.newPage({viewport:{width:1280,height:800}});await login.goto(url.split('?')[0],{waitUntil:'domcontentloaded'});await login.locator('#xtankAuthForm').waitFor({state:'visible'});if(await login.locator('#startButton').isVisible())throw Error('Public homepage exposed game');await login.keyboard.press('Escape');if(!(await login.locator('#xtankAuthForm').isVisible()))throw Error('Escape bypassed login');await login.screenshot({path:'test-results/login-home.png'});await login.close();
  await require('./web-auth-journey.cjs').verifyAuthFlows(browser,url.split('?')[0]);
  await require('./web-player-journey.cjs').verifyPlayerJourney(browser,url.split('?')[0]);
  const response=await page.goto(url,{waitUntil:'networkidle',timeout:45000});
  if(response.status()!==200)throw Error('Page status '+response.status());
  if(!(await page.locator('#xtankAccountOverlay').isHidden()))throw Error('Account overlay blocked anonymous play');
  await page.locator('#hubGarageButton').click();
  await page.locator('#xtankGaragePreview select').waitFor({state:'visible'});
  await page.screenshot({path:'test-results/garage-preview.png'});
  await page.locator('#xtankAccountClose').click();
  await page.locator('#hubEquipmentButton').click();
   await page.screenshot({path:'test-results/guest-item-slots.jpg',type:'jpeg',quality:55});
  await page.locator('#xtankGuestGearForm select[name="weapon"]').selectOption('plasma');
  await page.locator('#xtankGuestGearForm select[name="slot_5"]').selectOption('');
  await page.locator('#xtankGuestGearForm button[type="submit"]').click();
  await page.locator('#xtankAccountClose').click();
  await page.locator('#hubShopButton').click();
  await page.locator('#xtankGuestShop').waitFor({state:'visible'});
  await page.screenshot({path:'test-results/shop-preview.png'});
  await page.locator('#xtankGuestShopLogin').click();
  await page.locator('#xtankAuthForm').waitFor({state:'visible'});
  await page.locator('#xtankAccountClose').click();
  await page.locator('#aimSensitivity').fill('2');await page.locator('#masterVolume').fill('35');
  await page.waitForFunction(()=>window.xtankDiagnostics().controls.aimSensitivity===2&&document.querySelector('#volumeValue').textContent==='35%');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.6,null,{timeout:30000});
  const details=await page.evaluate(()=>window.xtankDiagnostics());
  if(details.view.mode!==4)throw Error('Expected first-person camera by default');
  // The view must face the active arena, not a bare exterior wall.
  const pilot=details.match.tanks[0],centerX=details.mapBounds.width/2,centerZ=details.mapBounds.depth/2;
  const toward=Math.hypot(centerX-pilot.x,centerZ-pilot.z);
  const forward=(-(centerX-pilot.x)*Math.sin(pilot.aimYaw)-(centerZ-pilot.z)*Math.cos(pilot.aimYaw))/toward;
  if(toward>1&&forward<.9)throw Error('First-person spawn still faces the empty perimeter: '+forward);

  if(details.mapBounds.width!==300||details.mapBounds.depth!==300)throw Error('Arena must be exactly 300 × 300 m');
  if(details.match.tanks[0].weapon!=='plasma')throw Error('Saved equipment not applied');
  if(details.match.tanks[0].itemsRemaining.smoke!==0)throw Error('Unequipped item still available');
  const before=await page.evaluate(()=>window.xtankDiagnostics().match.tanks.find(t=>t.id==='player'));
  const startTick=await page.evaluate(()=>window.xtankDiagnostics().match.tick);
  console.log('Player before movement:',JSON.stringify({before,startTick,paused:await page.evaluate(()=>window.xtankDiagnostics().paused)}));
  await page.keyboard.down('w');
  try{
   // GitHub Actions uses software WebGL; wait for simulated frames, not wall-clock milliseconds.
   await page.waitForFunction(({x,z})=>{
     const state=window.xtankDiagnostics?.();const p=state?.match?.tanks.find(t=>t.id==='player');
     return p && Math.hypot(p.x-x,p.z-z)>.3;
   },{x:before.x,z:before.z},{timeout:45000});
  }finally{await page.keyboard.up('w');}
  await page.keyboard.press('p');await page.waitForFunction(()=>window.xtankDiagnostics().paused);
  const pausedTick=await page.evaluate(()=>window.xtankDiagnostics().match.tick);
  await page.keyboard.press('e');await page.keyboard.press('Space');
  await page.waitForTimeout(200);if(await page.evaluate(()=>window.xtankDiagnostics().match.tick)!==pausedTick)throw Error('Solo simulation advanced while paused');
  await page.locator('#resumeButton').click();await page.waitForFunction(()=>!window.xtankDiagnostics().paused);
  const after=await page.evaluate(()=>window.xtankDiagnostics().match.tanks.find(t=>t.id==='player'));
  console.log('Player moved:',JSON.stringify({before:{x:before.x,z:before.z},after:{x:after.x,z:after.z}}));
  await page.keyboard.press('F2');await page.waitForFunction(()=>window.xtankDiagnostics().controls.selectedItem===2);if(await page.evaluate(()=>window.xtankDiagnostics().events.some(e=>e.type==='boost'&&e.id==='player')))throw Error('Selecting an item consumed it');await page.keyboard.press('Space');await page.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='boost'&&e.id==='player'),null,{timeout:15000});
  await page.keyboard.press('F7');await page.waitForFunction(()=>window.xtankDiagnostics().controls.selectedItem===7);await page.keyboard.press('Space');await page.keyboard.press('F4');await page.waitForFunction(()=>window.xtankDiagnostics().controls.selectedItem===4);await page.locator('#viewport canvas').click({button:'right',position:{x:500,y:350}});await page.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='radar'&&e.id==='player'),null,{timeout:15000});
  await page.keyboard.down('Control');
  try{
   await page.waitForFunction(()=>window.xtankDiagnostics?.().events.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:45000});
  }finally{await page.keyboard.up('Control');}
  for(const selector of ['.classic-hud-left','.classic-hud-right','.classic-radar-frame','.classic-weapon-console','#hudWeaponIcon svg','#hudItemIcon svg']){if(await page.locator(selector).count()!==1)throw Error('Classic battle UI missing '+selector);}await page.screenshot({path:'test-results/web-battle.png',fullPage:true});
  if(errors.length)throw Error('Browser errors: '+errors.join(' | '));
  // Desktop assertions and evidence are complete. Release its active WebGL
  // context before testing a separate mobile device on shared software GPU.
  await page.close();
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const mobile=await mobileContext.newPage();
  const mobileErrors=[];mobile.on('pageerror',error=>mobileErrors.push(error.message));
  await mobile.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await mobile.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
  await mobile.locator('#graphicsQuality').selectOption('low');
  await mobile.locator('#startButton').click();
  await mobile.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.4,null,{timeout:45000});
  if(await mobile.locator('#touchControls').isHidden())throw Error('Mobile controls hidden on touchscreen');
  const shownSlots=await mobile.locator('#weaponList .slot:visible').count();
  if(shownSlots!==1)throw Error('Portrait HUD obstructs battlefield with '+shownSlots+' weapon cards');
  await mobile.locator('#touchCameraButton').tap();
  await mobile.waitForFunction(()=>window.xtankDiagnostics().view.mode===2);
  await mobile.locator('#touchCameraButton').tap();
  await mobile.waitForFunction(()=>window.xtankDiagnostics().view.mode===4);
  const beforeAim=await mobile.evaluate(()=>window.xtankDiagnostics().view.yaw);
  const canvas=await mobile.locator('#viewport canvas').boundingBox();
  if(!canvas)throw Error('Missing mobile WebGL canvas');
  const x=canvas.x+canvas.width*.5,y=canvas.y+canvas.height*.52;
  const cdp=await mobileContext.newCDPSession(mobile);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  try{
   for(let i=1;i<=6;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*20,y,id:1}]});
    await mobile.waitForTimeout(35);
   }
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  const afterAim=await mobile.evaluate(()=>window.xtankDiagnostics().view.yaw);
  const turn=Math.atan2(Math.sin(afterAim-beforeAim),Math.cos(afterAim-beforeAim));
  if(Math.abs(turn)<.25)throw Error('Touch camera swipe did not rotate first-person view: '+JSON.stringify({beforeAim,afterAim}));
  await mobile.evaluate(()=>{
   const target=document.querySelector('[data-touch="fire"]');
   window.__xtankMobileTapEvents=[];
   for(const name of ['pointerdown','pointerup','click'])target.addEventListener(name,e=>{
    window.__xtankMobileTapEvents.push({name,at:performance.now(),pointerType:e.pointerType||null});
   });
  });
  await mobile.locator('[data-touch="fire"]').tap();
  try{
   await mobile.waitForFunction(()=>window.xtankDiagnostics()?.events?.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:12000});
  }catch(error){
   const state=await mobile.evaluate(()=>{
    const d=window.xtankDiagnostics();
    return {tapEvents:window.__xtankMobileTapEvents,paused:d.paused,firstPerson:d.view,
     matchTick:d.match?.tick,player:d.match?.tanks?.[0],fireEvents:d.events.filter(e=>e.type==='fire').slice(-10),
     errors:d.events.filter(e=>e.type==='death'&&e.id==='player').slice(-5)};
   });
   console.error('MOBILE_FIRE_DEBUG',JSON.stringify(state).slice(0,3200));
   await mobile.screenshot({path:'test-results/mobile-fire-failure.png'});
   throw error;
  }
  if(mobileErrors.length)throw Error('Mobile JS exceptions: '+mobileErrors.join(' | '));
  await mobile.screenshot({path:'test-results/mobile-touch-aim.png'});
  await mobileContext.close();
  const landscapeContext=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const landscape=await landscapeContext.newPage();
  await landscape.addInitScript(()=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({
   slots:[null,null,null,null,null,null,'radar_ping']
  })));
  await landscape.goto(url,{waitUntil:'domcontentloaded'});
  await landscape.locator('#graphicsQuality').selectOption('low');
  await landscape.locator('#startButton').tap();
  await landscape.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:45000});
  await landscape.locator('#touchItemButton').tap();
  await landscape.waitForFunction(()=>{
   const s=window.xtankDiagnostics();
   return s.controls.selectedItem===7&&s.match.tanks[0].itemSlots[6]==='radar_ping'&&
    document.querySelector('#touchItemButton').textContent.startsWith('7 ');
  });
  await landscape.waitForFunction(()=>document.querySelector('#touchItemState').textContent==='就緒 · ×999');
  await landscape.locator('#touchUseItem').tap();
  await landscape.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='radar'&&e.id==='player'));
  await landscape.waitForFunction(()=>{
   const status=document.querySelector('#touchItemState').textContent;
   const use=document.querySelector('#touchUseItem');
   return use.disabled&&/^冷卻 \d+ 秒 · ×998$/u.test(status);
  });
  const surface=await landscape.locator('#viewport canvas').boundingBox();
  const touch=await landscape.locator('.touch-actions').boundingBox();
  if(!surface||!touch||touch.y<surface.y+surface.height*.5)throw Error('Landscape touch actions obstruct the central aim area');
  if(await landscape.locator('#weaponList').isVisible()||await landscape.locator('#itemList').isVisible())
   throw Error('Landscape equipment strips obstruct the aim area');
  await landscape.screenshot({path:'test-results/mobile-landscape-slot7.png'});
  await landscapeContext.close();
  const fallback=await browser.newPage();
  await fallback.addInitScript(()=>{
   const getContext=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    return ['webgl','webgl2','experimental-webgl'].includes(type)?null:getContext.call(this,type,...args);
   };
  });
  await fallback.goto(url.split('?')[0],{waitUntil:'domcontentloaded'});
  await fallback.getByRole('button',{name:'以遊客身分練習'}).click();
  if(!(await fallback.locator('#startupWarning').isVisible())||!(await fallback.locator('#startButton').isDisabled()))
   throw Error('WebGL fallback must explain why battle is disabled');
  await fallback.close();
  console.log('PASS: desktop WebGL game and mobile first-person touch turning/fire.');
 }catch(error){
  console.error(error);
  try{if(browser){const p=browser.contexts().flatMap(c=>c.pages()).find(p=>!p.isClosed());if(p){console.error('DIAGNOSTICS',JSON.stringify(await p.evaluate(()=>window.xtankDiagnostics?.()))?.slice(0,2500));await p.screenshot({path:'test-results/web-battle-failure.png'});}}}catch(e){console.error('Screenshot error:',e.message)}
  process.exitCode=1;
 }
 finally{if(browser)await browser.close();server.kill('SIGTERM');}
})().catch(error=>{console.error(error);process.exitCode=1;});
