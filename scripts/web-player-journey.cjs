const assert=require('node:assert/strict');
async function verifyPlayerJourney(browser,url){
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const uid='00000000-0000-4000-8000-000000000001',vid='00000000-0000-4000-8000-000000000011';let vehicles=[],points=1;
 const dashboard=()=>({profile:{player_id:uid,display_name:'QA'},progress:{level:1,total_xp:0,unspent_points:points},wallet:[{currency_code:'COIN',balance:100}],stats:{matches_played:0,wins:0,kills:0},inventory:[],settings:{master_volume:.7,graphics_quality:'low',keybindings:{a:'KeyA'}},tanks:[],loadouts:[],slots:[],upgrades:[]});
 const catalog={weapons:[{weapon_id:'hurricane',display_name:'颶風砲'}],items:[{item_id:'repair',display_name:'維修'}],offers:[{offer_id:'offer1',offer_key:'repair',item_id:'repair',quantity:1,unit_price:10,currency_code:'COIN'}]};
 await page.route('https://fanffwnhkxpfhttylntw.supabase.co/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname;const data=req.postDataJSON?.()||{};let json={},status=200;
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}});
 if(path==='/auth/v1/token')json={access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:{id:uid,is_anonymous:false}};
 else if(path.endsWith('/xtank_player_api'))json=data.p_action==='dashboard'?dashboard():data.p_action==='catalog'?catalog:{ok:true};
 else if(path.endsWith('/xtank_vehicle_api')){const p=data.p_payload||{};if(data.p_action==='create')vehicles.push({vehicle_id:vid,tank_id:p.tank_id,name:p.name,upgrades:{},weapons:['hurricane'],items:[],is_selected:false});if(data.p_action==='select')vehicles[0].is_selected=true;if(data.p_action==='upgrade'){vehicles[0].upgrades[p.attribute]=1;points--;}json=data.p_action==='list'?{vehicles,points}:{ok:true};}
 else if(path.endsWith('/xtank_lobby_chat'))json=[];
 else if(path.endsWith('/xtank_admin_api')){status=403;json={message:'not admin'};}
 else json={ok:true};
 await route.fulfill({status,json,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
 });
 try{
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#xtankAuthForm').waitFor();await page.locator('#xtankAuthForm input[name=email]').fill('qa@example.test');await page.locator('#xtankAuthForm input[name=password]').fill('qa-password');await page.screenshot({path:'test-results/new-login.png'});await page.locator('#xtankAuthForm button[value=login]').click();
 await page.locator('#vehicleCreate').waitFor();await page.locator('#vehicleCreate input[name=name]').fill('QA Tank');await page.locator('#vehicleCreate button[type=submit]').click();await page.locator('[data-enter]').waitFor();await page.locator('[data-upgrade$=":speed"]').click();await page.waitForFunction(()=>document.querySelector('[data-upgrade$=":speed"]')?.disabled===true);await page.screenshot({path:'test-results/new-hangar.png'});
 await page.locator('[data-enter]').click();await page.locator('.lobby-heading').waitFor();await page.locator('#xtankAccountOverlay').waitFor({state:'hidden'});assert.equal(await page.locator('#lobbyVehicleName').textContent(),'QA Tank / X-TANK');await page.screenshot({path:'test-results/new-lobby.png'});
 await page.locator('#hubShopButton').click();await page.locator('#shopCategory').waitFor();await page.screenshot({path:'test-results/new-shop.png'});await page.locator('#xtankAccountClose').click();
 await page.locator('#lobbyCreateToggle').click();await page.locator('#roomCapacity').selectOption('4');await page.locator('#modeSelect').selectOption('FFA');await page.locator('#serverAddress').evaluate(e=>e.value='');await page.screenshot({path:'test-results/new-create.png'});await page.locator('#makeRoomButton').click();await page.locator('#localRoomSeats .local-seat').first().waitFor();assert.equal(await page.locator('#localRoomSeats .local-seat').count(),4);await page.screenshot({path:'test-results/new-room.png'});await page.locator('#startButton').click();await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.3);assert.equal(await page.evaluate(()=>window.xtankDiagnostics().match.tanks.length),4);assert.deepEqual(errors,[]);console.log('PASS public player journey (mock account API): login, create, upgrade, select, lobby, store, four-seat local room and battle');
 }finally{await context.close();}
}
module.exports={verifyPlayerJourney};
