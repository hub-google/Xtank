'use strict';
// Standalone; authentication and vehicle RPCs are isolated fixtures.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4243';
const url='http://127.0.0.1:'+port+'/Xtank/';

async function installAccountFixture(page,level){
 const id='00000000-0000-4000-8000-000000000001',vehicleId='00000000-0000-4000-8000-000000000011';
 const profile={player_id:id,display_name:'Local fixture'};
 const vehicle={vehicle_id:vehicleId,tank_id:'X',name:'QA collision',upgrades:{collision:level},weapons:['hurricane'],items:[],is_selected:false};
 const dashboard={profile,progress:{level:1,total_xp:0,unspent_points:0},wallet:[],stats:{matches_played:0,wins:0,kills:0},inventory:[],settings:{master_volume:0,graphics_quality:'low'},tanks:[],loadouts:[],slots:[],upgrades:[]};
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
 await page.route('**/*',route=>{
  const host=new URL(route.request().url()).hostname;
  return host==='127.0.0.1'||host==='fanffwnhkxpfhttylntw.supabase.co'?route.fallback():route.abort();
 });
 await page.route('https://fanffwnhkxpfhttylntw.supabase.co/**',route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  const data=req.postDataJSON?.()||{};
  let json={ok:true},status=200;
  if(path==='/auth/v1/token')json={access_token:'local-only',refresh_token:'local-only-renew',expires_in:3600,user:{id,is_anonymous:false}};
  else if(path.endsWith('/xtank_player_api')&&data.p_action==='dashboard')json=dashboard;
  else if(path.endsWith('/xtank_player_api')&&data.p_action==='catalog')json={weapons:[],items:[],offers:[]};
  else if(path.endsWith('/xtank_vehicle_api')){
   if(data.p_action==='select')vehicle.is_selected=true;
   if(data.p_action==='list')json={vehicles:[vehicle],points:0};
  }else if(path.endsWith('/xtank_lobby_chat'))json=[];
  else if(path.endsWith('/xtank_admin_api')){status=403;json={message:'not admin'};}
  return route.fulfill({status,json,headers});
 });
}

(async()=>{
 let browser,server;
 try{
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let n=0;;n++){try{if((await fetch(url)).ok)break;}catch{}if(n===59)throw Error('Build web before running this check');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-compositing','--disable-dev-shm-usage']});
  const checks=[];
  for(const [width,height,rule,level] of [[1366,768,'growth',3],[390,844,'growth',3],[320,568,'growth',3],[1366,768,'standard',3],[390,844,'growth',0]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<768,hasTouch:width<768,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await installAccountFixture(page,level);
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#xtankAuthForm input[name=email]').fill('someone@example.test');
   await page.locator('#xtankAuthForm input[name=password]').fill('local-fixture-password');
   await page.locator('#xtankAuthForm button[value=login]').click();
   await page.locator('[data-enter]').waitFor();
   const garage=await page.locator('.upgrade-line').filter({hasText:'碰撞傷害'}).innerText();
   assert.match(garage,new RegExp(level+'/10'));
   await page.locator('[data-enter]').click();
   await page.locator('.lobby-heading').waitFor();
   await page.locator('#lobbyCreateToggle').click();
   await page.locator('#roomCapacity').selectOption('2');
   await page.locator('#modeSelect').selectOption('FFA');
   await page.locator('#ruleClass').selectOption(rule);
   await page.locator('#makeRoomButton').click();
   await page.locator('#localRoomSeats .local-seat').first().waitFor();
   await page.locator('#startButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3&&document.getElementById('matchInfo').textContent.includes('2 台坦克'));
   const state=await page.evaluate(()=>{
    const {tanks}=window.xtankDiagnostics().match;
    const badge=document.querySelector('#hudCollisionUpgrade'),r=badge?.getBoundingClientRect(),stats=document.querySelector('#hud .stats').getBoundingClientRect();
    const touch=document.getElementById('touchControls').getBoundingClientRect();
    return {level:tanks.find(t=>t.id==='player')?.upgrades?.collision??0,text:badge?.textContent||'',visible:!!r&&r.width>0&&r.height>0,
      inside:!!r&&r.left>=stats.left&&r.right<=stats.right&&r.top>=stats.top&&r.bottom<=stats.bottom&&r.right<=innerWidth,aboveTouch:!!r&&(!touch.height||r.bottom<=touch.top),
      status:document.getElementById('statusText').innerText};
   });
   const expected=rule==='growth'?level:0;
   assert.equal(state.level,expected);
   assert.deepEqual(errors,[]);
   checks.push({width,rule,level,...state,expected});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.goto(url+'?qa_guest=1',{waitUntil:'domcontentloaded'});
  await page.selectOption('#graphicsQuality','low');
  await page.selectOption('#roomCapacity','2');
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3);
  assert.equal(await page.locator('#hudCollisionUpgrade').isVisible(),false);
  await page.close();
  // Browser socket interception supplies an existing-shaped growth snapshot
  // from a local engine, never from an official/public game or any account.
  const {Game}=await import('../src/simulation.js');
  const roleChecks=[];
  for(const spectator of [false,true]){
   const page=await browser.newPage({viewport:{width:1366,height:768}});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   const match=new Game({mode:'FFA',mapId:'desk',size:2,seed:121});
   match.tanks[0].upgrades={collision:7};match.tanks[1].upgrades={collision:3};
   const slotId=match.tanks[spectator?0:1].id;
   await page.routeWebSocket('ws://127.0.0.1:4287/',socket=>{
    socket.onMessage(raw=>{
     if(JSON.parse(String(raw)).type!==(spectator?'SPECTATE':'JOIN'))return;
     const common={mode:'FFA',mapId:'desk',roomId:'ABC123',roundId:'mock-round-local'};
     socket.send(JSON.stringify({type:'START',...common,slotId,ruleClass:'growth',spectator,official:true,allowedWeapons:['hurricane']}));
     socket.send(JSON.stringify({type:'SNAPSHOT',...common,tick:.5,time:60,score:[0,0],target:null,flag:match.flag,
      tanks:match.tanks,projectiles:[],smokes:[],repairFields:[],events:[],ended:false}));
    });
   });
   await page.goto(url+'?qa_guest=1',{waitUntil:'domcontentloaded'});
   await page.selectOption('#graphicsQuality','low');
   await page.locator('#advancedNetworkSetup summary').click();
   await page.locator('#serverAddress').fill('ws://127.0.0.1:4287/');
   await page.locator('#roomCode').fill('ABC123');
   await page.locator(spectator?'#spectateRoomButton':'#joinRoomButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick===.5&&document.getElementById('matchInfo').textContent.includes('2 台坦克'));
   const role={spectator,visible:await page.locator('#hudCollisionUpgrade').isVisible(),text:await page.getByText(/^碰撞傷害 Lv\./).allTextContents()};
   roleChecks.push(role);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log(JSON.stringify({checks,roleChecks}));
  for(const result of checks){
   assert.equal(result.visible,result.expected>0,JSON.stringify(result));
   if(result.expected>0){assert.equal(result.text,'碰撞傷害 Lv.'+result.expected);assert.ok(result.inside&&result.aboveTouch&&result.status,JSON.stringify(result));}
  }
  assert.deepEqual(roleChecks,[{spectator:false,visible:true,text:['碰撞傷害 Lv.3']},{spectator:true,visible:false,text:[]}]);
  console.log('PASS authenticated growth battle shows the actual collision upgrade; no unowned/standard/guest value');
 }finally{await browser?.close();server?.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
