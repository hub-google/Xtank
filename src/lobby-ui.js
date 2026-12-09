import './lobby-ui.css';
import './classic-ui.css';
import {getLocalRoomSettings,localRoomRoster,localRoomSummary,normalizeLocalRoomTeams,setLocalRoomSettings,LOCAL_TANK_KINDS} from './local-room.js';
import {MAPS} from './simulation.js';
const $=s=>document.querySelector(s);
const qa=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_guest')==='1';
if(!qa){
 const root=$('#startMenu .panel'), nav=$('#hubNav'), fields=root.querySelector('.fields'), online=$('#onlineOptions'), chat=root.querySelector('.lobby-chat'), start=$('#startButton');
 const settings=document.createElement('section');settings.className='lobby-settings';settings.hidden=true;settings.innerHTML='<h2>遊戲設定</h2>';
 for(const selector of ['.web-audio-display','.control-settings','.display-settings'])settings.append(root.querySelector(selector));
 settings.querySelector('.control-settings').open=true;
 const brand=document.createElement('header');brand.className='lobby-header';brand.innerHTML='<div class="lobby-brand">X-TANK <span>REVIVAL</span></div><div class="lobby-profile"><span id="lobbyLevel"></span><strong id="lobbyWallet">—</strong><small>金幣</small><span id="lobbyIdentity"></span></div>';
 const side=document.createElement('aside');side.className='lobby-sidebar';side.innerHTML='<nav class="lobby-tabs"><button type="button" data-view="battle" class="selected">對戰大廳</button></nav>';
 side.append(nav);const statsButton=document.createElement('button');statsButton.type='button';statsButton.textContent='戰績查詢';statsButton.onclick=()=>window.xtankAccount?.showBattleStats?.();nav.append(statsButton);const more=document.createElement('div');more.className='lobby-more';for(const id of ['xtankCommunityOpen','xtankQuestsOpen','xtankAdminOpen']){const e=$('#'+id);if(e){if(id==='xtankCommunityOpen')e.textContent='社群';if(id==='xtankQuestsOpen')e.textContent='任務與獎勵';more.append(e);}}side.append(more);
 const center=document.createElement('section');center.className='lobby-center';const battle=document.createElement('section');battle.className='lobby-battle';root.append(battle);battle.innerHTML='<div class="lobby-heading"><div><h1>對戰大廳</h1><p>選擇模式與地圖，即可開始 AI 對戰。</p></div><button type="button" id="lobbyCreateToggle" class="lobby-action">建立房間</button><button type="button" class="lobby-action" id="lobbyGameSettings">遊戲設定</button></div><section class="lobby-rooms"><div class="lobby-section-title"><h2>公開房間</h2></div><p id="lobbyEmpty">目前沒有已讀取的房間。</p></section>';
 // Move the notice slot with the rest of the lobby when rebuilding its layout.
 battle.prepend($('#lobbyStartupNotice'));
 const modes=document.createElement('section');modes.className='lobby-modes';modes.innerHTML='<div class="lobby-modes-title"><h2>選擇對戰模式</h2><span>GAME MODES</span></div><div class="lobby-mode-grid"><button type="button" data-mode="TDM" class="lobby-mode-card"><small>01 / TEAM DEATHMATCH</small><strong>團隊死鬥</strong><p>自由分成 2–8 隊，最多一人一隊；最先達到擊殺數的隊伍獲勝。</p><span>選擇此模式</span></button><button type="button" data-mode="FLAG_HOLD" class="lobby-mode-card"><small>02 / FLAG CONTROL</small><strong>奪旗戰</strong><p>搶下唯一旗幟，帶回己方基地取得一分。</p><span>選擇此模式</span></button></div>';battle.querySelector('.lobby-heading').after(modes);
 const rooms=battle.querySelector('.lobby-rooms');rooms.querySelector('.lobby-section-title').append($('#listRoomsButton'));rooms.append($('#publicRoomList'));
 const create=document.createElement('section');create.className='lobby-create';create.hidden=true;create.innerHTML='<div class="lobby-section-title"><h2>建立房間</h2><button type="button" id="lobbyCreateClose">返回</button></div>';battle.append(create);
 const summary=online.querySelector('summary');summary.hidden=true;online.open=true;online.querySelector('h2').hidden=true;
 const ng=online.querySelector('.network-grid');ng.prepend(...[...fields.children]);fields.remove();
 const map=root.querySelector('.map-preview');create.append(online);
 const quick=document.createElement('section');quick.className='lobby-quick';quick.setAttribute('aria-label','快速開始 AI 對戰');
 const pickers=document.createElement('div');pickers.className='lobby-quick-pickers';
 pickers.append($('#mapSelect').closest('label'),$('#tankTypeField'));
 const modeField=$('#modeSelect').closest('label');modeField.hidden=true;
 quick.append(pickers,map);
 const quickActions=document.createElement('div');quickActions.className='lobby-quick-actions';
 quickActions.innerHTML='<button type="button" class="primary" id="lobbyQuickStart">立即開始 AI 對戰</button><p>不用等待其他玩家。練習不計入正式戰績。</p>';
 quick.append(quickActions);modes.after(quick);
 const quickStart=quickActions.querySelector('button');
 quickStart.addEventListener('click',()=>{if(!quickStart.disabled)start.click();});
 const cap=$('#roomCapacity');const ai=document.createElement('p');ai.className='lobby-ai-note';const update=()=>ai.textContent='房間容量 '+cap.value+' 人；真人不足時，由 AI 補足空位。';cap.addEventListener('change',update);update();ng.after(ai);
 create.append(start);start.textContent='開始 AI 對戰';$('#makeRoomButton').textContent='建立房間';$('#joinRoomButton').textContent='加入';$('#quickMatchButton').textContent='快速配對';$('#spectateRoomButton').textContent='觀戰';$('#listRoomsButton').textContent='重新整理';
 const join=document.createElement('div');join.className='lobby-join';join.innerHTML='<h2>加入房間</h2>';const jc=$('#roomCode').closest('label'),pw=$('#roomPassword').closest('label');join.append(jc,pw,$('#joinRoomButton'),$('#quickMatchButton'),$('#spectateRoomButton'));battle.append(join);
 const status=$('#networkStatus');rooms.append(status);status.textContent='尚未連線';// Status text must reflect the real connection state emitted by game.js.
 // Replacing every WSS/WebSocket message with "unavailable" made working LAN
 // and user-configured WSS sessions look broken. This observer only toggles
 // the empty-room placeholder, never falsifies connection diagnostics.
 const watch=new MutationObserver(()=>{$('#lobbyEmpty').hidden=!$('#publicRoomList').hidden;});watch.observe(status,{childList:true,characterData:true,subtree:true});watch.observe($('#publicRoomList'),{attributes:true,attributeFilter:['hidden']});
 // LAN and custom WSS room controls must respond when the address changes.
 // Their old visibility was calculated only once while the page loaded,
 // leaving Join/Quick Match permanently inaccessible after entering a URL.
 const serverField=$('#serverAddress');
 const updateLobbyConnectivity=()=>{
  const connected=Boolean(serverField.value.trim());
  join.hidden=!connected;
  $('#listRoomsButton').hidden=!connected;
  rooms.querySelector('#lobbyEmpty').textContent=connected?'尚未讀取房間；點選「重新整理」取得目前公開房。':'目前僅開放 AI 練習房；亦可在進階設定連線自架 LAN 伺服器。';
 };
 serverField.addEventListener('input',updateLobbyConnectivity);
 serverField.addEventListener('change',updateLobbyConnectivity);
 updateLobbyConnectivity();
 // Keep all queried controls connected until the final dashboard is mounted.
 const room=$('#networkLobby'),localRoom=document.createElement('section');
 localRoom.className='lobby-local-room';localRoom.hidden=true;
 localRoom.innerHTML='<div class="lobby-section-title"><h2>房間等待</h2><button type="button" id="localRoomBack">離開房間</button></div><p id="localRoomInfo"></p>'+
  '<details id="localRoomEdit"><summary>調整地圖、房間規則與勝利條件</summary><form novalidate>'+
  '<p class="lobby-ai-note">套用後只更新這個 AI 房，保留已選的坦克和分隊。</p><div class="network-grid"></div>'+
  '<p class="lobby-ai-note" id="localSettingWarning" role="status" hidden></p>'+
  '<div class="local-settings-actions"><button type="submit">套用設定</button><button type="button" id="localSettingCancel">取消修改</button></div></form></details>'+
  '<p class="lobby-ai-note" id="localRoomBadSettings" role="status" hidden></p>'+
  '<div id="localRoomSeats"></div><p class="lobby-ai-note" id="localTeamWarning" role="status"></p><p class="lobby-ai-note">AI 練習不發放正式戰績或金幣。</p>';
 battle.append(create,room,localRoom);localRoom.append(start);center.append(battle,settings);const right=document.createElement('aside');right.className='lobby-right';right.innerHTML='<div class="lobby-selected"><small>目前坦克</small><strong id="lobbyVehicleName">—</strong></div>';const chatDetails=document.createElement('details');chatDetails.className='lobby-chat-details';
 const chatSummary=document.createElement('summary');chatSummary.textContent='大廳聊天室';chatDetails.append(chatSummary,chat);
 chat.querySelector('h2').hidden=true;
 right.append(chatDetails);
 const changeTank=document.createElement('button');changeTank.type='button';changeTank.className='lobby-change-tank';changeTank.textContent='更換坦克';changeTank.onclick=()=>$('#hubGarageButton').click();right.querySelector('.lobby-selected').append(changeTank);
 brand.append($('#lobbyGameSettings'));
 const syncQuick=()=>{const inRoom=!room.hidden||!localRoom.hidden;quickStart.disabled=start.disabled||inRoom;quickActions.hidden=inRoom;pickers.hidden=inRoom;modes.hidden=inRoom;quick.classList.toggle('lobby-room-preview-only',inRoom);};
 const watchQuick=new MutationObserver(syncQuick);for(const node of [start,room,localRoom])watchQuick.observe(node,{attributes:true,attributeFilter:['hidden','disabled']});syncQuick();
 const chatSend=chat.querySelector('#globalChatSend'),chatInput=chat.querySelector('#globalChatInput');
 const syncChatInput=()=>{chatInput.disabled=chatSend.disabled;chatInput.placeholder=chatSend.disabled?'連線後才能聊天':'輸入大廳訊息';};new MutationObserver(syncChatInput).observe(chatSend,{attributes:true,attributeFilter:['disabled']});syncChatInput();
 const active=$('#activeVehicleLabel');active.hidden=true;brand.append(active);const body=document.createElement('div');body.className='lobby-body';body.append(side,center,right);root.replaceChildren(brand,body);
 const localEditor=$('#localRoomEdit'),editorFields=localEditor.querySelector('.network-grid');
 const editorForm=localEditor.querySelector('form'),editorSummary=localEditor.querySelector('summary');
 const settingWarning=$('#localSettingWarning'),badSettings=$('#localRoomBadSettings');
 // The editor shares labels/options/limits with the existing controls, but
 // never changes those inputs: they also supply LAN/default room settings.
 const fieldSpecs=[
  ['mapSelect','mapId'],['ruleClass','ruleClass'],
  ['roomMinutes','minutes','對戰時間',mode=>mode!=='FLAG_HOLD'],
  ['roomKillTarget','killTarget','獲勝擊殺數',mode=>mode==='TDM'],
  ['roomFlagTarget','flagTarget','獲勝旗分',mode=>mode==='FLAG_HOLD']
 ].map(([id,key,name,applies=()=>true])=>{
  const input=$('#'+id),label=input.closest('label').cloneNode(true);
  const draft=label.querySelector('select,input');draft.id='localSetting-'+id;
  if(label.htmlFor)label.htmlFor=draft.id;
  editorFields.append(label);
  return {input,key,name,applies,draft,label};
 });
 const showSettingWarning=(node,message)=>{node.textContent=message;node.hidden=!message;};
 const invalidSetting=(mode,valueOf)=>{
  if(!Object.hasOwn(MAPS,valueOf('mapId')))return '請選擇有效的地圖。';
  if(!['growth','standard'].includes(valueOf('ruleClass')))return '請選擇有效的房間規則。';
  for(const {key,name,applies,input} of fieldSpecs){
   if(!name||!applies(mode))continue;
   const n=Number(valueOf(key));
   if(!Number.isInteger(n)||n<Number(input.min)||n>Number(input.max))return name+'須為 '+input.min+'–'+input.max+' 的整數。';
  }
  return '';
 };
 const closeLocalRoomSettings=()=>{localEditor.open=false;setLocalRoomSettings(localRoom,null);};
 new MutationObserver(()=>{
  if(!localRoom.hidden||!getLocalRoomSettings(localRoom))return;
  closeLocalRoomSettings();document.dispatchEvent(new Event('xtank-local-room-layout'));
 }).observe(localRoom,{attributes:true,attributeFilter:['hidden']});
 let refreshLocalRoom=()=>{};
 const draftValues=()=>Object.fromEntries(fieldSpecs.filter(({draft})=>!draft.disabled).map(({key,draft})=>[key,draft.value]));
 function validateDraft(){
  const selected=getLocalRoomSettings(localRoom),draft=draftValues();
  const message=selected?invalidSetting(selected.mode,key=>draft[key]):'';
  showSettingWarning(settingWarning,message);return !message;
 }
 editorFields.addEventListener('input',validateDraft);
 editorSummary.onclick=event=>{
  event.preventDefault();
  const selected=getLocalRoomSettings(localRoom);
  if(!selected)return;
  if(localEditor.open){
   localEditor.open=false;
  }else{
   for(const {key,applies,draft,label} of fieldSpecs){
    draft.value=selected[key];draft.disabled=label.hidden=!applies(selected.mode);
   }
   validateDraft();
   localEditor.open=true;
  }
  refreshLocalRoom();
 };
 $('#localSettingCancel').onclick=()=>{localEditor.open=false;editorSummary.focus();refreshLocalRoom();};
 editorForm.onsubmit=event=>{
  event.preventDefault();const selected=getLocalRoomSettings(localRoom);
  if(localRoom.hidden||!localEditor.open||!selected||!validateDraft())return;
  setLocalRoomSettings(localRoom,{...selected,...draftValues()});
  localEditor.open=false;editorSummary.focus();
  refreshLocalRoom();document.dispatchEvent(new Event('xtank-local-room-layout'));
 };
 const switchView=name=>{battle.hidden=name!=='battle';settings.hidden=name!=='settings';side.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===name));};
 const leaveLocalRoom=()=>{localRoom.hidden=true;closeLocalRoomSettings();start.disabled=!$('#startupWarning').hidden;document.dispatchEvent(new Event('xtank-local-room-layout'));};
 side.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
 $('#lobbyGameSettings').onclick=()=>switchView('settings');
 const syncModeCards=()=>modes.querySelectorAll('[data-mode]').forEach(b=>{const selected=b.dataset.mode===$('#modeSelect').value;b.classList.toggle('is-active',selected);b.setAttribute('aria-pressed',String(selected));});
 $('#modeSelect').addEventListener('change',syncModeCards);syncModeCards();
 modes.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{const select=$('#modeSelect');select.value=button.dataset.mode;select.dispatchEvent(new Event('change',{bubbles:true}));});
 $('#lobbyCreateToggle').onclick=()=>{leaveLocalRoom();create.hidden=false;create.scrollIntoView({block:'nearest'});};$('#lobbyCreateClose').onclick=()=>{create.hidden=true;};
 $('#localRoomBack').onclick=()=>{leaveLocalRoom();create.hidden=true;};
 $('#makeRoomButton').addEventListener('click',event=>{if($('#serverAddress').value.trim())return;event.preventDefault();event.stopImmediatePropagation();const v=window.xtankAccount?.getActiveVehicle?.()||(window.xtankAccount?.isQaGuest?.()?{name:$('#playerName').value.trim()||'遊客',tank_id:$('#tankSelect').value}:null);if(!v)return;const count=Number(cap.value),mode=$('#modeSelect').value;
 const settings={capacity:count,mode,teamCount:Number($('#roomTeamCount').value),
  ...Object.fromEntries(fieldSpecs.map(({key,input})=>[key,input.value])),
  roomName:$('#roomName').value.trim()||v.name+' 的房間',playerName:v.name,tankKind:v.tank_id};
 setLocalRoomSettings(localRoom,settings);
 const teamLimit=mode==='FLAG_HOLD'?2:Math.max(2,Math.min(count,settings.teamCount));
 const colors=document.createElement('div');colors.className='local-team-colors';colors.setAttribute('aria-label','隊伍顏色');
  const defaults=['#ff514e','#4da8ff','#33d17a','#ffcb47','#bc82ff','#42d9e8','#ff79b7','#b1ce56'];
  if(mode!=='FFA')for(let i=0;i<teamLimit;i++){const label=document.createElement('label');label.textContent='第 '+(i+1)+' 隊 ';const input=document.createElement('input');input.type='color';input.value=defaults[i];input.dataset.teamColor=String(i);input.addEventListener('input',()=>{const current=getLocalRoomSettings(localRoom);if(current)setLocalRoomSettings(localRoom,{...current,teamColors:[...colors.querySelectorAll('input')].map(c=>c.value)});});label.append(input);colors.append(label);}
  $('#localRoomSeats').replaceChildren(colors,...localRoomRoster(settings).map(seat=>{
  const row=document.createElement('div');row.className='local-seat';
  const name=document.createElement('strong');name.textContent=seat.isHuman?seat.name+'（你） · '+seat.tankKind+'-TANK':seat.name;
  row.append(name);
  if(!seat.isHuman){
   const tankLabel=document.createElement('label');tankLabel.textContent='AI 坦克：';
   const tankSelect=document.createElement('select');tankSelect.dataset.localTank=String(seat.seat);
   tankSelect.setAttribute('aria-label','第 '+seat.seat+' 席 AI 坦克');
   for(const kind of LOCAL_TANK_KINDS){const opt=document.createElement('option');opt.value=kind;opt.textContent=kind+'-TANK';tankSelect.append(opt);}
   tankSelect.value=seat.tankKind;tankLabel.append(tankSelect);row.append(tankLabel);
  }
  if(seat.team===null){const free=document.createElement('span');free.textContent='自由混戰';row.append(free);return row;}
  const label=document.createElement('label');label.textContent='分配隊伍：';
  const select=document.createElement('select');select.dataset.localTeam=String(seat.seat);
  select.setAttribute('aria-label','第 '+seat.seat+' 席隊伍');
  for(let index=0;index<teamLimit;index++){
   const opt=document.createElement('option');opt.value=String(index);
   opt.textContent=mode==='FLAG_HOLD'?(index===0?'紅隊':'藍隊'):'第 '+(index+1)+' 隊';
   select.append(opt);
  }
  select.value=String(seat.team);label.append(select);row.append(label);
  return row;
 }));
 const warning=$('#localTeamWarning');
 refreshLocalRoom=()=>{
  const selected=getLocalRoomSettings(localRoom);
  if(!selected)return;
  const invalid=invalidSetting(mode,key=>selected[key]);
  showSettingWarning(badSettings,invalid);
  $('#localRoomInfo').textContent=selected.roomName+' · '+(invalid?'調整設定後即可開戰':localRoomSummary({
   ...selected,mapName:MAPS[selected.mapId]?.name||'戰場'
  })+' · '+(selected.ruleClass==='standard'?'標準競技房':'經典成長房'));
  let invalidTeams=false;
  try{
   normalizeLocalRoomTeams([...localRoom.querySelectorAll('select[data-local-team]')].map(s=>s.value),selected);
   warning.textContent=mode==='FFA'?'':'分隊完成；開戰後按此分配實際出戰。';
  }catch(error){invalidTeams=true;warning.textContent=error.message;}
  start.disabled=Boolean(invalid)||invalidTeams||localEditor.open||!$('#startupWarning').hidden;
 };
 localRoom.querySelectorAll('select[data-local-team]').forEach(s=>s.addEventListener('change',refreshLocalRoom));
 refreshLocalRoom();create.hidden=true;localRoom.hidden=false;document.dispatchEvent(new Event('xtank-local-room-layout'));localRoom.scrollIntoView({block:'nearest'});},true);
 new MutationObserver(()=>{if(!room.hidden){create.hidden=true;leaveLocalRoom();room.scrollIntoView({block:'nearest'});}}).observe(room,{attributes:true,attributeFilter:['hidden']});
 const syncIdentity=()=>{
  const v=window.xtankAccount?.getActiveVehicle?.();
  if(v){const nickname=window.xtankAccount.getNickname();$('#lobbyVehicleName').textContent=v.tank_id+'-TANK · Lv. '+(v.level||1);$('#lobbyIdentity').textContent=nickname||v.name||'玩家';$('#tankTypeField').hidden=true;}
  else if(window.xtankAccount?.isQaGuest?.()){
   $('#lobbyVehicleName').textContent=($('#tankSelect').value||'X')+'-TANK · 遊客練習';
   $('#lobbyIdentity').textContent='遊客（正式進度不保存）';$('#tankTypeField').hidden=false;
  }else return false;
  return true;
 };
 const sync=()=>{if(syncIdentity()){switchView('battle');create.hidden=true;leaveLocalRoom();}};
 document.addEventListener('xtank-vehicle-entered',sync);
 document.addEventListener('xtank-guest-entered',sync);
 $('#tankSelect').addEventListener('change',()=>{if(window.xtankAccount?.isQaGuest?.())syncIdentity();});
 sync();
 const styleNav=()=>{const labels={hubGarageButton:'我的坦克',hubEquipmentButton:'裝備背包',hubShopButton:'軍需商城',xtankAccountOpen:'帳號'};Object.entries(labels).forEach(([id,text])=>{const e=$('#'+id);if(e)e.textContent=text;});};styleNav();
}
