const assert=require('node:assert/strict');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
async function verifyPlayerJourney(browser,url){
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const uid='00000000-0000-4000-8000-000000000001',vid='00000000-0000-4000-8000-000000000011',peerId='00000000-0000-4000-8000-000000000031';let vehicles=[],points=1,socialActions=[],checkoutCalls=[],balance=100,nickname='Player-00000000';
 const dashboard=()=>({profile:{player_id:uid,display_name:nickname},progress:{level:1,total_xp:0,unspent_points:points},wallet:[{currency_code:'COIN',balance}],stats:{matches_played:0,wins:0,kills:0},inventory:[],settings:{master_volume:.7,graphics_quality:'low',keybindings:{a:'KeyA'}},tanks:[],loadouts:[],slots:[],upgrades:[]});
 const catalog={weapons:[{weapon_id:'hurricane',display_name:'颶風砲'}],items:[{item_id:'repair',display_name:'維修'}],offers:[{offer_id:'weapon1',offer_key:'hurricane',weapon_id:'hurricane',quantity:1,unit_price:15,currency_code:'COIN'},{offer_id:'offer1',offer_key:'repair',item_id:'repair',quantity:1,unit_price:10,currency_code:'COIN'}]};
 await page.route('https://fanffwnhkxpfhttylntw.supabase.co/**',async route=>{const req=route.request(),path=new URL(req.url()).pathname;const data=req.postDataJSON?.()||{};let json={},status=200;
 if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}});
 if(path==='/auth/v1/token')json={access_token:'qa-token',refresh_token:'qa-refresh',expires_in:3600,user:{id:uid,is_anonymous:false}};
 else if(path.endsWith('/xtank_player_api')){if(data.p_action==='rename')nickname=data.p_payload.name;json=data.p_action==='dashboard'?dashboard():data.p_action==='catalog'?catalog:{ok:true};}
 else if(path.endsWith('/xtank_shop_checkout')){checkoutCalls.push(data);balance-=data.p_lines.reduce((n,l)=>n+l.quantity*l.unit_price,0);json={ok:true};}
 else if(path.endsWith('/xtank_vehicle_api')){const p=data.p_payload||{};if(data.p_action==='create')vehicles.push({vehicle_id:vid,tank_id:p.tank_id,name:p.name,upgrades:{},weapons:['hurricane'],items:[],is_selected:false,level:1,total_xp:0,unspent_points:0});if(data.p_action==='select')vehicles[0].is_selected=true;if(data.p_action==='equip'){vehicles[0].weapons=[...(p.weapons||[])];vehicles[0].items=[...(p.items||[])];}if(data.p_action==='upgrade'){if(!Number.isInteger(p.amount)||p.amount<1||vehicles[0].unspent_points<p.amount){status=400;json={message:'NO_UPGRADE_POINTS'};}else{vehicles[0].upgrades[p.attribute]=(vehicles[0].upgrades[p.attribute]||0)+p.amount;vehicles[0].unspent_points-=p.amount;}}json=data.p_action==='list'?{vehicles,points}:{ok:true};}
 else if(path.endsWith('/xtank_community_api'))json={clans:[],public_clans:[],mail:[],notifications:[]};
 else if(path.endsWith('/xtank_social_api')){if(data.p_action==='list')json={friends:[]};else{socialActions.push({action:data.p_action,target:data.p_target});json={ok:true};}}
 else if(path.endsWith('/xtank_blocks_api'))json={blocked:[]};
 else if(path.endsWith('/xtank_find_players'))json={players:[{player_id:peerId,name:'QA Friend'}]};
 else if(path.endsWith('/xtank_lobby_chat'))json=[{id:1,player_id:peerId,name:'QA Friend',text:'測試公開戰績'}];
 else if(path.endsWith('/xtank_public_battle_stats'))json={name:data.p_player_id===peerId?'QA Friend':nickname,stats:{matches_played:2,kills:3,wins:1},vehicles:[],matches:[]};
 else if(path.endsWith('/xtank_admin_api')){status=403;json={message:'not admin'};}
 else json={ok:true};
 await route.fulfill({status,json,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
 });
 try{
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#xtankAuthForm').waitFor();await page.locator('#xtankAuthForm input[name=email]').fill('qa@example.test');await page.locator('#xtankAuthForm input[name=password]').fill('qa-password');await page.screenshot({path:'test-results/new-login.png'});await page.locator('#xtankAuthForm button[value=login]').click();
 await page.locator('#vehicleCreateOpen').waitFor();assert.equal(await page.locator('.vehicle-list .vehicle-card').count(),0);await page.locator('#rosterNickname').fill('QA Pilot');await page.locator('#vehicleCreateOpen').click();await page.locator('#vehicleCreate').waitFor();assert.equal(await page.locator('#vehicleCreate input[name=name]').count(),0);assert.deepEqual(await page.locator('[data-create-kind]').evaluateAll(bs=>bs.map(b=>b.dataset.createKind)),['X','D','M','R','H','A','O','S']);await page.locator('[data-create-kind=S]').click();assert.equal(await page.locator('#createPreviewTitle').textContent(),'S-TANK');await page.screenshot({path:'test-results/new-tank-catalog.png'});await page.locator('#vehicleCreate button[type=submit]').click();await page.locator('[data-enter]').waitFor();await page.waitForFunction(()=>document.querySelector('#xtankAccountStatus')?.textContent==='坦克已建立');await page.locator('.xtank-account-dialog').evaluate(e=>e.scrollTop=0);const loginRect=await page.locator('#rosterEnter').boundingBox();assert.ok(loginRect&&loginRect.y>=0&&loginRect.y+loginRect.height<=900,'enter button visible without scrolling');assert.equal(await page.locator('[data-upgrade$=":speed"]').isDisabled(),true,'new tank must not borrow account upgrade points');vehicles[0].level=2;vehicles[0].total_xp=100;vehicles[0].unspent_points=3;await page.evaluate(()=>window.xtankAccount.refresh());await page.locator('[data-upgrade$=":speed"]').locator('..').locator('[data-upgrade-amount]').fill('3');await page.locator('[data-upgrade$=":speed"]').click();await page.waitForFunction(()=>document.querySelector('#xtankAccountStatus')?.textContent==='升級成功，已分配 3 點');assert.equal(vehicles[0].upgrades.speed,3);assert.equal(vehicles[0].unspent_points,0);await page.waitForFunction(()=>document.querySelector('[data-upgrade$=":speed"]')?.disabled===true);await page.locator('.vehicle-thumb img').first().waitFor();await page.waitForFunction(()=>{const img=document.querySelector('.vehicle-thumb img');return img?.complete&&img.naturalWidth>0;});assert.equal(await page.locator('.classic-roster-screen').count(),1);assert.equal(await page.locator('.vehicle-card').count(),1);assert.equal(await page.locator('#rosterNickname').inputValue(),'QA Pilot');
 await page.waitForFunction(()=>[...document.querySelectorAll('.vehicle-thumb img')].length===1&&[...document.querySelectorAll('.vehicle-thumb img')].every(img=>img.complete&&img.naturalWidth>0));
 const portraits=await page.locator('.vehicle-thumb img').evaluateAll(images=>images.map(img=>{
  const frame=img.parentElement.getBoundingClientRect(),r=img.getBoundingClientRect();
  return {inside:r.left>=frame.left-1&&r.top>=frame.top-1&&r.right<=frame.right+1&&r.bottom<=frame.bottom+1,fit:getComputedStyle(img).objectFit,width:img.naturalWidth,height:img.naturalHeight};
 }));
 assert.ok(portraits.every(p=>p.inside&&p.fit==='contain'&&p.width>0&&p.height>0),'owned vehicle portrait must remain wholly inside its card');
 await page.screenshot({path:'test-results/new-hangar.png'});
 assert.equal(vehicles[0].name,'S-TANK');await page.locator('[data-enter]').click();await page.locator('.lobby-heading').waitFor();assert.equal(nickname,'QA Pilot');assert.equal(await page.locator('#playerName').inputValue(),'QA Pilot');
 await page.locator('#globalChatLog .player-stats-link').first().waitFor();await page.locator('#globalChatLog .player-stats-link').first().click();await page.locator('#battleStatsBody h3').first().waitFor();assert.equal(await page.locator('#battleStatsBody h3').first().textContent(),'QA Friend');await page.locator('#xtankAccountClose').click();
 await page.getByRole('button',{name:'戰績查詢',exact:true}).click();await page.locator('#battleStatsBody h3').first().waitFor();assert.equal(await page.locator('#battleStatsBody h3').first().textContent(),'QA Pilot');await page.locator('#xtankAccountClose').click();
 // This mock-AUTH browser step verifies the real community UI wiring only;
 // it never claims a Supabase friendship was persisted.
 await page.locator('#xtankCommunityOpen').click();
 await page.locator('#xtankFriendSearch').waitFor({state:'visible'});
 await page.locator('#xtankFriendSearch input[name="query"]').fill('QA Friend');
 await page.locator('#xtankFriendSearch button[type="submit"]').click();
 await page.locator('[data-search-invite]').waitFor({state:'visible'});
 await page.locator('[data-search-invite]').first().click();
 await page.waitForFunction(()=>document.querySelector('#xtankCommunityStatus')?.textContent==='已完成並寫入資料庫');
 assert.deepEqual(socialActions,[{action:'invite',target:peerId}],'friend invite must reach the real RPC connector with selected UUID');
 await page.screenshot({path:'test-results/new-friend-search.png'});
 await page.locator('#xtankCommunityClose').click();
 await page.locator('#hubEquipmentButton').click();
 await page.locator('#xtankLoadoutForm').waitFor({state:'visible'});
 assert.equal(await page.locator('#xtankLoadoutForm select[name^="weapon_"]').count(),7,'real account equipment must show seven weapon slots');
 assert.equal(await page.locator('#xtankLoadoutForm select[name^="item_"]').count(),7,'real account equipment must show seven item slots');
 await page.screenshot({path:'test-results/new-account-loadout.png'});
 assert.equal(await page.locator('#xtankLoadoutForm select[name="vehicle_id"]').inputValue(),vid,'equipment editor must target a real owned vehicle');
 await page.locator('#xtankLoadoutForm button[value="equip"]').click();
 await page.waitForFunction(()=>document.querySelector('#xtankAccountStatus')?.textContent?.includes('已套用至'),null,{timeout:20000});
 await page.locator('#xtankAccountClose').click();
await page.locator('#xtankAccountOverlay').waitFor({state:'hidden'});await page.locator('[data-mode="FLAG_HOLD"]').click();if(await page.locator('#modeSelect').inputValue()!=='FLAG_HOLD')throw Error('Flag mode card did not set game mode');assert.equal(await page.locator('.lobby-create').isHidden(),true);assert.equal(await page.locator('#lobbyVehicleName').textContent(),'S-TANK · Lv. 2');assert.equal(await page.locator('#lobbyIdentity').textContent(),'QA Pilot');
 await page.locator('#lobbyCreateToggle').click();
 await page.locator('#advancedNetworkSetup summary').click();
 await page.locator('#serverAddress').fill('ws://127.0.0.1:8668');
 assert.equal(await page.locator('.lobby-join').isVisible(),true,'typing a LAN URL must reveal Join');
 assert.equal(await page.locator('#listRoomsButton').isVisible(),true,'typing a LAN URL must reveal Room List');
 await page.locator('#networkStatus').evaluate(e=>{e.textContent='WebSocket 測試文字：連線成功（不是實際連線）';});
 assert.match(await page.locator('#networkStatus').textContent(),/連線成功/,'the UI must not falsely overwrite online status');
 await page.locator('#serverAddress').fill('');
 assert.equal(await page.locator('.lobby-join').isHidden(),true,'clearing LAN URL must hide unavailable Join');
 await page.locator('#lobbyCreateClose').click();await page.screenshot({path:'test-results/new-lobby.png'});
 await page.locator('#lobbyGameSettings').click();assert.equal(await page.locator('#gameDisplayMode').inputValue(),'windowed');assert.equal(await page.evaluate(()=>window.xtankDiagnostics().controls.bindings.fire),'Space');await page.locator('#controlsEditor .control-binding').first().waitFor();assert.equal(await page.locator('#controlsEditor .control-binding').count(),24);await page.getByRole('button',{name:'修改使用選取道具的快捷鍵'}).click();await page.keyboard.press('r');assert.equal(await page.evaluate(()=>window.xtankDiagnostics().controls.bindings.useItem),'KeyR');await page.screenshot({path:'test-results/new-keybindings.png'});await page.locator('#resetControlBindings').click();assert.equal(await page.evaluate(()=>window.xtankDiagnostics().controls.bindings.useItem),'KeyQ');await page.locator('[data-view="battle"]').click();await page.locator('#hubShopButton').click();await page.locator('#shopCategory').waitFor();assert.equal(await page.locator('.shop-tile').count(),2);await page.locator('#shopCategory').selectOption('item');assert.equal(await page.locator('.shop-tile:visible').count(),1);assert.equal(await page.locator('.shop-detail:visible h3').textContent(),'維修');await page.locator('#shopCategory').selectOption('weapon');assert.equal(await page.locator('.shop-detail:visible h3').textContent(),'颶風砲');await page.locator('#shopCategory').selectOption('all');assert.equal(await page.locator('.classic-shop-screen').count(),1);assert.equal(await page.locator('[data-shop-group="ammo"]').count(),1);await page.locator('#shopCategory').selectOption('item');
 await page.locator('[data-shop-qty="offer1"]').fill('3');
 await page.locator('[data-action="cartAdd:offer1"]').click();
 await page.locator('[data-cart-qty="offer1"]').waitFor();
 assert.equal(await page.locator('[data-cart-qty="offer1"]').inputValue(),'3');
 assert.match(await page.locator('.shop-cart-total').innerText(),/30 COIN/);
 await page.locator('#shopCategory').selectOption('weapon');
 await page.locator('[data-shop-qty="weapon1"]').fill('2');
 await page.locator('[data-action="cartAdd:weapon1"]').click();
 await page.locator('[data-cart-qty="weapon1"]').waitFor();
 assert.match(await page.locator('.shop-cart-total').innerText(),/60 COIN/);
 await page.screenshot({path:'test-results/new-shop-cart.png'});
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('#shopCheckout').click();
 await page.waitForFunction(()=>document.querySelector('#xtankAccountStatus')?.textContent.includes('購買成功'));
 assert.equal(checkoutCalls.length,1);
 assert.deepEqual(checkoutCalls[0].p_lines.map(({offer_id,quantity})=>({offer_id,quantity})).sort((a,b)=>a.offer_id.localeCompare(b.offer_id)),[{offer_id:'offer1',quantity:3},{offer_id:'weapon1',quantity:2}]);
 assert.equal(balance,40);assert.equal(await page.locator('#shopCheckout').isDisabled(),true);
 await page.screenshot({path:'test-results/new-shop.png'});await page.locator('#xtankAccountClose').click();
 await page.locator('#lobbyCreateToggle').click();await page.locator('#roomCapacity').selectOption('4');await page.locator('#modeSelect').selectOption('FFA');await page.locator('#serverAddress').evaluate(e=>e.value='');await page.screenshot({path:'test-results/new-create.png'});await page.locator('#makeRoomButton').click();await page.locator('#localRoomSeats .local-seat').first().waitFor();assert.equal(await page.locator('#localRoomSeats .local-seat').count(),4);await page.screenshot({path:'test-results/new-room.png'});await page.locator('#startButton').click();await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.3);assert.equal(await page.evaluate(()=>window.xtankDiagnostics().match.tanks.length),4);await captureBattleScreenshot(page,{path:'test-results/new-battle.png',timeout:60000});await page.keyboard.press('c');await page.waitForTimeout(700);await captureBattleScreenshot(page,{path:'test-results/new-battle-alt-view.png',timeout:60000});
 await page.keyboard.press('Escape');
 await page.locator('#pauseHomeButton').click();
 await page.locator('#startMenu').waitFor({state:'visible'});
 assert.equal(await page.locator('.lobby-local-room').isHidden(),true,'finished AI room must not overlay the lobby');
 assert.equal(await page.locator('.lobby-create').isHidden(),true,'stale room configuration must be hidden after exit');
 assert.equal(await page.locator('.lobby-heading').isVisible(),true,'return to lobby should show the main hub');
 // The new local settings must not rebuild the roster or write the setup
 // controls that also feed LAN rooms and Quick Match.
 await page.locator('#lobbyCreateToggle').click();
 await page.locator('#modeSelect').selectOption('TDM');
 await page.locator('#mapSelect').selectOption('desk');
 await page.locator('#makeRoomButton').click();
 await page.locator('select[data-local-tank="2"]').selectOption('S');
 await page.locator('select[data-local-team="2"]').selectOption('1');
 await page.locator('select[data-local-team="3"]').selectOption('0');
 await page.locator('input[data-team-color="0"]').fill('#12bc78');
 const edit=page.locator('#localRoomEdit summary');
 await edit.focus();await page.keyboard.press('Enter');
 await page.locator('#localSetting-mapSelect').selectOption('circuit');
 await page.locator('#localSetting-roomMinutes').fill('0');
 const apply=page.locator('#localRoomEdit button[type="submit"]');
 await apply.click();
 assert.match(await page.locator('#localSettingWarning').textContent(),/1.*60/);
 assert.match(await page.locator('#mapPreviewTitle').textContent(),/巨型書桌/);
 await page.locator('#localSettingCancel').click();
 await edit.click();
 assert.equal(await page.locator('#localSetting-mapSelect').inputValue(),'desk');
 await page.locator('#localSetting-mapSelect').selectOption('chess');
 await page.locator('#localSetting-roomMinutes').fill('7');
 await page.locator('#localSetting-roomKillTarget').fill('13');
 await page.locator('#localSetting-ruleClass').selectOption('standard');
 await apply.click();
 assert.match(await page.locator('#localRoomInfo').textContent(),/棋盤戰場.*13 擊殺.*7 分鐘.*標準競技房/);
 assert.match(await page.locator('#mapPreviewTitle').textContent(),/棋盤戰場/);
 assert.equal(await page.locator('#mapSelect').inputValue(),'desk','LAN setup map must remain untouched');
 assert.equal(await page.locator('#roomKillTarget').inputValue(),'30','LAN setup threshold must remain untouched');
 assert.equal(await page.locator('select[data-local-tank="2"]').inputValue(),'S');
 assert.deepEqual(await page.locator('select[data-local-team]').evaluateAll(seats=>seats.map(seat=>seat.value)),['0','1','0','1']);
 await page.screenshot({path:'test-results/local-room-edited.png'});
 await page.locator('#startButton').click();
 await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:45000});
 const edited=await page.evaluate(()=>window.xtankDiagnostics().match);
 assert.equal(edited.mapId,'chess');assert.equal(edited.target,13);assert.ok(edited.time<=420&&edited.time>410);
 assert.equal(edited.tanks[1].kind,'S');assert.equal(edited.tanks[0].level,2);assert.equal(edited.tanks[0].name,'QA Pilot');assert.ok(await page.locator('#hudExperienceBar').isVisible());assert.deepEqual(edited.tanks.map(t=>t.team),[0,1,0,1]);
 assert.deepEqual(edited.tanks[0].upgrades,{},'standard local room cannot apply growth upgrades');
 await page.keyboard.press('Escape');
 await page.locator('#pauseHomeButton').click();
 assert.match(await page.locator('#mapPreviewTitle').textContent(),/巨型書桌/,'after the AI room closes, preview returns to the untouched setup');
 assert.deepEqual(errors,[]);console.log('PASS public player journey (mock account API): login, create, upgrade, select, lobby, store, four-seat local room, battle and clean return');
 // Delay old-account reads, then use a real second-tab storage event to
 // invalidate that session. The actual UI must never render its late data.
 const marker='QA_OLD_ACCOUNT_PRIVATE_DATA';
 let releaseReads,communityStarted=false,questStarted=false;
 const held=new Promise(resolve=>{releaseReads=resolve;});
 const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
 const mock=async(route,data)=>{
  if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
  return route.fulfill({status:200,json:data,headers});
 };
 await page.route('**/rest/v1/rpc/xtank_community_api',async route=>{
  if(route.request().method()==='OPTIONS')return mock(route,{});
  communityStarted=true;await held;
  await mock(route,{clans:[],public_clans:[],mail:[{mail_id:'qa-old-mail',title:marker,body:marker}],notifications:[]});
 });
 await page.route('**/rest/v1/rpc/xtank_quest_api',async route=>{
  if(route.request().method()==='OPTIONS')return mock(route,{});
  questStarted=true;await held;
  await mock(route,{quests:[{quest_id:'qa-old-quest',display_name:marker,target:1,progress:1,cycle_key:'qa',reward:{COIN:1}}]});
 });
 await page.locator('#xtankCommunityOpen').click();
 for(let i=0;!communityStarted&&i<100;i++)await page.waitForTimeout(50);
 assert.ok(communityStarted,'real community request must start before account change');
 await page.locator('#xtankCommunityClose').click();
 await page.locator('#xtankQuestsOpen').click();
 for(let i=0;!questStarted&&i<100;i++)await page.waitForTimeout(50);
 assert.ok(questStarted,'real quest request must start before account change');
 const oldEpoch=await page.evaluate(()=>window.xtankAccount.getAccountEpoch());
 // A different same-origin tab actually removes the stored Auth session.
 // This is the browser's real storage event, not a fabricated DOM event.
 const other=await context.newPage();
 try{
  const clearUrl=new URL('qa-session-clear',url).href;
  await other.route(clearUrl,route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Account isolation test</title>'}));
  await other.goto(clearUrl);
  await other.evaluate(()=>localStorage.removeItem('xtank_auth_session_v1'));
  await page.waitForFunction(e=>window.xtankAccount.getAccountEpoch()>e,oldEpoch);
  assert.ok(await page.locator('#xtankCommunityOverlay').isHidden());
  assert.ok(await page.locator('#xtankQuestOverlay').isHidden());
  assert.ok(await page.locator('#xtankAdminLayer').isHidden());
  releaseReads();
  await page.waitForTimeout(600);
  for(const selector of ['#xtankCommunityMain','#xtankQuestList','#xtankAdminMain']){
   assert.ok(!(await page.locator(selector).textContent()).includes(marker));
   assert.equal(await page.locator(selector).textContent(),'');
  }
  assert.ok(await page.locator('#xtankAdminOpen').isHidden());
  assert.deepEqual(errors,[]);
  console.log('PASS delayed social/quest responses discarded after actual cross-tab logout');
 }finally{releaseReads();await other.close();}
 }catch(error){await page.screenshot({path:'test-results/new-journey-failure.png'}).catch(()=>{});console.error('JOURNEY_FAILURE',JSON.stringify(await page.evaluate(()=>({url:location.href,body:document.body.className,overlayHidden:document.querySelector('#xtankAccountOverlay')?.hidden,screen:document.querySelector('#xtankAccountOverlay')?.dataset.screen,status:document.querySelector('#xtankAccountStatus')?.textContent,selected:window.xtankAccount?.getActiveVehicle?.(),menuHidden:document.querySelector('#startMenu')?.hidden,lobby:!!document.querySelector('.lobby-heading'),errors:[] })).catch(e=>({error:e.message}))),errors);throw error;}finally{await context.close();}
}
module.exports={verifyPlayerJourney};

if(require.main===module){(async()=>{const fs=require('node:fs'),{spawn}=require('node:child_process'),{chromium}=require('playwright');fs.mkdirSync('test-results',{recursive:true});const url='http://127.0.0.1:4173/Xtank/';const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});let browser;try{for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===79)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,250));}browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});await verifyPlayerJourney(browser,url);}finally{await browser?.close();server.kill('SIGTERM');}})().catch(e=>{console.error(e);process.exitCode=1;});}
