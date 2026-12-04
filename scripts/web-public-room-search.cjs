'use strict';
// Standalone browser acceptance using an isolated localhost LAN server only.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {createHost}=require('../server/host.cjs');
const port=process.env.XTANK_QA_PORT||'4199';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

(async()=>{
 let host,browser,server;
 const errors=[];
 try{
  host=await createHost({host:'127.0.0.1',port:0});
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===65)throw Error('Build browser and server before running this check');await wait(200);}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  async function session(name,mobile=false){
   const context=await browser.newContext(mobile?
    {viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true}:
    {viewport:{width:1366,height:768}});
   const page=await context.newPage();
   page.on('pageerror',error=>errors.push(name+': '+error.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
   if(!await page.locator('#onlineOptions').evaluate(e=>e.open))await page.locator('#onlineOptions summary').click();
   await page.locator('#advancedNetworkSetup summary').click();
   await page.locator('#serverAddress').fill('ws://127.0.0.1:'+host.port);
   await page.locator('#playerName').fill(name);
   return page;
  }
  async function create(page,name,password=''){
   await page.locator('#roomName').fill(name);
   await page.locator('#createRoomPassword').fill(password);
   await page.locator('#makeRoomButton').click();
   await page.waitForFunction(()=>document.querySelector('#roomCode').value.length===6);
   return page.locator('#roomCode').inputValue();
  }
  async function list(page){
   await page.locator('#listRoomsButton').click();
   await page.locator('#publicRoomList').waitFor({state:'visible'});
  }
  const desktop=await session('Desktop browser');
  await list(desktop);
  assert.match(await desktop.locator('#publicRoomList').innerText(),/沒有開放中的公開房間/);
  const creator=await session('Host browser');
  const code=await create(creator,'Circuit 桌面公開場');
  const other=await session('Other host');
  await create(other,'Chess 公開場');
  const privateHost=await session('Private host');
  const hiddenCode=await create(privateHost,'Circuit PRIVATE 測試','local-fixture-only');
  await list(desktop);
  const results=desktop.locator('#publicRoomList');
  await results.getByRole('button',{name:/Circuit 桌面公開場/}).waitFor({state:'visible'});
  assert.equal(await results.getByRole('button').count(),2);
  assert.ok(!(await results.innerText()).includes(hiddenCode));
  assert.doesNotMatch(await results.innerText(),/PRIVATE/);
  const search=desktop.getByRole('searchbox',{name:'搜尋公開房間'});
  console.log('LAN lists two public rooms and omits password room; desktop search control count:',await search.count());
  assert.equal(await search.count(),1,'public room list requires name/code search');
  await search.fill('  CIRCUIT  ');
  assert.equal(await results.getByRole('button').count(),1);
  assert.match(await results.getByRole('button').first().innerText(),new RegExp(code));
  await search.fill('nonexistent');
  assert.match(await results.innerText(),/找不到符合搜尋的公開房間/);
  assert.doesNotMatch(await results.innerText(),/沒有開放中的公開房間/);
  await list(desktop);
  await desktop.waitForFunction(()=>document.querySelector('#networkStatus').textContent.includes('已取得 2'));
  assert.equal(await search.inputValue(),'nonexistent');
  await search.fill('');
  assert.equal(await results.getByRole('button').count(),2);
  // Delay a genuine LAN reply, not a synthetic list, while the address changes.
  const late=await session('Address switch');
  let releaseReply;
  const held=new Promise(resolve=>{
   releaseReply=resolve;
  });
  await late.routeWebSocket(url=>url.port===String(host.port),ws=>{
   const wire=ws.connectToServer();
   wire.onMessage(message=>{
    if(JSON.parse(message.toString()).type==='ROOMS')releaseReply(()=>ws.send(message));
    else ws.send(message);
   });
  });
  await late.locator('#listRoomsButton').click();
  const sendReply=await Promise.race([held,wait(10000).then(()=>{throw Error('Did not receive genuine prior-server rooms');})]);
  await late.locator('#serverAddress').fill('ws://127.0.0.1:1');
  sendReply();
  await wait(120);
  assert.ok(await late.locator('#publicRoomList').isHidden(),'late prior-server reply must not repopulate rooms');
  console.log('PASS genuine delayed prior-server room list remains hidden after switch');
  const mobile=await session('Mobile browser',true);
  await list(mobile);
  const mobileSearch=mobile.getByRole('searchbox',{name:'搜尋公開房間'});
  await mobileSearch.fill(code.slice(0,5).toLowerCase());
  const matches=mobile.locator('#publicRoomList').getByRole('button');
  assert.equal(await matches.count(),1);
  assert.match(await matches.first().innerText(),new RegExp(code));
  const searchRect=await mobileSearch.boundingBox();
  const networkFits=await mobile.locator('#onlineOptions').evaluate(e=>e.scrollWidth<=e.clientWidth+1);
  assert.ok(networkFits,'LAN controls must not scroll horizontally on mobile');
  assert.ok(searchRect&&searchRect.x>=0&&searchRect.x+searchRect.width<=391,'search must fit 390px touch viewport');
  await matches.first().tap();
  await mobile.waitForFunction(()=>document.querySelector('#roomPeople').textContent.includes('Mobile browser'));
  await creator.waitForFunction(()=>document.querySelector('#roomPeople').textContent.includes('Mobile browser'));
  assert.deepEqual(errors,[]);
  console.log('PASS desktop by room name, 390px touch by partial room code, distinguish empty/no matches, keep filter on refresh, clear to reset, join confirmed by both LAN sessions.');
 }finally{
  if(browser)await browser.close();
  if(server)server.kill('SIGTERM');
  if(host)await host.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
