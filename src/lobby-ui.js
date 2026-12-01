import './lobby-ui.css';
import './classic-ui.css';
import {localRoomRoster,localRoomSummary} from './local-room.js';
import {MAPS} from './simulation.js';
const $=s=>document.querySelector(s);
const qa=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_guest')==='1';
if(!qa){
 const root=$('#startMenu .panel'), nav=$('#hubNav'), fields=root.querySelector('.fields'), online=$('#onlineOptions'), chat=root.querySelector('.lobby-chat'), start=$('#startButton');
 const settings=document.createElement('section');settings.className='lobby-settings';settings.hidden=true;settings.innerHTML='<h2>遊戲設定</h2>';
 for(const selector of ['.web-audio-display','.control-settings','.display-settings'])settings.append(root.querySelector(selector));
 settings.querySelector('.control-settings').open=true;
 const brand=document.createElement('header');brand.className='lobby-header';brand.innerHTML='<div class="lobby-brand">X-TANK <span>REVIVAL</span></div><div class="lobby-profile"><span id="lobbyLevel"></span><strong id="lobbyWallet">—</strong><small>金幣</small><span id="lobbyIdentity"></span></div>';
 const side=document.createElement('aside');side.className='lobby-sidebar';side.innerHTML='<nav class="lobby-tabs"><button type="button" data-view="battle" class="selected">對戰大廳</button><button type="button" data-view="settings">快捷鍵與設定</button></nav>';
 side.append(nav);const more=document.createElement('div');more.className='lobby-more';for(const id of ['xtankCommunityOpen','xtankQuestsOpen','xtankAdminOpen']){const e=$('#'+id);if(e){if(id==='xtankCommunityOpen')e.textContent='社群';if(id==='xtankQuestsOpen')e.textContent='任務與獎勵';more.append(e);}}side.append(more);
 const center=document.createElement('section');center.className='lobby-center';const battle=document.createElement('section');battle.className='lobby-battle';root.append(battle);battle.innerHTML='<div class="lobby-heading"><div><h1>對戰大廳</h1><p>選擇戰場，建立或加入房間。</p></div><button type="button" id="lobbyCreateToggle" class="lobby-action">建立房間</button></div><section class="lobby-rooms"><div class="lobby-section-title"><h2>公開房間</h2></div><p id="lobbyEmpty">目前沒有已讀取的房間。</p></section>';
 const modes=document.createElement('section');modes.className='lobby-modes';modes.innerHTML='<div class="lobby-modes-title"><h2>選擇對戰模式</h2><span>GAME MODES</span></div><div class="lobby-mode-grid"><button type="button" data-mode="FFA" class="lobby-mode-card"><small>01 / FREE FOR ALL</small><strong>限時擊殺戰</strong><p>在指定時間內累積最高擊殺數，成為戰場第一名。</p><span>建立此模式　›</span></button><button type="button" data-mode="TDM" class="lobby-mode-card"><small>02 / TEAM DEATHMATCH</small><strong>團隊死鬥</strong><p>與隊友協作，擊敗敵方坦克，率先取得團隊勝利。</p><span>建立此模式　›</span></button><button type="button" data-mode="FLAG_HOLD" class="lobby-mode-card"><small>03 / FLAG CONTROL</small><strong>奪旗戰</strong><p>搶下唯一旗幟，帶回己方基地取得一分。</p><span>建立此模式　›</span></button></div>';battle.querySelector('.lobby-heading').after(modes);
 const rooms=battle.querySelector('.lobby-rooms');rooms.querySelector('.lobby-section-title').append($('#listRoomsButton'));rooms.append($('#publicRoomList'));
 const create=document.createElement('section');create.className='lobby-create';create.hidden=true;create.innerHTML='<div class="lobby-section-title"><h2>建立房間</h2><button type="button" id="lobbyCreateClose">返回</button></div>';battle.append(create);
 const summary=online.querySelector('summary');summary.hidden=true;online.open=true;online.querySelector('h2').hidden=true;
 const ng=online.querySelector('.network-grid');ng.prepend(...[...fields.children]);fields.remove();
 const map=root.querySelector('.map-preview');create.append(online);online.querySelector('.online-content').insertBefore(map,online.querySelector('.network-buttons')); 
 const cap=$('#roomCapacity');const ai=document.createElement('p');ai.className='lobby-ai-note';const update=()=>ai.textContent='房間容量 '+cap.value+' 人；真人不足時，由 AI 補足空位。';cap.addEventListener('change',update);update();ng.after(ai);
 create.append(start);start.textContent='開始 AI 對戰';$('#makeRoomButton').textContent='建立房間';$('#joinRoomButton').textContent='加入';$('#quickMatchButton').textContent='快速配對';$('#spectateRoomButton').textContent='觀戰';$('#listRoomsButton').textContent='重新整理';
 const join=document.createElement('div');join.className='lobby-join';join.innerHTML='<h2>加入房間</h2>';const jc=$('#roomCode').closest('label'),pw=$('#roomPassword').closest('label');join.append(jc,pw,$('#joinRoomButton'),$('#quickMatchButton'),$('#spectateRoomButton'));battle.append(join);
 const status=$('#networkStatus');rooms.append(status);status.textContent='尚未連線';const watch=new MutationObserver(()=>{if(/WSS|WebSocket|伺服器網址|多人伺服器/.test(status.textContent)){status.textContent='線上房間暫時無法使用，仍可開始 AI 對戰。';}$('#lobbyEmpty').hidden=!$('#publicRoomList').hidden;});watch.observe(status,{childList:true,characterData:true,subtree:true});watch.observe($('#publicRoomList'),{attributes:true,attributeFilter:['hidden']});
 const onlineAvailable=Boolean($('#serverAddress').value.trim());if(!onlineAvailable){rooms.querySelector('#lobbyEmpty').textContent='目前僅開放 AI 練習房。正式線上房間尚未啟用。';$('#listRoomsButton').hidden=true;join.hidden=true;} 
 // Keep all queried controls connected until the final dashboard is mounted.
 const room=$('#networkLobby');const localRoom=document.createElement('section');localRoom.className='lobby-local-room';localRoom.hidden=true;localRoom.innerHTML='<div class="lobby-section-title"><h2>房間等待</h2><button type="button" id="localRoomBack">離開房間</button></div><p id="localRoomInfo"></p><div id="localRoomSeats"></div><p class="lobby-ai-note">AI 練習不發放正式戰績或金幣。</p>';battle.append(create,room,localRoom);localRoom.append(start);center.append(battle,settings);const right=document.createElement('aside');right.className='lobby-right';right.innerHTML='<div class="lobby-selected"><small>目前坦克</small><strong id="lobbyVehicleName">—</strong></div>';right.append(chat);
 const active=$('#activeVehicleLabel');active.hidden=true;brand.append(active);const body=document.createElement('div');body.className='lobby-body';body.append(side,center,right);root.replaceChildren(brand,body);
 const switchView=name=>{battle.hidden=name!=='battle';settings.hidden=name!=='settings';side.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===name));};
 side.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
 modes.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{const select=$('#modeSelect');select.value=button.dataset.mode;select.dispatchEvent(new Event('change',{bubbles:true}));modes.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('is-active',b===button));localRoom.hidden=true;create.hidden=false;create.scrollIntoView({block:'nearest'});});
 $('#lobbyCreateToggle').onclick=()=>{localRoom.hidden=true;create.hidden=false;create.scrollIntoView({block:'nearest'});};$('#lobbyCreateClose').onclick=()=>{create.hidden=true;};
 $('#localRoomBack').onclick=()=>{localRoom.hidden=true;create.hidden=true;};
 $('#makeRoomButton').addEventListener('click',event=>{if($('#serverAddress').value.trim())return;event.preventDefault();event.stopImmediatePropagation();const v=window.xtankAccount?.getActiveVehicle?.();if(!v)return;const count=Number(cap.value),mode=$('#modeSelect'),mapSelect=$('#mapSelect');
 const settings={capacity:count,mode:mode.value,mapName:MAPS[mapSelect.value]?.name||'戰場',
  teamCount:Number($('#roomTeamCount').value),minutes:Number($('#roomMinutes').value),
  killTarget:Number($('#roomKillTarget').value),flagTarget:Number($('#roomFlagTarget').value),
  playerName:v.name,tankKind:v.tank_id};
 $('#localRoomInfo').textContent=($('#roomName').value.trim()||v.name+' 的房間')+' · '+localRoomSummary(settings);
 $('#localRoomSeats').replaceChildren(...localRoomRoster(settings).map(seat=>{
  const row=document.createElement('div');row.className='local-seat';
  const team=seat.team===null?'自由混戰':mode.value==='FLAG_HOLD'?(seat.team===0?'紅隊':'藍隊'):'第'+(seat.team+1)+'隊';
  row.textContent=(seat.isHuman?seat.name+'（你） · '+seat.tankKind+'-TANK':seat.name)+' · '+team;
  return row;
 }));create.hidden=true;localRoom.hidden=false;localRoom.scrollIntoView({block:'nearest'});},true);
 new MutationObserver(()=>{if(!room.hidden){create.hidden=true;localRoom.hidden=true;room.scrollIntoView({block:'nearest'});}}).observe(room,{attributes:true,attributeFilter:['hidden']});
 const sync=()=>{const v=window.xtankAccount?.getActiveVehicle?.();if(v){$('#lobbyVehicleName').textContent=v.name+' / '+v.tank_id+'-TANK';$('#lobbyIdentity').textContent=v.name;switchView('battle');create.hidden=true;localRoom.hidden=true;}};document.addEventListener('xtank-vehicle-entered',sync);sync();
 const styleNav=()=>{const labels={hubGarageButton:'坦克',hubEquipmentButton:'裝備',hubShopButton:'商城',xtankAccountOpen:'帳號'};Object.entries(labels).forEach(([id,text])=>{const e=$('#'+id);if(e)e.textContent=text;});};styleNav();
}
