'use strict';
// Standalone signed-in UI acceptance with isolated Auth and vehicle fixtures.
const {spawn}=require('node:child_process'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const port=process.env.XTANK_QA_PORT||'4269',url='http://127.0.0.1:'+port+'/Xtank/';
const X='00000000-0000-4000-8000-000000000011', M='00000000-0000-4000-8000-000000000012';
async function mountFixture(page){
 const uid='00000000-0000-4000-8000-000000000001',writes=[];
 const vehicles=[
  {vehicle_id:X,tank_id:'X',name:'Fixture X',upgrades:{attack:2},weapons:['hurricane'],items:[],is_selected:false},
  {vehicle_id:M,tank_id:'M',name:'Fixture M',upgrades:{collision:4},weapons:['hurricane'],items:[],is_selected:false}
 ];
 let points=1;
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
 const catalog={weapons:[{weapon_id:'hurricane',display_name:'颶風砲'},{weapon_id:'plasma',display_name:'電漿炮'}],items:[],offers:[]};
 await page.route('**/*',route=>{
  const host=new URL(route.request().url()).hostname;
  return host==='127.0.0.1'||host==='fanffwnhkxpfhttylntw.supabase.co'?route.fallback():route.abort();
 });
 await page.route('https://fanffwnhkxpfhttylntw.supabase.co/**',route=>{
  const req=route.request(),path=new URL(req.url()).pathname,data=req.postDataJSON?.()||{};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  let json={ok:true},status=200;
  if(path==='/auth/v1/token')json={access_token:'local-only',refresh_token:'local-only-renew',expires_in:3600,user:{id:uid,is_anonymous:false}};
  else if(path.endsWith('/xtank_player_api')){
   if(data.p_action==='catalog')json=catalog;
   else if(data.p_action==='dashboard')json={profile:{player_id:uid,display_name:'Fixture'},progress:{level:1,unspent_points:points},
    wallet:[],stats:{},inventory:[],settings:{master_volume:0,graphics_quality:'low',keybindings:{a:'KeyA'}},tanks:[],loadouts:[],slots:[],upgrades:[]};
  }else if(path.endsWith('/xtank_vehicle_api')){
   if(data.p_action==='list')json={vehicles,points};
   else{
    const v=data.p_payload||{};const tank=vehicles.find(t=>t.vehicle_id===v.vehicle_id);
    if(!tank)throw Error('Fixture received unowned id');
    writes.push({action:data.p_action,...v});
    if(data.p_action==='equip'){tank.weapons=[...(v.weapons||[])];tank.items=[...(v.items||[])];}
    if(data.p_action==='upgrade'){tank.upgrades[v.attribute]=(tank.upgrades[v.attribute]||0)+1;points--;}
    if(data.p_action==='select')vehicles.forEach(t=>{t.is_selected=t===tank});
   }
  }else if(path.endsWith('/xtank_lobby_chat'))json=[];
  else if(path.endsWith('/xtank_admin_api')){status=403;json={message:'not admin'};}
  return route.fulfill({status,json,headers});
 });
 return {writes,vehicles};
}
(async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 try{
  for(let n=0;;n++){try{if((await fetch(url)).ok)break}catch{}if(n>=60)throw Error('Build the app first');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-compositing']});
  const results=[];
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   const mobile=viewport.width===390,p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',deviceScaleFactor:1});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const fixture=await mountFixture(p);
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.locator('#xtankAuthForm input[name=email]').fill('fixture@example.test');
   await p.locator('#xtankAuthForm input[name=password]').fill('local-fixture-password');
   await p.locator('#xtankAuthForm button[value=login]').click();
   const rear=p.locator('#rosterPreview button[data-preview-angle="rear"]');
   if(mobile)await rear.tap();else{await rear.focus();await p.keyboard.press('Enter');}
   assert.equal(await rear.getAttribute('aria-pressed'),'true');
   await p.evaluate(()=>window.qaOriginalGarage=document.querySelector('#rosterPreview canvas'));
   const card=id=>p.locator('[data-focus-vehicle="'+id+'"]');
   if(mobile)await card(M).tap();else await card(M).click();
   await p.locator('.vehicle-detail h2').filter({hasText:'Fixture M'}).waitFor();
   const first=await p.evaluate(()=>{const root=document.getElementById('rosterPreview');
    return {angle:root.dataset.previewAngle||null,same:root.querySelector('canvas')===window.qaOriginalGarage};});
   if(mobile){await card(X).tap();await card(M).tap();}
   else{await card(X).focus();await p.keyboard.press('Enter');await card(M).focus();await p.keyboard.press('Enter');}
   assert.deepEqual(fixture.writes,[],'preview-only card selection must not write');
   assert.match(await p.locator('.vehicle-detail .upgrade-line').filter({hasText:'碰撞傷害'}).innerText(),/4\/10/);
   const comparison=await p.evaluate(()=>{const root=document.getElementById('rosterPreview'),canvas=root.querySelector('canvas');
    return {angle:root.dataset.previewAngle||null,pressed:root.querySelector('[data-preview-angle="rear"]').getAttribute('aria-pressed'),
      focus:document.activeElement?.dataset.focusVehicle||null,highlight:document.querySelector('.vehicle-card.is-focused')?.dataset.focusVehicle,
      same:canvas===window.qaOriginalGarage,count:root.querySelectorAll('canvas').length,width:canvas.width,height:canvas.height};});

   const form=p.locator('[data-equip="'+M+'"]');
   await form.locator('xpath=..').locator('summary').click();
   await form.locator('input[value="plasma"]').check();
   await form.locator('input[value="hurricane"]').uncheck();
   await form.locator('button[type="submit"]').click();
   await p.waitForFunction(()=>document.getElementById('xtankAccountStatus')?.textContent==='裝備已儲存');
   await p.locator('[data-upgrade="'+M+':collision"]').click();
   await p.waitForFunction(()=>document.getElementById('xtankAccountStatus')?.textContent==='升級成功');
   assert.match(await p.locator('.vehicle-detail .upgrade-line').filter({hasText:'碰撞傷害'}).innerText(),/5\/10/);
   assert.deepEqual(fixture.vehicles[0].weapons,['hurricane']);
   assert.deepEqual(fixture.vehicles[0].upgrades,{attack:2});
   await p.locator('[data-enter="'+M+'"]').click();
   await p.locator('.lobby-heading').waitFor();
   await p.locator('#hubGarageButton').click();
   await p.locator('#rosterPreview canvas').waitFor();
   const reset=await p.evaluate(()=>({angle:document.getElementById('rosterPreview').dataset.previewAngle||null,
    oldConnected:window.qaOriginalGarage.isConnected,count:document.querySelectorAll('#rosterPreview canvas').length}));
   await p.locator('#xtankAccountClose').click();
   await p.locator('#lobbyCreateToggle').click();
   await p.locator('#roomCapacity').selectOption('2');await p.locator('#modeSelect').selectOption('FFA');
   await p.locator('#makeRoomButton').click();await p.locator('#localRoomSeats .local-seat').first().waitFor();
   await p.locator('#startButton').click();await p.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3);
   const started=await p.evaluate(()=>{const t=window.xtankDiagnostics().match.tanks.find(t=>t.id==='player');
    return {kind:t.kind,weapon:t.weapon,collision:t.upgrades.collision};});
   assert.deepEqual(errors,[]);results.push({width:viewport.width,first,comparison,reset,started,writes:fixture.writes});
   await p.close();
  }
  console.log(JSON.stringify(results));
  for(const {width,first,comparison,reset,started,writes} of results){
   assert.deepEqual(first,{angle:'rear',same:true});
   assert.equal(comparison.angle,'rear');assert.equal(comparison.pressed,'true');
   assert.equal(comparison.highlight,M);
   if(width===1366)assert.equal(comparison.focus,M);
   assert.ok(comparison.same&&comparison.count===1&&comparison.width>100&&comparison.height>100);
   assert.deepEqual(reset,{angle:null,oldConnected:false,count:1});
   assert.deepEqual(started,{kind:'M',weapon:'plasma',collision:5});
   assert.deepEqual(writes,[{action:'equip',vehicle_id:M,weapons:['plasma'],items:[]},
    {action:'upgrade',vehicle_id:M,attribute:'collision'},{action:'select',vehicle_id:M}]);
  }
  console.log('PASS signed comparison angle/focus/one canvas, correct tank-specific equip and upgrade, explicit reset and actual local match');
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
