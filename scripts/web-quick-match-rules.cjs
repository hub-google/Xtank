'use strict';
// Local LAN browser acceptance. No public host, account, database or release changes.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {createHost}=require('../server/host.cjs');
const port=process.env.XTANK_QA_PORT||'4204';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

(async()=>{
 let browser,host,preview;
 const errors=[];
 try{
  host=await createHost({host:'127.0.0.1',port:0});
  preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===65)throw Error('Build web and server before running the check');await delay(200);}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  async function session({name,teams,kill,mode='TDM',rule='standard',password=''}){
   const page=await browser.newPage({viewport:{width:1366,height:768}});
   const frames=[];
   page.on('pageerror',error=>errors.push(name+': '+error.message));
   page.on('websocket',ws=>ws.on('framereceived',e=>{try{frames.push(JSON.parse(String(e.payload)));}catch{}}));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#advancedNetworkSetup summary').click();
   await page.locator('#serverAddress').fill('ws://127.0.0.1:'+host.port);
   await page.locator('#playerName').fill(name);
   await page.locator('#roomName').fill(name);
   await page.locator('#modeSelect').selectOption('TDM');
   await page.locator('#roomCapacity').selectOption('4');
   await page.locator('#roomTeamCount').selectOption(String(teams));
   await page.locator('#roomKillTarget').fill(String(kill));
   await page.locator('#roomMinutes').fill('5');
   await page.locator('#ruleClass').selectOption(rule);
   await page.locator('#createRoomPassword').fill(password);
   if(mode!=='TDM')await page.locator('#modeSelect').selectOption(mode);
   return {page,frames};
  }
  async function enter(session,button){
   await session.page.locator(button).click();
   await session.page.waitForFunction(()=>document.querySelector('#roomCode').value.length===6);
   await session.page.locator('#networkLobby').waitFor({state:'visible'});
   for(let i=0;i<150&&!session.frames.some(x=>x.type==='LOBBY');i++)await delay(50);
   const joined=session.frames.find(x=>x.type==='JOINED'),lobby=session.frames.find(x=>x.type==='LOBBY');
   assert.ok(joined&&lobby,'browser receives real JOINED and LOBBY frames');
   return {...session,joined,lobby};
  }
  const wrongTeam=await enter(await session({name:'Wrong teams',teams:2,kill:1}),'#makeRoomButton');
  const wrongTarget=await enter(await session({name:'Wrong target',teams:4,kill:30}),'#makeRoomButton');
  const exactPrivate=await enter(await session({name:'Private',teams:4,kill:1,password:'local-only-fixture'}),'#makeRoomButton');
  const exactGrowth=await enter(await session({name:'Growth only',teams:4,kill:1,rule:'growth'}),'#makeRoomButton');
  const exact=await enter(await session({name:'Exact standard',teams:4,kill:1}),'#makeRoomButton');
  const match=await enter(await session({name:'Wants 4 and 1',teams:4,kill:1}),'#quickMatchButton');
  console.log('ACTUAL TDM QUICK MATCH',JSON.stringify({actual:match.lobby.name,teams:match.lobby.teamCount,target:match.lobby.killTarget}));
  assert.equal(match.joined.roomId,exact.joined.roomId,'quick match must not send the player to a different public game configuration');
  assert.equal(match.lobby.teamCount,4);
  assert.equal(match.lobby.killTarget,1);
  assert.notEqual(match.joined.roomId,wrongTeam.joined.roomId);
  assert.notEqual(match.joined.roomId,wrongTarget.joined.roomId);
  assert.notEqual(match.joined.roomId,exactPrivate.joined.roomId);
  assert.notEqual(match.joined.roomId,exactGrowth.joined.roomId);
  await exact.page.waitForFunction(()=>document.querySelector('#roomPeople').textContent.includes('Wants 4 and 1'));
  const created=await enter(await session({name:'Needs new room',teams:3,kill:7}),'#quickMatchButton');
  assert.equal(created.joined.host,true);
  assert.equal(created.lobby.name,'Needs new room');
  assert.equal(created.lobby.teamCount,3);
  assert.equal(created.lobby.killTarget,7);
  assert.equal(await created.page.locator('#xtankRoomSettings [name=teamCount]').inputValue(),'3');
  assert.equal(await created.page.locator('#xtankRoomSettings [name=killTarget]').inputValue(),'7');
  await created.page.locator('#xtankRoomSettings [name=killTarget]').fill('9');
  await created.page.locator('#xtankRoomSettings button[type=submit]').click();
  await created.page.waitForFunction(()=>document.querySelector('#roomDetails').textContent.includes('9 擊殺勝利'));

  for(const mode of ['FFA','FLAG_HOLD']){
   const original=await enter(await session({name:mode+' current',teams:2,kill:30,mode}),'#makeRoomButton');
   const quick=await enter(await session({name:mode+' quick',teams:4,kill:7,mode}),'#quickMatchButton');
   assert.equal(quick.joined.roomId,original.joined.roomId,mode+' ignores irrelevant TDM lobby preferences');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS exact TDM preferences, fill existing matching room, create correct host fallback, private/room-class separation and unchanged FFA/flag quick match');
 }finally{
  if(browser)await browser.close();
  if(preview)preview.kill('SIGTERM');
  if(host)await host.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
