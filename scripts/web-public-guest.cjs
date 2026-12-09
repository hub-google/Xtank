// Public-path acceptance: no localhost-only ?qa_guest=1 bypass, no API mocks.
// A visitor may play AI; store and permanent rewards remain unavailable.
'use strict';
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
(async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser,page;
 const url='http://127.0.0.1:4173/Xtank/';
 fs.mkdirSync('test-results',{recursive:true});
 try{
  for(let n=0;n<60;n++){try{if((await fetch(url)).ok)break;}catch{}if(n===59)throw Error('Preview unavailable');await new Promise(done=>setTimeout(done,300));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#xtankAuthForm').waitFor({state:'visible'});
  await page.screenshot({path:'test-results/player-first-login.png'});
  const guestBox=await page.locator('#xtankGuestContinue').boundingBox(),loginBox=await page.locator('#xtankAuthForm').boundingBox();
  assert.ok(guestBox&&loginBox&&guestBox.y<loginBox.y,'guest entry should be above login');
  await page.locator('#xtankGuestContinue').click();
  await page.locator('#xtankAccountOverlay').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.body.classList.contains('xtank-lobby-locked')),false);
  await page.locator('.lobby-heading').waitFor({state:'visible'});
  assert.equal(await page.locator('.lobby-chat-details').getAttribute('open'),null);
  assert.equal(await page.locator('#globalChatInput').isDisabled(),await page.locator('#globalChatSend').isDisabled());
  await page.locator('[data-mode="FLAG_HOLD"]').click();
  assert.equal(await page.locator('[data-mode="FLAG_HOLD"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.lobby-create').isVisible(),false,'choosing a mode should not force room creation');
  await page.locator('[data-mode="TDM"]').click();
  await page.locator('#mapSelect').selectOption('railway');
  await page.screenshot({path:'test-results/player-first-lobby.png'});
  await page.locator('#lobbyQuickStart').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.35,null,{timeout:40000});
  assert.equal(await page.evaluate(()=>window.xtankDiagnostics().match.mode),'TDM');
  await captureBattleScreenshot(page,{path:'test-results/player-first-quick-battle.png',timeout:60000});
  await page.keyboard.press('Escape');await page.locator('#pauseHomeButton').click();
  await page.locator('#lobbyCreateToggle').click();
  await page.locator('[data-mode="TDM"]').click();
  await page.locator('#roomCapacity').selectOption('4');
  await page.locator('#roomTeamCount').selectOption('2');
  await page.locator('#roomMinutes').fill('1');
  await page.locator('#makeRoomButton').click();
  await page.locator('.lobby-local-room').waitFor({state:'visible'});
  assert.equal(await page.locator('#localRoomSeats .local-seat').count(),4);
  await page.waitForFunction(()=>document.querySelector('.lobby-quick').classList.contains('lobby-room-preview-only'));
  assert.equal(await page.locator('#lobbyQuickStart').isHidden(),true);
  assert.equal(await page.locator('.lobby-quick .map-preview').isVisible(),true);
  await page.locator('#localRoomSeats select[data-local-tank="2"]').selectOption('H');
  await page.screenshot({path:'test-results/public-guest-room.png'});
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.35,null,{timeout:40000});
  const m=await page.evaluate(()=>window.xtankDiagnostics().match);
  assert.equal(m.tanks.length,4);assert.equal(m.mode,'TDM');assert.equal(m.tanks[1].kind,'H');
  assert.ok(m.time<=60&&m.time>0,'guest practice match must use real 1-minute rule');
  assert.equal(await page.evaluate(()=>localStorage.getItem('xtank_auth_session_v1')),null,'practice mode must not create a fake Auth session');
  await captureBattleScreenshot(page,{path:'test-results/public-guest-battle.png',timeout:60000});
  await page.keyboard.press('Escape');await page.locator('#pauseHomeButton').click();
  await page.locator('#hubShopButton').click();
  await page.locator('#xtankGuestShop').waitFor({state:'visible'});
  assert.match(await page.locator('#xtankGuestShop').innerText(),/正式售價：登入後查看/);
  assert.equal(await page.locator('#xtankGuestShop [data-action^="buy:"]').count(),0,'no unofficial guest purchases');
  await page.locator('#xtankGuestShopLogin').click();
  await page.locator('#xtankAuthForm').waitFor({state:'visible'});
  assert.deepEqual(errors,[]);
  console.log('PASS public-guest journey: no login, four-seat AI room, selectable NPC, battle, guest shop and official-login entry');
 }catch(error){console.error('PUBLIC_GUEST_FAIL',error);if(page)await page.screenshot({path:'test-results/public-guest-failure.png',timeout:6000}).catch(()=>{});process.exitCode=1;}
 finally{if(browser)await browser.close();server.kill('SIGTERM');}
})().catch(error=>{console.error(error);process.exitCode=1});
