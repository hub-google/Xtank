import './lobby-ui.css';
import './classic-ui.css';
import {getLocalRoomSettings,localRoomRoster,localRoomSummary,normalizeLocalRoomTeams,setLocalRoomSettings,LOCAL_TANK_KINDS} from './local-room.js';
import {MAPS} from './simulation.js';
const $=s=>document.querySelector(s);
const qa=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_guest')==='1';
if(!qa){
 // Final lobby layout is already in index.html. Bind interactions, do not move controls.
 const side=$('.lobby-sidebar'),battle=$('.lobby-battle'),settings=$('.lobby-settings'),modes=$('.lobby-modes'),rooms=$('.lobby-rooms'),create=$('.lobby-create'),join=$('.lobby-join'),room=$('#networkLobby'),localRoom=$('.lobby-local-room'),start=$('#startButton'),cap=$('#roomCapacity'),chat=$('.lobby-chat'),status=$('#networkStatus'),pickers=$('.lobby-quick-pickers'),quickActions=$('.lobby-quick-actions'),quickStart=$('#lobbyQuickStart');
 $('#lobbyStatsButton').onclick=()=>window.xtankAccount?.showBattleStats?.();
 $('#lobbyChangeTank').onclick=()=>$('#hubGarageButton').click();
 quickStart.addEventListener('click',()=>{if(!quickStart.disabled)start.click();});
 const ai=$('#lobbyAiNote');const update=()=>ai.textContent='房間容量 '+cap.value+' 人；真人不足時，由 AI 補足空位。';cap.addEventListener('change',update);update();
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
 const syncQuick=()=>{quickStart.disabled=start.disabled||!room.hidden||!localRoom.hidden;quickActions.hidden=!room.hidden||!localRoom.hidden;pickers.hidden=!room.hidden||!localRoom.hidden;modes.hidden=!room.hidden||!localRoom.hidden;};
 const watchQuick=new MutationObserver(syncQuick);for(const node of [start,room,localRoom])watchQuick.observe(node,{attributes:true,attributeFilter:['hidden','disabled']});syncQuick();
 const chatSend=chat.querySelector('#globalChatSend'),chatInput=chat.querySelector('#globalChatInput');
 const syncChatInput=()=>{chatInput.disabled=chatSend.disabled;chatInput.placeholder=chatSend.disabled?'連線後才能聊天':'輸入大廳訊息';};new MutationObserver(syncChatInput).observe(chatSend,{attributes:true,attributeFilter:['disabled']});syncChatInput();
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

}
