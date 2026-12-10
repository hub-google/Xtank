import {xpProgress,effectiveUpgrade} from './progression.js';
import './account.css';
import {mountGaragePreview} from './garage-preview.js';
import {loadBindings} from './controls.js';
import {TANKS,WEAPONS,ITEMS} from './simulation.js';
import {equipmentIcon} from './equipment-icon.js';
import {GUEST_ITEMS,GUEST_WEAPONS,readPracticeGear,savePracticeGear} from './guest-gear.js';
import {parseRecoveryCallback,validateRecoveryPasswords} from './auth-recovery.js';
import {authErrorMessage,validateRegistration,isAlreadyRegistered} from './auth-flow.js';
import {createSessionTokenProvider,createSharedTokenProvider} from './session-refresh.js';

const URL='https://fanffwnhkxpfhttylntw.supabase.co';
const KEY='sb_publishable_fsrieSLUXlq-_WDpPY9K_w_eO-dN_jT';
const storeKey='xtank_auth_session_v1';
const shopStateKey='xtank_shop_state_v2';
let shopSelectedOffer=null;
function shopState(){
 const id=dashboard?.profile?.player_id;
 let all={};try{all=JSON.parse(localStorage.getItem(shopStateKey)||'{}')||{}}catch{}
 return {all,id,state:all[id]||{cart:{},pending:null}};
}
function saveShopState(ctx){
 if(!ctx.id)throw Error('尚未取得正式玩家帳號');
 ctx.all[ctx.id]=ctx.state;localStorage.setItem(shopStateKey,JSON.stringify(ctx.all));
}
function shopLimit(o){return o.item_id==='level_potion'?Math.max(0,Math.ceil((999-(activeVehicle?.level||999))/5)):999;}
function shopQty(raw,max=999){
 const n=Number(raw);
 if(String(raw).trim()===''||!Number.isInteger(n)||n<1||n>max)throw Error('購買數量必須為 1 至 '+max+' 的整數');
 return n;
}
function shopOffer(id){return catalog?.offers?.find(o=>o.offer_id===id);}
function shopName(o){return catalog.weapons.find(x=>x.weapon_id===o.weapon_id)?.display_name||catalog.items.find(x=>x.item_id===o.item_id)?.display_name||o.offer_key;}
function shopLine(o,qty){return {offer_id:o.offer_id,quantity:shopQty(qty,shopLimit(o)),unit_price:Number(o.unit_price),currency_code:o.currency_code,pack_quantity:Number(o.quantity)};}
function shopTotals(lines){
 const totals={};for(const x of lines)totals[x.currency_code]=(totals[x.currency_code]||0)+x.unit_price*x.quantity;
 return Object.entries(totals).map(([currency,total])=>total.toLocaleString('zh-TW')+' '+currency).join('／')||'0 COIN';
}
async function submitShop(lines,fromCart=false){
 const ctx=shopState();
 if(ctx.state.pending)throw Error('有未確認的結帳，請先按「確認上次結帳」');
 if(!lines.length)throw Error('購物車沒有商品');
 const vehicle=lines.some(x=>shopOffer(x.offer_id)?.item_id==='level_potion')?activeVehicle?.vehicle_id:null;
 const details=lines.map(x=>{const o=shopOffer(x.offer_id);return shopName(o)+' × '+x.quantity+(x.pack_quantity>1?' 組（共 '+x.quantity*x.pack_quantity+' 件）':'');});
 if(vehicle){const count=lines.filter(x=>shopOffer(x.offer_id)?.item_id==='level_potion').reduce((n,x)=>n+x.quantity,0);details.push('升級藥立即作用於 '+activeVehicle.tank_id+'-TANK：LV. '+activeVehicle.level+' → '+Math.min(999,activeVehicle.level+5*count));}
 if(!confirm('確認購買\n'+details.join('\n')+'\n合計：'+shopTotals(lines)+'？')){msg('已取消購買，沒有扣款');return;}
 ctx.state.pending={p_key:crypto.randomUUID(),p_lines:lines,p_vehicle_id:vehicle,fromCart};saveShopState(ctx);
 await resumeShop();
}
async function resumeShop(){
 const ctx=shopState(),p=ctx.state.pending;if(!p)return;
 try{
  const paid=await rpcNamed('xtank_shop_checkout',{p_key:p.p_key,p_lines:p.p_lines,p_vehicle_id:p.p_vehicle_id});
  if(!paid?.ok)throw Error('結帳結果尚未確認');
 }catch(e){
  if(e.code==='P0001'||e.code==='22023'||e.code==='22P02'||e.code==='22003'){
   ctx.state.pending=null;saveShopState(ctx);draw();
   if(e.message==='OFFER_CHANGED'||e.message==='OFFER_UNAVAILABLE'){await reload().catch(()=>{});throw Error('商品價格或供應已變更，請重新確認購物車');}
  }else draw();
  throw e;
 }
 if(p.fromCart)for(const x of p.p_lines)delete ctx.state.cart[x.offer_id];
 ctx.state.pending=null;saveShopState(ctx);draw();
 try{await reload();msg('購買成功，金幣與物品已更新；可查看交易紀錄');}catch{msg('購買成功；帳號資料暫時未同步，請重新整理。');}
}
function renderShopCart(){
 const root=$('#shopCart');if(!root)return;
 const {state}=shopState(),pending=state.pending,entries=Object.entries(state.cart);
 const rows=entries.map(([id,qty])=>{
  const o=shopOffer(id),max=o?shopLimit(o):0;
  return '<div class="shop-cart-row"><strong>'+escaped(o?shopName(o):'已下架商品')+'</strong><label>數量 <input aria-label="購物車 '+escaped(o?shopName(o):id)+' 數量" data-cart-qty="'+escaped(id)+'" type="number" min="1" max="'+Math.max(1,max)+'" step="1" value="'+escaped(qty)+'" '+(pending||!max?'disabled':'')+'></label><span>'+escaped(o?(Number(o.unit_price)*qty).toLocaleString('zh-TW')+' '+o.currency_code:'—')+'</span><button type="button" data-cart-remove="'+escaped(id)+'" '+(pending?'disabled':'')+'>移除</button></div>';
 }).join('');
 let lines=[],valid=true;try{lines=entries.map(([id,qty])=>{const o=shopOffer(id);if(!o)throw Error();return shopLine(o,qty);});}catch{valid=false;}
 root.innerHTML='<h3>購物車（'+entries.length+' 種 / '+entries.reduce((n,[,q])=>n+Number(q),0)+' 組）</h3>'+(rows||'<p>購物車目前沒有商品</p>')+'<div class="shop-cart-total">合計：<strong>'+escaped(valid?shopTotals(lines):'請調整失效商品或數量')+'</strong></div>'+(pending?'<p>上次結帳尚未確認，請先確認結果，避免重複扣款。</p><button type="button" id="shopResume">確認上次結帳</button>':'<button type="button" id="shopCheckout" '+(!entries.length||!valid?'disabled':'')+'>全部結帳</button>');
 root.querySelectorAll('[data-cart-qty]').forEach(el=>el.onchange=()=>{try{const ctx=shopState(),o=shopOffer(el.dataset.cartQty);if(ctx.state.pending||!o)return;ctx.state.cart[o.offer_id]=shopQty(el.value,shopLimit(o));saveShopState(ctx);renderShopCart();}catch(e){msg(e.message);renderShopCart();}});
 root.querySelectorAll('[data-cart-remove]').forEach(el=>el.onclick=()=>{const ctx=shopState();if(ctx.state.pending)return;delete ctx.state.cart[el.dataset.cartRemove];saveShopState(ctx);renderShopCart();});
 $('#shopCheckout')?.addEventListener('click',()=>run(async()=>{const entries=Object.entries(shopState().state.cart);await submitShop(entries.map(([id,qty])=>{const o=shopOffer(id);if(!o)throw Error('請移除已下架商品');return shopLine(o,qty);}),true);}));
 $('#shopResume')?.addEventListener('click',()=>run(resumeShop));
}
const $=(selector,root=document)=>root.querySelector(selector);
let statsTarget=null;
let session=null, dashboard=null, catalog=null, tab='home',busy=false,rankMode='FFA',afterLoginTab=null;
// QA URL bypasses login only on localhost. On the public website a visitor
// explicitly chooses a practice-only session; that flag never becomes a JWT.
const localQaGuest=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa_guest')==='1';
let qaGuest=localQaGuest;
let vehicles=[],vehiclePoints=0,activeVehicle=null,focusVehicleId=null,rosterPage=0;
let rosterDraftKind='X',rosterCreating=false,rosterNicknameDraft=null;
let recovery=parseRecoveryCallback(window.location.hash);
if(recovery)history.replaceState(null,'',location.pathname+location.search);
try{session=JSON.parse(localStorage.getItem(storeKey)||'null')}catch{session=null}
const launch=$('#startMenu .panel');
if(!launch)throw Error('Missing start menu for account hub');
const open=$('#xtankAccountOpen')||document.createElement('button');
if(!open.isConnected){open.id='xtankAccountOpen';open.type='button';open.textContent='帳號';open.className='hub-login';(launch.querySelector('#hubNav')||launch).appendChild(open);}
const overlay=document.createElement('div');
overlay.id='xtankAccountOverlay';
overlay.className='xtank-account-layer';
overlay.hidden=true;
overlay.innerHTML=`<section class="xtank-account-dialog" role="dialog" aria-modal="true" aria-label="玩家帳號中心">
  <header><div><strong>X-TANK <em>REVIVAL</em></strong><small>玩家中心</small></div><button type="button" id="xtankAccountClose" aria-label="關閉">✕</button></header>
  <div class="xtank-account-status" id="xtankAccountStatus" role="status"></div>
  <main id="xtankAccountContent"></main>
</section>`;
document.body.append(overlay);
const content=$('#xtankAccountContent');
let disposeGaragePreview=null;
const status=$('#xtankAccountStatus');
const escaped=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=t=>{status.textContent=String(t||'')};
const show=()=>{overlay.hidden=false;draw()};
const hide=()=>{
 if(rosterCreating){if(busy)return;rosterCreating=false;draw();return;}
 if(!qaGuest&&!activeVehicle){show();return;}
 if(disposeGaragePreview){disposeGaragePreview();disposeGaragePreview=null;}
 overlay.hidden=true;msg('');
 if(recovery){recovery=null;}
};
open.addEventListener('click',()=>{tab='home';show();});
for(const [id,destination] of [['hubGarageButton','garage'],['hubEquipmentButton','inventory'],['hubShopButton','shop']]){
 const button=$('#'+id);if(!button)throw Error('Missing navigation '+id);
 button.addEventListener('click',()=>{tab=destination;show()});
}
$('#xtankAccountClose').addEventListener('click',hide);
overlay.addEventListener('click',e=>{if(e.target===overlay)hide()});
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&!overlay.hidden){hide();e.stopPropagation()}} ,true);
let accountEpoch=0,reloadSerial=0,sessionStorageWritable=true;
function saveSession(v,persist=true){
 if(!v||session?.user?.id!==v.user?.id){accountEpoch++;activeVehicle=null;vehicles=[];vehiclePoints=0;focusVehicleId=null;rosterPage=0;rosterDraftKind='X';rosterCreating=false;rosterNicknameDraft=null;dashboard=null;catalog=null;}
 session=v;if(persist){try{if(v)localStorage.setItem(storeKey,JSON.stringify(v));else localStorage.removeItem(storeKey);sessionStorageWritable=true;}catch{sessionStorageWritable=false;}}
 document.dispatchEvent(new CustomEvent('xtank-auth-changed'));
}
function assertAccountEpoch(epoch){if(epoch!==accountEpoch)throw Error('登入狀態已變更，請重新操作');}
async function rest(path,{method='POST',body,token}={}){
 const headers={'Content-Type':'application/json','apikey':KEY};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(URL+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 let data;try{data=await res.json()}catch{data={}}
 if(!res.ok){const error=new Error(data.msg||data.error_description||data.message||data.error||'HTTP '+res.status);error.code=data.error_code||data.code||data.error||'';error.httpStatus=res.status;throw error;}
 return data;
}
const getLocalToken=createSessionTokenProvider({
 read:()=>session,write:saveSession,
 refresh:refreshToken=>rest('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:refreshToken}})
});
function readSharedSession(){if(!sessionStorageWritable)return undefined;try{return JSON.parse(localStorage.getItem(storeKey)||'null')}catch{return undefined}}
function adoptSharedSession(value){saveSession(value,false);if(!value){tab='home';draw();msg('其他分頁已登出或切換帳號，請重新登入。');}}
const getToken=createSharedTokenProvider({getLocal:getLocalToken,read:()=>session,readShared:readSharedSession,adopt:adoptSharedSession,lock:navigator.locks?task=>navigator.locks.request('xtank-auth-refresh-v1',task):null});
window.addEventListener('storage',event=>{
 if((event.key!==storeKey&&event.key!==null)||!session?.user?.id)return;
 const shared=readSharedSession();if(shared===undefined)return;
 if(shared?.user?.id!==session.user.id){adoptSharedSession(null);return;}
 if(shared.access_token&&shared.refresh_token&&shared.refresh_token!==session.refresh_token)adoptSharedSession(shared);
});
async function rpc(action,payload={}){
 const epoch=accountEpoch,token=await getToken();assertAccountEpoch(epoch);
 const data=await rest('/rest/v1/rpc/xtank_player_api',{body:{p_action:action,p_payload:payload},token});assertAccountEpoch(epoch);return data;
}
async function rpcNamed(name,args={}){
 const epoch=accountEpoch,token=await getToken();assertAccountEpoch(epoch);
 const data=await rest('/rest/v1/rpc/'+name,{body:args,token});assertAccountEpoch(epoch);return data;
}
async function signIn(email,password,signup=false){
 let data;
 try{
  data=await rest(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{body:{email,password}});
 }catch(error){
  error.userFacingMessage=authErrorMessage(error,signup?'signup':'login');
  if(signup&&isAlreadyRegistered(error))setAuthMode('login',{keepStatus:true});
  throw error;
 }
 if(!data.access_token){
  if(!signup||!data.user?.id)throw Error('未取得有效的註冊結果，請稍後再試。');
  msg('註冊申請已收到。如需要驗證，請查看電子郵件中的驗證信，再回來登入。');
  setAuthMode('login',{keepStatus:true});
  return;
 }
 // A real signed-in session must always use real profile, vehicle and shop
 // RPCs. Never keep the earlier offline-guest bypass after login.
 qaGuest=false;
 saveSession({...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)});
 await rpc('initialize',{});
 await reload();
 if(!qaGuest){tab='garage';draw();}else if(afterLoginTab){tab=afterLoginTab;afterLoginTab=null;draw();}
 msg('');
}
async function reload(){
 const epoch=accountEpoch,serial=++reloadSerial;
 const nextDashboard=await rpc('dashboard');
 const roster=!qaGuest&&!session?.user?.is_anonymous?await vehicleRpc('list'):null;
 // Import a guest's existing local bindings the first time this account has no cloud mapping.
 if(nextDashboard.settings&&Object.keys(nextDashboard.settings.keybindings||{}).length===0){
  try{
   const local=loadBindings(window.localStorage,session?.user?.id);
   await rpcNamed('xtank_save_keybindings',{p_bindings:local});
   nextDashboard.settings.keybindings=local;
  }catch(error){console.warn('雲端快捷鍵初始同步未完成：',error.message)}
 }
 const nextCatalog=await rpc('catalog');assertAccountEpoch(epoch);if(serial!==reloadSerial)return;
 dashboard=nextDashboard;catalog=nextCatalog;
 if(roster){vehicles=roster.vehicles;vehiclePoints=roster.points;if(activeVehicle)activeVehicle=vehicles.find(v=>v.vehicle_id===activeVehicle.vehicle_id&&v.is_selected)||null;}
 const nick=$('#playerName');if(nick)nick.value=dashboard.profile.display_name;
 window.xtankAudio?.setMasterVolume?.(dashboard.settings?.master_volume??0.7);
 document.dispatchEvent(new CustomEvent('xtank-player-preferences',{detail:{
  graphics_quality:dashboard.settings?.graphics_quality,
  master_volume:dashboard.settings?.master_volume,
  mouse_sensitivity:dashboard.settings?.mouse_sensitivity,
  keybindings:dashboard.settings?.keybindings
 }}));
 draw();
}
async function savePreferences(patch){
 if(!session?.access_token)return false;
 await rpc('settings',patch);
 if(dashboard?.settings)Object.assign(dashboard.settings,patch);
 return true;
}
async function saveCloudBindings(bindings){
 if(!session?.access_token)return false;
 await rpcNamed('xtank_save_keybindings',{p_bindings:bindings});
 if(dashboard?.settings)dashboard.settings.keybindings={...bindings};
 return true;
}
function button(label,action,klass=''){
 return `<button type="button" data-action="${action}" class="${klass}">${label}</button>`;
}
let authMode='login';
function setAuthMode(mode,{keepStatus=false}={}){
 authMode=mode==='signup'?'signup':'login';
 const form=$('#xtankAuthForm');if(!form)return;
 const signup=authMode==='signup';
 const confirm=$('#xtankSignupConfirm');
 confirm.hidden=!signup;
 const confirmInput=confirm.querySelector('input');
 confirmInput.required=signup;confirmInput.disabled=!signup;
 const pass=form.elements.password;
 pass.minLength=signup?8:6;
 pass.autocomplete=signup?'new-password':'current-password';
 $('#xtankAuthTitle').textContent=signup?'建立帳號':'登入';
 $('#xtankAuthSubmit').textContent=signup?'註冊並建立帳號':'登入';
 $('#xtankAuthSubmit').value=signup?'signup':'login';
 $('#xtankAuthHint').textContent=signup?'請使用尚未註冊的電子郵件，密碼至少 8 個字元。':'已有帳號請直接登入；不需要重新註冊。';
 $('#xtankAuthModeLogin').classList.toggle('active',!signup);
 $('#xtankAuthModeSignup').classList.toggle('active',signup);
 $('#xtankAuthModeLogin').setAttribute('aria-selected',String(!signup));
 $('#xtankAuthModeSignup').setAttribute('aria-selected',String(signup));
 if(!keepStatus)msg('');
}
function authView(){
 content.innerHTML=`<div class="xtank-auth">
 <section class="xtank-welcome" aria-label="開始遊戲"><p class="xtank-welcome-title">免費 3D 坦克對戰</p><p>選擇坦克、配裝武器，在五座戰場與 AI 練習或加入多人房間。</p><button type="button" id="xtankGuestContinue" hidden>免登入 · 立即練習</button><small>遊客練習不保存正式戰績。</small></section>
 <nav id="xtankAuthModeTabs" class="xtank-auth-tabs" role="tablist" aria-label="帳號登入或註冊">
  <button type="button" id="xtankAuthModeLogin" role="tab" aria-selected="true">登入</button>
  <button type="button" id="xtankAuthModeSignup" role="tab" aria-selected="false">建立新帳號</button>
 </nav>
 <h2 id="xtankAuthTitle">登入</h2>
 <p id="xtankAuthHint" class="xtank-auth-hint">已有帳號請直接登入；不需要重新註冊。</p>
 <form id="xtankAuthForm">
 <label>電子郵件<input type="email" name="email" autocomplete="email" required placeholder="player@example.com"></label>
 <label>密碼<input type="password" name="password" autocomplete="current-password" minlength="6" required></label>
 <label id="xtankSignupConfirm" hidden>確認密碼<input type="password" name="confirmation" autocomplete="new-password" minlength="8" disabled></label>
 <button id="xtankAuthSubmit" type="submit" name="mode" value="login">登入</button>
 </form>
 <button type="button" id="xtankRecoverPassword">忘記密碼</button>
 <button type="button" id="xtankAnonymousAccount" hidden>建立可升級的匿名遊客帳號</button>
 </div>`;
 $('#xtankAuthModeLogin').onclick=()=>setAuthMode('login');
 $('#xtankAuthModeSignup').onclick=()=>setAuthMode('signup');
 setAuthMode('login',{keepStatus:true});
 // Public users can play AI immediately; authenticated commerce and progress
 // remain blocked until a real Auth session is established.
 $('#xtankGuestContinue').hidden=false;
 $('#xtankAnonymousAccount').hidden=!localQaGuest;
 $('#xtankGuestContinue').addEventListener('click',()=>{
  if(session?.access_token)return;
  qaGuest=true;tab='home';gate();hide();
  document.dispatchEvent(new CustomEvent('xtank-guest-entered'));
 });
 $('#xtankAnonymousAccount').addEventListener('click',()=>run(async()=>{
  const data=await rest('/auth/v1/signup',{body:{}});
  if(!data.access_token||!data.user?.id||data.user?.is_anonymous!==true)
    throw Error('匿名登入尚未在專案啟用');
  saveSession({...data,needsAccountUpgrade:true,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)});
  await rpc('initialize',{});
  await reload();
  msg('匿名玩家已建立。請在登出或換裝置前升級並驗證信箱。');
 }));
 $('#xtankRecoverPassword').addEventListener('click',()=>run(async()=>{
  const email=$('#xtankAuthForm input[name=email]').value.trim();
  if(!email||!email.includes('@'))throw Error('請先輸入電子郵件');
  try{
   await rest('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),{body:{email}});
  }catch(error){error.userFacingMessage=authErrorMessage(error,'recover');throw error;}
  msg('如果帳號存在，密碼重設郵件已寄出；請檢查收件匣與垃圾郵件。');
 }));
 $('#xtankAuthForm').addEventListener('submit',e=>{
  e.preventDefault();
  const mode=authMode,form=e.currentTarget;
  const email=form.elements.email.value.trim(),password=form.elements.password.value;
  run(async()=>{
   if(mode==='signup')validateRegistration(email,password,form.elements.confirmation.value);
   await signIn(email,password,mode==='signup');
  });
 });
}

function bar(){
 const profile=dashboard.profile,progress=dashboard.progress;
 const balance=dashboard.wallet.find(x=>x.currency_code==='COIN')?.balance??0;
 return `<div class="xtank-account-user"><strong>${escaped(profile.display_name)}</strong>
 <span>Lv. ${progress.level}</span><span>XP ${progress.total_xp}</span><span>金幣 ${balance}</span>
 <button type="button" data-action="logout">登出</button></div>
 <nav class="xtank-account-nav">${[...[['home','總覽'],['garage','機庫'],['inventory','背包配裝'],['shop','商店'],['ledger','交易紀錄'],['battleStats','戰績'],['rank','排行榜'],['friends','好友'],['settings','設定']],...(session?.needsAccountUpgrade||session?.user?.is_anonymous?[['upgrade','升級正式帳號']]:[])].map(([id,t])=>button(t,'tab:'+id,id===tab?'active':'')).join('')}</nav>`;
}
function arsenalReference(){
 // The codex explains every implemented weapon and item without bypassing
 // ownership or inventing merchant prices for products not on sale.
 const offers=new Set((catalog?.offers||[]).map(o=>o.weapon_id||o.item_id));
 const owned=new Set((dashboard?.inventory||[]).filter(v=>Number(v.quantity)>0).map(v=>v.weapon_id||v.item_id));
 const weaponType=w=>w.mine?(w.hidden?'隱形地雷':'接觸地雷'):
  w.arc&&w.proximity?'曲射空爆':w.proximity?'空爆高射炮':
  w.arc?'曲射':w.beam?'遠距雷射':w.homing?'追蹤飛彈':'直線射擊';
 const status=id=>owned.has(id)?'已持有':offers.has(id)?'商城販售中':'尚未上架';
 const weaponCard=([id,w])=>'<details class="arsenal-card"><summary>'+equipmentIcon(id)+
  '<span><strong>'+escaped(w.name)+'</strong><small>'+escaped(weaponType(w))+' · '+escaped(status(id))+'</small></span></summary>'+
  '<dl><dt>傷害</dt><dd>'+escaped(w.damage)+'</dd>'+
  '<dt>射程</dt><dd>'+(w.mine?'接觸觸發':escaped(w.range)+' 公尺')+'</dd>'+
  '<dt>冷卻</dt><dd>'+escaped(w.cooldown)+' 秒</dd>'+
  '<dt>彈量</dt><dd>'+(w.ammo<0?'無限':escaped(w.ammo))+'</dd>'+
  (w.splash?'<dt>爆炸範圍</dt><dd>'+escaped(w.splash)+' 公尺</dd>':'')+
  (w.proximity?'<dt>空爆距離</dt><dd>'+escaped(w.proximity)+' 公尺</dd>':'')+
  '</dl></details>';
 const itemCard=([id,item])=>'<details class="arsenal-card"><summary>'+
  equipmentIcon(id)+'<span><strong>'+escaped(item.name)+'</strong>'+
  '<small>'+escaped(status(id))+'</small></span></summary>'+
  '<dl><dt>冷卻時間</dt><dd>'+escaped(item.cooldown)+' 秒</dd>'+
  '<dt>道具槽</dt><dd>裝備後可選擇使用</dd></dl></details>';
 return '<details class="arsenal-reference"><summary>戰鬥圖鑑｜25 種武器、11 種道具（點擊展開）</summary>'+
  '<p>完整遊戲規則圖鑑，非可購買清單。僅有實際持有並裝備的武器及道具可投入正式對戰；未上架商品不提供虛構售價。</p>'+
  '<h3>武器</h3><div class="arsenal-book-grid">'+Object.entries(WEAPONS).map(weaponCard).join('')+'</div>'+
  '<h3>道具</h3><div class="arsenal-book-grid">'+Object.entries(ITEMS).map(itemCard).join('')+'</div>'+
  '</details>';
}
function panel(){
 if(tab==='upgrade')return `<h2>將匿名遊客升級成正式帳號</h2>
 <p>綁定信箱並驗證後設定密碼，會沿用目前的玩家 ID、背包和進度。
 匿名帳號一旦登出或遺失裝置資料，尚未綁定的進度無法找回。</p>
 <form id="xtankLinkAnonymousEmail"><label>電子郵件<input type="email" name="email" required autocomplete="email"></label>
 <button type="submit">寄送信箱綁定驗證信</button></form>
 <form id="xtankFinishAnonymousUpgrade"><label>設定正式密碼（完成信箱驗證後）<input type="password" name="password" minlength="8" required></label>
 <button type="submit">完成升級並保留原玩家 ID</button></form>`;
 if(tab==='home')return `<h2>玩家總覽</h2><dl class="xtank-stats">${Object.entries({坦克等級:activeVehicle?.level||1,坦克經驗:activeVehicle?.total_xp||0,剩餘升級點:activeVehicle?.unspent_points||0,已玩場次:dashboard.stats.matches_played,勝場:dashboard.stats.wins,擊殺:dashboard.stats.kills}).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
 <p>此處資料會永久保存至 Supabase；單機與玩家自架 LAN 不發放官方獎勵。</p>`;
 if(tab==='garage')return `<h2>機庫：8 種坦克</h2><p>可分配升級點：${dashboard.progress.unspent_points} 點。每台坦克獨立升級。</p>
  <p>可拖曳旋轉查看自製坦克 3D 模型，選擇款式會同步更新準備出戰的坦克。</p>
  <div id="xtankGaragePreview" class="xtank-garage-preview" role="group" aria-label="可旋轉坦克模型"></div>
  <div class="xtank-card-grid">${dashboard.tanks.map(x=>{
 const t=catalog.tanks.find(t=>t.tank_id===x.tank_id),levels=dashboard.upgrades.filter(u=>u.tank_id===x.tank_id);
 return `<article><h3>${escaped(x.tank_id)}-TANK · Lv.${x.level}</h3>
 <p>HP ${t?.base_hp??'-'}／護盾 ${t?.base_shield??'-'}／速度 ${TANKS[x.tank_id]?.speed??t?.speed??'-'} m/s</p>
 <p>升級：${['speed','attack','defense','energy','collision'].map(key=>({speed:'速度',attack:'攻擊',defense:'防禦',energy:'護盾',collision:'碰撞傷害'})[key]+' Lv.'+(levels.find(v=>v.attribute===key)?.level||0)).join('、')}</p>
 ${button('選用此坦克','tank:'+x.tank_id)}
 <div class="xtank-upgrades">${['speed','attack','defense','energy','collision'].map(a=>button(({speed:'速度',attack:'攻擊',defense:'防禦',energy:'護盾',collision:'碰撞傷害'})[a]+' +1','upgrade:'+x.tank_id+':'+a)).join('')}</div>
 </article>`}).join('')}</div>`;
 if(tab==='inventory')return `<h2>背包及配裝</h2><p>已持有物品：</p>
 <div class="xtank-inventory">${dashboard.inventory.length?dashboard.inventory.map(x=>`<span>${escaped(x.weapon_id||x.item_id||x.cosmetic_id)} × ${x.quantity}</span>`).join(''):'目前沒有購買的物品'}</div>
 <h3>已儲存配裝</h3>${dashboard.loadouts.length?dashboard.loadouts.map(x=>`<p>${escaped(x.tank_id)} / ${escaped(x.name)} (${x.is_selected?'使用中':'未選'}) <button type="button" data-edit-loadout="${escaped(x.loadout_id)}">載入編輯</button> <button type="button" data-manage-loadout="select:${escaped(x.loadout_id)}" ${x.is_selected?'disabled':''}>設為使用中</button> <button type="button" data-manage-loadout="delete:${escaped(x.loadout_id)}">刪除配裝</button></p>`).join(''):'尚未儲存配裝'}
 <p>戰鬥內仍可按數字鍵 1–7 切換武器；正式對戰需由伺服器讀取已保存的配裝。</p>
 <h3>為指定坦克裝備／管理同型號預設</h3><p>「套用」更新這台坦克的實際裝備；「儲存預設」僅保存同型號方案，不會自動套用到其他坦克。</p><form id="xtankLoadoutForm">
 <label>指定坦克<select name="vehicle_id">${vehicles.map(v=>`<option value="${escaped(v.vehicle_id)}" ${v.vehicle_id===activeVehicle?.vehicle_id?'selected':''}>${escaped(v.name)} · ${escaped(v.tank_id)}-TANK</option>`).join('')}</select></label>
 <label>配裝名稱<input name="name" maxlength="40" value="標準配置" required></label>
 <div class="xtank-slot-grid">${Array.from({length:7},(_,i)=>`<label>武器 ${i+1}<select name="weapon_${i+1}">
 <option value="">— 空槽 —</option>${catalog.weapons.filter(w=>['hurricane','death_knight','vulcan','plasma','emp'].includes(w.weapon_id)||dashboard.inventory.some(v=>v.weapon_id===w.weapon_id)).map(w=>`<option value="${escaped(w.weapon_id)}">${escaped(w.display_name)}</option>`).join('')}
 </select></label>`).join('')}</div>

 <p>道具最多選 7 格，F1–F7 切換道具，空白鍵或滑鼠右鍵使用。</p>
 <div class="xtank-slot-grid">${Array.from({length:7},(_,i)=>`<label>道具 ${i+1}<select name="item_${i+1}"><option value="">— 空槽 —</option>${catalog.items.filter(x=>dashboard.inventory.some(v=>v.item_id===x.item_id&&v.quantity>0)).map(x=>`<option value="${escaped(x.item_id)}">${escaped(x.display_name)}</option>`).join('')}</select></label>`).join('')}</div>
 <button type="submit" name="intent" value="equip">套用裝備到這台坦克</button><button type="submit" name="intent" value="save">儲存／更新同型號配裝預設</button></form>`;
 if(tab==='shop'){
 const offers=catalog.offers||[];
 const lookup=o=>catalog.weapons.find(x=>x.weapon_id===o.weapon_id)||catalog.items.find(x=>x.item_id===o.item_id);
 const name=o=>escaped(lookup(o)?.display_name||o.offer_key);
 const art=o=>equipmentIcon(String(o.weapon_id||o.item_id||''));
 const tiles=kind=>offers.map((o,i)=>({o,i})).filter(({o})=>(o.weapon_id?'weapon':'item')===kind).map(({o,i})=>`<button type="button" class="shop-tile" data-shop-select="${i}" data-shop-category="${kind}" title="${name(o)}" aria-pressed="false">${art(o)}<strong>${name(o)}</strong><small>${escaped(o.unit_price)} ${escaped(o.currency_code)}</small></button>`).join('')||'<p class="shop-no-stock">暫無商品</p>';
 const panels=offers.map((o,i)=>{
  const potion=o.item_id==='level_potion',item=lookup(o),w=WEAPONS[o.weapon_id],detail=[item?.category&&'類型：'+item.category,item?.cooldown_ms!=null&&'冷卻：'+item.cooldown_ms+' 毫秒',item?.max_stack!=null&&'堆疊上限：'+item.max_stack].filter(Boolean).join('／');
  return `<article class="shop-detail" data-shop-detail="${i}" hidden><div class="shop-product-art">${art(o)}</div><h3>${name(o)}</h3><p>${potion?'購買後立即讓目前選用的坦克提升 5 級，並獲得對應升級點。不放入背包，最高 999 級。':escaped(detail||'詳情以遊戲內裝備欄為準')}</p>${potion?`<p><strong>目前坦克：${escaped(activeVehicle?.tank_id||'未選擇')}${activeVehicle?' · LV. '+(activeVehicle.level||1)+' → '+Math.min(999,(activeVehicle.level||1)+5):''}</strong></p>`:''}<dl>${w?`<dt>傷害</dt><dd>${w.damage}</dd><dt>射程</dt><dd>${w.mine?"接觸觸發":w.range+" m"}</dd><dt>冷卻</dt><dd>${w.cooldown} 秒</dd><dt>初始彈量</dt><dd>${w.ammo<0?"∞":w.ammo}</dd>${w.splash?`<dt>爆炸半徑</dt><dd>${w.splash} m</dd>`:""}`:""}<dt>單次獲得</dt><dd>${escaped(o.quantity)}</dd><dt>售價</dt><dd>${escaped(o.unit_price)} ${escaped(o.currency_code)}</dd></dl>${potion&&(!activeVehicle||activeVehicle.level>=999)?'<button type="button" class="shop-buy" disabled>未選坦克或已滿級</button>':`<div class="shop-quantity-controls"><label>購買數量 <input data-shop-qty="${escaped(o.offer_id)}" type="number" min="1" max="${shopLimit(o)}" step="1" value="1" inputmode="numeric"></label><p>合計 <strong data-shop-subtotal>${escaped(o.unit_price)} ${escaped(o.currency_code)}</strong></p><div class="shop-purchase-buttons">${button('加入購物車','cartAdd:'+o.offer_id,'shop-add')}${button(potion?'購買並立即升級':'立即購買','buy:'+o.offer_id,'shop-buy')}</div></div>`}</article>`;
 }).join('');
 const inventory=(dashboard.inventory||[]).map(x=>{const item=catalog.weapons.find(v=>v.weapon_id===x.weapon_id)||catalog.items.find(v=>v.item_id===x.item_id);const label=escaped(item?.display_name||x.weapon_id||x.item_id||x.cosmetic_id),kind=x.weapon_id||x.item_id;return '<div class="shop-owned" title="'+label+'" aria-label="'+label+' × '+escaped(x.quantity)+'">'+(kind?equipmentIcon(kind):'<span class="shop-unknown-item">?</span>')+'<b>×'+escaped(x.quantity)+'</b><span class="shop-owned-caption">'+label+'</span></div>';}).join('')||'<p class="shop-owned-empty">目前沒有已購買物品</p>';
 const balance=dashboard.wallet.find(x=>x.currency_code==='COIN')?.balance??0;
 return `<div class="classic-shop-screen"><div class="classic-window-title">商城大廳</div><h2 class="classic-shop-heading">軍火商城</h2><div class="classic-shop"><section class="shop-catalog" aria-label="商品選擇"><div class="shop-tools"><label>商品分類 <select id="shopCategory"><option value="all">全部</option><option value="weapon">武器</option><option value="ammo">彈藥</option><option value="item">道具</option></select></label></div><section data-shop-group="weapon"><h4>武器</h4><div class="shop-tiles">${tiles('weapon')}</div></section><section data-shop-group="ammo"><h4>彈藥</h4><div class="shop-ammo-notice">目前沒有獨立上架的彈藥商品</div></section><section data-shop-group="item"><h4>道具</h4><div class="shop-tiles">${tiles('item')}</div></section></section><section class="shop-inspect"><div class="classic-shop-logo"><strong>X<span> TANK</span></strong><small>ONLINE</small><b>SHOP</b></div><h3>道具情報</h3>${panels}<p id="shopNoSelection"${offers.length?' hidden':''}>商店暫無上架商品</p><p class="classic-shop-sale-note">出售功能尚未開放，價格不會自行推算。</p></section><aside class="shop-inventory"><h3>個人持有物品</h3><div class="shop-owned-list">${inventory}</div><div class="shop-balance">金幣 <strong>${escaped(balance)}</strong></div><section id="shopCart" class="shop-cart" aria-label="購物車"></section></aside></div>${arsenalReference()}</div>`;
 }
 if(tab==='battleStats')return '<h2>玩家戰績</h2><form id="battleStatsSearch"><label>玩家暱稱 <input name="query" minlength="3" maxlength="24" required></label><button type="submit">搜尋玩家</button></form><div id="battleStatsResults"></div><div id="battleStatsBody">載入戰績…</div>';
 if(tab==='ledger')return `<h2>交易紀錄與歷史戰績</h2><p>以下皆由正式資料庫讀取，單機與自架 LAN 對戰不產生正式獎勵。</p><div id="xtankLedgerContent">正在讀取交易紀錄…</div>`;
 if(tab==='rank')return `<h2>2026 賽季排行榜</h2>
 <label>模式 <select id="xtankRankMode"><option value="FFA">個人混戰</option><option value="TDM">團隊戰</option><option value="FLAG_HOLD">搶旗戰</option></select></label>
 <div id="xtankRankContent">讀取賽季排行榜中…</div>`;
 if(tab==='friends')return `<h2>好友</h2><div id="xtankFriendsList">讀取好友中…</div>
 <h3>搜尋玩家並邀請</h3>
 <form id="xtankFindPlayerForm"><label>玩家名稱<input name="query" placeholder="輸入至少 3 個字元" minlength="3" maxlength="24" required></label>
 <button type="submit">搜尋玩家</button></form>
 <div id="xtankPlayerSearchResults" role="status"></div>
 <form id="xtankFriendForm"><label>玩家 UUID <input name="player_id" placeholder="輸入好友玩家 ID" required></label>
 <button type="submit">送出好友邀請</button></form><h3>黑名單</h3><div id="xtankBlockedList">讀取中…</div>`;
 if(tab==='settings')return `<h2>設定</h2><form id="xtankSettingsForm">
 <label>玩家名稱<input name="name" minlength="3" maxlength="24" value="${escaped(dashboard.profile.display_name)}"></label>
 <label>主音量 (0–1)<input name="master_volume" type="number" min="0" max="1" step=".1" value="${dashboard.settings.master_volume}"></label>
 <label>滑鼠靈敏度<input name="mouse_sensitivity" type="number" min=".1" max="10" step=".1" value="${dashboard.settings.mouse_sensitivity}"></label>
 <label>畫面品質<select name="graphics_quality">
 ${[['auto','沿用本機設定'],['low','省電'],['balanced','平衡'],['high','高畫質']].map(([value,title])=>`<option value="${value}" ${dashboard.settings.graphics_quality===value?'selected':''}>${title}</option>`).join('')}
 </select></label>
 <p>登入時自動載入雲端畫質與快捷鍵設定。修改鍵位後會保存到帳號；高對比仍為本機設定。</p>
 <button type="submit">儲存設定</button></form>
 <form id="xtankChangePassword"><label>新密碼（至少 8 字）<input name="password" type="password" required minlength="8" autocomplete="new-password"></label><button type="submit">變更密碼</button></form>`;
 return '';
}
function recoveryView(){
 content.innerHTML='<div class="xtank-auth"><h2>設定新密碼</h2><p>提交成功前不會變更原本密碼。</p><form id="xtankRecoveryForm"><label>新密碼<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><label>確認新密碼<input name="confirmation" type="password" autocomplete="new-password" minlength="8" required></label><button type="submit">更新密碼</button></form><button type="button" id="xtankCancelRecovery">取消並返回登入</button></div>';
 if(recovery.error){msg(recovery.error);$('#xtankRecoveryForm').hidden=true;}
 $('#xtankCancelRecovery').onclick=()=>{recovery=null;draw();msg('已取消密碼重設。');};
 $('#xtankRecoveryForm').addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.currentTarget;
  run(async()=>{
   const token=recovery?.token;
   if(!token)throw Error('重設連結無效，請重新寄信');
   const password=validateRecoveryPasswords(form.elements.password.value,form.elements.confirmation.value);
   await rest('/auth/v1/user',{method:'PUT',token,body:{password}});
   recovery=null;saveSession(null);dashboard=null;catalog=null;draw();msg('密碼已更新，請用新密碼登入。');
  });
 });
}
function guestPanel(){
 const gear=readPracticeGear(window.localStorage);
 const nav='<nav class="xtank-account-nav"><button data-guest-tab="garage">機庫選車</button><button data-guest-tab="inventory">練習裝備</button><button data-guest-tab="shop">軍火商城</button><button data-guest-tab="home">正式登入</button></nav>';
 if(tab==='garage'){
  content.innerHTML=nav+'<section class="xtank-account-panel"><h2>八款坦克 · 練習機庫</h2><p>選擇後會套用下一場單機對戰。可拖曳旋轉預覽；正式升級需登入。</p><div id="xtankGaragePreview" class="xtank-garage-preview" role="group" aria-label="坦克 3D 模型預覽"></div><div class="xtank-card-grid">'+
   Object.entries(TANKS).map(([id,v])=>'<article><h3>'+id+'-TANK</h3><p>生命 '+v.hp+'／護盾 '+v.shield+'／速度 '+v.speed+'</p><p>技能 '+v.ability+'</p><button type="button" data-guest-tank="'+id+'">選用 '+id+'-TANK</button></article>').join('')+'</div></section>';
  const selectPracticeTank=kind=>{
   const select=$('#tankSelect');select.value=kind;select.dispatchEvent(new Event('change',{bubbles:true}));
   msg('已選用 '+kind+'-TANK');
  };
  try{disposeGaragePreview=mountGaragePreview($('#xtankGaragePreview'),$('#tankSelect').value,selectPracticeTank)}
  catch(error){$('#xtankGaragePreview').textContent='此裝置無法啟動預覽：'+error.message}
  content.querySelectorAll('[data-guest-tank]').forEach(button=>button.addEventListener('click',()=>{
   const kind=button.dataset.guestTank,previewSelect=$('#xtankGaragePreview select');
   // Keep the current canvas, comparison angle and focused card in place.
   if(previewSelect){
    previewSelect.value=kind;
    previewSelect.dispatchEvent(new Event('change',{bubbles:true}));
   }else selectPracticeTank(kind);
  }));
 }else if(tab==='inventory'){
  content.innerHTML=nav+'<section class="xtank-account-panel"><h2>武器／道具練習配裝</h2><p>本機儲存，直接套用下一場練習；不代表正式帳號庫存。</p><form id="xtankGuestGearForm"><label>主要出戰武器<select name="weapon">'+
  GUEST_WEAPONS.map(([id,name])=>'<option value="'+id+'" '+(gear.weapon===id?'selected':'')+'>'+name+'</option>').join('')+
  '</select></label><h3>七格道具（從 11 種選擇）</h3><div class="xtank-guest-items">'+
  Array.from({length:7},(_,i)=>'<label>F'+(i+1)+'<select name="slot_'+(i+1)+'"><option value="">— 空槽 —</option>'+
   GUEST_ITEMS.map(([id,name])=>'<option value="'+id+'" '+(gear.slots[i]===id?'selected':'')+'>'+name+'</option>').join('')+
   '</select></label>').join('')+
  '</div><button type="submit">儲存練習配裝</button></form><p>正式裝備上限也是 7 格；這裡只影響本機練習。</p></section>';
  $('#xtankGuestGearForm').addEventListener('submit',event=>{event.preventDefault();const f=event.currentTarget;const slots=Array.from({length:7},(_,i)=>f.elements['slot_'+(i+1)].value);const equipped=slots.filter(Boolean);if(new Set(equipped).size!==equipped.length){msg('每種道具只能裝備一格');return;}const saved=savePracticeGear(window.localStorage,{weapon:f.elements.weapon.value,slots});msg('已儲存 '+GUEST_WEAPONS.find(([id])=>id===saved.weapon)[1]+'；下場對戰生效')});
 }else{
  content.innerHTML=nav+'<section id="xtankGuestShop" class="xtank-account-panel"><h2>軍火商城</h2><p>可先查看單機可試用的武器與道具。正式價格、購買金幣扣款與背包入庫需要登入，由伺服器完成，不提供假購買。</p><div class="xtank-card-grid">'+
  [...GUEST_WEAPONS.map(([id,name])=>[id,name,'武器']),...GUEST_ITEMS.map(([id,name])=>[id,name,'道具'])].map(([id,name,category])=>'<article><div class="xtank-guest-stock-heading">'+equipmentIcon(id)+'<h3>'+escaped(name)+'</h3></div><p>'+category+' · '+escaped(id)+'</p><p>正式售價：登入後查看</p></article>').join('')+
  '</div><button id="xtankGuestShopLogin" type="button">登入／註冊以使用正式商城</button><button id="xtankGuestEquipmentOpen" type="button">回練習裝備</button></section>';
  $('#xtankGuestShopLogin').addEventListener('click',()=>{afterLoginTab='shop';tab='home';draw()});
  $('#xtankGuestEquipmentOpen').addEventListener('click',()=>{tab='inventory';draw()});
 }
 content.querySelectorAll('[data-guest-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.guestTab;draw()}));
}
function draw(){
 if(disposeGaragePreview){disposeGaragePreview();disposeGaragePreview=null;}
 gate();if(!qaGuest&&!activeVehicle)overlay.hidden=false;
 if(overlay.hidden)return;
 if(recovery){recoveryView();return;}
 if(!session?.access_token){if(qaGuest&&['garage','inventory','shop'].includes(tab))guestPanel();else authView();return}
 if(!dashboard||!catalog){
  content.innerHTML='<p>正在讀取玩家資料。如未載入，請重新整理或切換帳號。</p>'+
   '<button type="button" id="xtankReloadProfile">重新讀取帳號</button>'+
   '<button type="button" id="xtankSwitchAccount">改用其他帳號登入</button>';
  $('#xtankReloadProfile').onclick=()=>run(async()=>{await getToken();await rpc('initialize',{});await reload();msg('帳號資料已恢復')});
  $('#xtankSwitchAccount').onclick=()=>{saveSession(null);dashboard=null;catalog=null;draw()};
  return;
 }
 // The vehicle roster is a selection screen. The separate inventory tab must
  // render its full seven-weapon / seven-item loadout editor, not re-open garage.
  if(!qaGuest&&(!activeVehicle||tab==='garage')){rosterView();return;}
 content.innerHTML=bar()+`<section class="xtank-account-panel">${panel()}</section>`;
 if(tab==='garage'){
  try{
   const selected=$('#tankSelect')?.value||dashboard.tanks[0]?.tank_id||'X';
   disposeGaragePreview=mountGaragePreview($('#xtankGaragePreview'),selected,kind=>{
    const tank=$('#tankSelect');if(tank)tank.value=kind;
   });
  }catch(error){
   const root=$('#xtankGaragePreview');if(root)root.textContent='此裝置無法開啟 3D 機庫預覽：'+error.message;
  }
 }
 if(tab==='shop'){
  const tiles=[...content.querySelectorAll('[data-shop-select]')],details=[...content.querySelectorAll('[data-shop-detail]')];
  const selectShop=tile=>{shopSelectedOffer=tile?catalog.offers[Number(tile.dataset.shopSelect)]?.offer_id:null;tiles.forEach(t=>t.setAttribute('aria-pressed',String(t===tile)));details.forEach(d=>d.hidden=!tile||d.dataset.shopDetail!==tile.dataset.shopSelect);const empty=$('#shopNoSelection');if(empty){empty.hidden=Boolean(tile);if(!tile)empty.textContent=$('#shopCategory')?.value==='ammo'?'目前沒有獨立上架的彈藥商品':'商店暫無上架商品';}};
  tiles.forEach(t=>t.addEventListener('click',()=>selectShop(t)));
  $('#shopCategory')?.addEventListener('change',e=>{content.querySelectorAll('[data-shop-group]').forEach(g=>g.hidden=e.target.value!=='all'&&g.dataset.shopGroup!==e.target.value);selectShop(tiles.find(t=>e.target.value==='all'||t.dataset.shopCategory===e.target.value));});
  selectShop(tiles.find(t=>catalog.offers[Number(t.dataset.shopSelect)]?.offer_id===shopSelectedOffer)||tiles[0]);
  details.forEach(d=>{const input=d.querySelector('[data-shop-qty]');if(!input)return;const o=shopOffer(input.dataset.shopQty);input.addEventListener('input',()=>{try{const q=shopQty(input.value,shopLimit(o));d.querySelector('[data-shop-subtotal]').textContent=(Number(o.unit_price)*q).toLocaleString('zh-TW')+' '+o.currency_code;}catch{d.querySelector('[data-shop-subtotal]').textContent='請輸入有效數量';}});});
  renderShopCart();
 }
 if(tab==='friends')Promise.all([
   rpcNamed('xtank_social_api',{p_action:'list'}),
   rpcNamed('xtank_blocks_api',{p_action:'list'})
  ]).then(([data,blocklist])=>{
   const target=$('#xtankFriendsList');
   if(target)target.innerHTML=(data.friends||[]).map(f=>`<p>${escaped(f.friend_name)}　${escaped(f.status)} ${f.status==='pending'&&f.friend_id===dashboard.profile.player_id?button('接受邀請','accept:'+f.player_id):''} ${button('封鎖','block:'+(f.player_id===dashboard.profile.player_id?f.friend_id:f.player_id))}</p>`).join('')||'<p>目前沒有好友邀請</p>';
   target?.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
    const [action,targetId]=b.dataset.action.split(':');
    if(action==='block'&&!confirm('確定要封鎖這名玩家並解除好友關係？'))return;
    run(async()=>{
     await rpcNamed('xtank_social_api',{p_action:action,p_target:targetId});
     draw();msg(action==='block'?'已封鎖玩家':'已接受好友邀請');
    });
   });
   const blocked=$('#xtankBlockedList');
   if(blocked)blocked.innerHTML=(blocklist.blocked||[]).map(x=>
    `<p>${escaped(x.name)}（${escaped(x.player_id)}）${button('解除封鎖','unblock:'+x.player_id)}</p>`
   ).join('')||'<p>黑名單為空</p>';
   blocked?.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.action.slice('unblock:'.length);
    run(async()=>{
     await rpcNamed('xtank_blocks_api',{p_action:'unblock',p_target:id});
     draw();msg('已解除封鎖，玩家可以重新發送好友邀請');
    });
   });
  }).catch(e=>msg(e.message));
 $('#xtankFindPlayerForm')?.addEventListener('submit',async event=>{
  event.preventDefault();
  const output=$('#xtankPlayerSearchResults');
  if(!output)return;
  output.textContent='搜尋中…';
  try{
   const query=event.target.elements.query.value.trim();
   const found=await rpcNamed('xtank_find_players',{p_query:query});
   if(!output.isConnected)return;
   output.innerHTML=(found.players||[]).map(player=>`<p>${escaped(player.name)} <small>${escaped(player.player_id)}</small> ${button('送出好友邀請','invite:'+player.player_id)}</p>`).join('')||'<p>找不到符合的玩家</p>';
   output.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>{
    const [,id]=button.dataset.action.split(':');
    run(async()=>{
     await rpcNamed('xtank_social_api',{p_action:'invite',p_target:id});
     draw();msg('已送出好友邀請');
    });
   });
  }catch(error){if(output.isConnected)output.textContent='搜尋失敗：'+error.message}
 });
 $('#xtankFriendForm')?.addEventListener('submit',e=>{e.preventDefault();const f=e.target;run(async()=>{await rpcNamed('xtank_social_api',{p_action:'invite',p_target:f.elements.player_id.value.trim()});draw();msg('已送出邀請')})});
 content.querySelectorAll('[data-manage-loadout]').forEach(button=>button.addEventListener('click',()=>{
  const [action,id]=button.dataset.manageLoadout.split(':');
  if(action==='delete'&&!confirm('確定要刪除這份配裝？此操作無法復原。'))return;
  run(async()=>{
   await rpcNamed('xtank_manage_loadout',{p_action:action,p_loadout_id:id});
   await reload();
   msg(action==='select'?'已選用此配裝':'配裝已刪除');
  });
 }));
 const loadoutForm=$('#xtankLoadoutForm');
 if(loadoutForm){
  const syncVehicleGear=()=>{
   const current=vehicles.find(v=>v.vehicle_id===loadoutForm.elements.vehicle_id.value);
   if(!current)return;
   for(let i=1;i<=7;i++)for(const [kind,values] of [['weapon',current.weapons],['item',current.items]]){
    const field=loadoutForm.elements[kind+'_'+i];
    const selected=values?.[i-1]||'';
    field.value=[...field.options].some(option=>option.value===selected)?selected:'';
   }
  };
  loadoutForm.elements.vehicle_id.addEventListener('change',()=>{delete loadoutForm.dataset.editLoadout;syncVehicleGear()});
  syncVehicleGear();
  content.querySelectorAll('[data-edit-loadout]').forEach(button=>button.addEventListener('click',()=>{
   const selected=dashboard.loadouts.find(x=>x.loadout_id===button.dataset.editLoadout);
   if(!selected)return;
   const vehicle=vehicles.find(v=>v.vehicle_id===activeVehicle?.vehicle_id&&v.tank_id===selected.tank_id)||vehicles.find(v=>v.tank_id===selected.tank_id);
   if(!vehicle){msg('尚未建立此型號坦克，無法編輯此預設');return;}
   loadoutForm.elements.vehicle_id.value=vehicle.vehicle_id;
   loadoutForm.elements.name.value=selected.name;
   loadoutForm.dataset.editLoadout=selected.loadout_id;
   for(let i=1;i<=7;i++)loadoutForm.elements['weapon_'+i].value='';
   for(let i=1;i<=7;i++)loadoutForm.elements['item_'+i].value='';
   for(const slot of dashboard.slots.filter(x=>x.loadout_id===selected.loadout_id)){
    const field=loadoutForm.elements[slot.slot_type+'_'+slot.slot_number];
    if(field){
     const value=slot.slot_type==='weapon'?slot.weapon_id:slot.item_id;
     if([...field.options].some(option=>option.value===value))field.value=value;
    }
   }
   msg('目前正在編輯：'+selected.name+'；儲存後將更新原配裝，而非另外新增。');
  }));
 }
 $('#xtankLoadoutForm')?.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 run(async()=>{
  const slots=[...Array.from({length:7},(_,i)=>({slot_type:'weapon',slot_number:i+1,ref:f.elements['weapon_'+(i+1)].value})),
   ...Array.from({length:7},(_,i)=>({slot_type:'item',slot_number:i+1,ref:f.elements['item_'+(i+1)].value}))].filter(v=>v.ref);
  const vehicle=vehicles.find(v=>v.vehicle_id===f.elements.vehicle_id.value);
  if(!vehicle)throw Error('請先選擇自己持有的坦克');
  const weapons=slots.filter(x=>x.slot_type==='weapon').map(x=>x.ref);
  const items=slots.filter(x=>x.slot_type==='item').map(x=>x.ref);
  if(!weapons.length||new Set(weapons).size!==weapons.length||new Set(items).size!==items.length)
   throw Error('請至少裝備一種武器，且每種武器及道具不得重複');
  const intent=e.submitter?.value==='save'?'save':'equip';
  if(intent==='equip'){
   // An exact vehicle-id RPC controls the next battle. Class-wide presets
   // never silently alter the equipment of a different owned vehicle.
   await vehicleRpc('equip',{vehicle_id:vehicle.vehicle_id,weapons,items});
   await reload();msg('已套用至 '+vehicle.name+'，下一場將使用這些武器與道具');
  }else{
   const saved=await rpcNamed('xtank_save_loadout',{p_tank_id:vehicle.tank_id,p_name:f.elements.name.value.trim(),p_slots:slots,p_loadout_id:f.dataset.editLoadout||null});
   await reload();msg('同型號配裝預設已儲存：'+saved+'；需點「套用裝備」才會影響出戰');
  }
 });
 });
 if(tab==='battleStats'){
 const body=$('#battleStatsBody'),results=$('#battleStatsResults');
 const view=async(id)=>{body.textContent='讀取中…';try{const data=await rpcNamed('xtank_public_battle_stats',{p_player_id:id});if(!body.isConnected)return;const stats=data.stats||{};body.innerHTML='<h3>'+escaped(data.name)+'</h3><dl class="xtank-stats">'+Object.entries({場次:stats.matches_played||0,勝場:stats.wins||0,敗場:stats.losses||0,擊殺:stats.kills||0,死亡:stats.deaths||0,助攻:stats.assists||0,奪旗:stats.flag_scores||0}).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+escaped(v)+'</dd></div>').join('')+'</dl><h3>坦克</h3>'+((data.vehicles||[]).map(v=>'<p>'+escaped(v.tank_id)+'-TANK · LV. '+escaped(v.level)+'</p>').join('')||'尚無坦克')+'<h3>最近 25 場</h3>'+((data.matches||[]).map(m=>'<p>'+escaped(m.mode_id)+' · '+escaped(m.map_id)+' · 擊殺 '+escaped(m.kills)+' / 死亡 '+escaped(m.deaths)+' · XP '+escaped(m.vehicle_xp??'—')+'</p>').join('')||'尚無戰績');}catch(e){body.textContent='讀取失敗：'+e.message;}};
 $('#battleStatsSearch').onsubmit=async e=>{e.preventDefault();try{const data=await rpcNamed('xtank_find_players',{p_query:e.currentTarget.elements.query.value.trim()});results.replaceChildren(...(data.players||[]).map(p=>{const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>view(p.player_id);return b;}));if(!results.childElementCount)results.textContent='找不到玩家';}catch(err){results.textContent=err.message;}};
 view(statsTarget||dashboard.profile.player_id);
 }
 if(tab==='ledger'){
  const ledger=$('#xtankLedgerContent');
  rpcNamed('xtank_player_history',{p_limit:25}).then(data=>{
   if(!ledger.isConnected)return;
   const date=value=>value?new Date(value).toLocaleString('zh-TW'):'—';
   const signed=n=>(Number(n)>0?'+':'')+Number(n||0);
   const rows=(data.wallet||[]).map(item=>
     '<article><strong>'+escaped(item.currency_code)+' '+signed(item.amount)+'</strong>　'+
     escaped(item.source_type)+'<small>　餘額 '+escaped(item.balance_after)+'／'+escaped(date(item.created_at))+'</small></article>').join('');
   const xpRows=(data.xp||[]).map(item=>
     '<article>經驗 '+signed(item.xp_delta)+'　'+escaped(item.source_type)+
     '<small>　累計 '+escaped(item.xp_after)+'／'+escaped(date(item.created_at))+'</small></article>').join('');
   const items=(data.inventory||[]).map(item=>
     '<article>'+escaped(item.item_kind)+' '+escaped(item.item_ref)+' × '+signed(item.quantity_delta)+
     '<small>　'+escaped(item.source_type)+'／'+escaped(date(item.created_at))+'</small></article>').join('');
   const battles=(data.matches||[]).map(item=>
     '<article>'+escaped(item.mode_id)+'／'+escaped(item.map_id)+
     '　擊破 '+escaped(item.kills)+'／被擊破 '+escaped(item.deaths)+
     '　XP '+signed(item.xp)+'／金幣 '+signed(item.currency_amount)+
     '<small>　'+escaped(item.reward_status||'—')+'／'+escaped(date(item.ended_at))+'</small></article>').join('');
   ledger.innerHTML='<h3>金幣異動</h3>'+(rows||'<p>尚無紀錄</p>')+
    '<h3>經驗異動</h3>'+(xpRows||'<p>尚無紀錄</p>')+
    '<h3>物品異動</h3>'+(items||'<p>尚無紀錄</p>')+
    '<h3>歷史正式對戰</h3>'+(battles||'<p>尚無紀錄</p>');
  }).catch(error=>{if(ledger.isConnected)ledger.textContent='讀取失敗：'+error.message});
 }
 if(tab==='rank'){
   const select=$('#xtankRankMode');
   select.value=rankMode;
   async function loadRank(){
     rankMode=select.value;
     try{
       const data=await rpcNamed('xtank_season_leaderboard',{p_mode_id:rankMode});
       const root=$('#xtankRankContent');if(!root)return;
       root.innerHTML=`<p>${escaped(data.season?.name||'尚無當前賽季')}</p><ol>${(data.players||[]).map(x=>`<li>第 ${x.rank} 名　${x.player_id?`<button type="button" class="player-stats-link" data-stats-player="${escaped(x.player_id)}">${escaped(x.display_name)}</button>`:escaped(x.display_name)}　積分 ${x.rating}　MMR ${x.mmr}　勝場 ${x.wins}</li>`).join('')}</ol>`;
       root.querySelectorAll('[data-stats-player]').forEach(b=>b.onclick=()=>window.xtankAccount.showBattleStats(b.dataset.statsPlayer));
     }catch(e){msg(e.message)}
   }
   select.onchange=loadRank;
   loadRank();
 }
 $('#xtankLinkAnonymousEmail')?.addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
   if(!session?.needsAccountUpgrade&&!session?.user?.is_anonymous)throw Error('目前不是匿名帳號');
   const token=await getToken();
   await rest('/auth/v1/user',{method:'PUT',token,body:{email:e.target.elements.email.value.trim()}});
   msg('綁定信已送出。請完成信箱驗證，再回遊戲設定密碼；玩家 ID 不會改變。');
  });
 });
 $('#xtankFinishAnonymousUpgrade')?.addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
   const token=await getToken();
   const verified=await rest('/auth/v1/user',{method:'GET',token});
   if(verified.is_anonymous===true||!verified.email_confirmed_at)
    throw Error('尚未完成信箱驗證，請先按郵件內的連結驗證');
   const changed=await rest('/auth/v1/user',{method:'PUT',token,body:{password:e.target.elements.password.value}});
   saveSession({...session,user:changed.user||changed,needsAccountUpgrade:false});
   await reload();tab='home';draw();
   msg('已升級為正式玩家，原本的玩家 ID 與進度保留。');
  });
 });
 $('#xtankChangePassword')?.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
   const token=await getToken();
   await rest('/auth/v1/user',{method:'PUT',token,body:{password:e.target.elements.password.value}});
   e.target.reset();msg('密碼已更新');
 })});
 $('#xtankSettingsForm')?.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const f=e.target;await rpc('rename',{name:f.elements.name.value});
  await rpc('settings',{master_volume:Number(f.elements.master_volume.value),mouse_sensitivity:Number(f.elements.mouse_sensitivity.value),graphics_quality:f.elements.graphics_quality.value});
  await reload();msg('設定已儲存');
 })});
 content.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{const parts=b.dataset.action.split(':');
 if(parts[0]==='tab'){tab=parts[1];if(tab==='battleStats')statsTarget=null;draw();return}
 if(parts[0]==='logout'){
  run(async()=>{
   let revoked=true;
   const token=await getToken().catch(()=>null);
   try{
    if(token)await rest('/auth/v1/logout?scope=local',{method:'POST',token});
    else revoked=false;
   }catch(error){revoked=false;console.warn('Auth session revoke failed:',error.message)}
   saveSession(null);dashboard=null;catalog=null;tab='home';draw();
   msg(revoked?'已登出並撤銷此裝置的更新權杖':'已退出此裝置，但伺服器憑證撤銷尚未確認');
  });
  return;
 }
 if(parts[0]==='tank'){const sel=$('#tankSelect');if(sel)sel.value=parts[1];hide();return}
 if(parts[0]==='upgrade')run(async()=>{await rpc('upgrade',{tank_id:parts[1],attribute:parts[2]});await reload();msg('坦克升級成功');return});
 if(parts[0]==='cartAdd'||parts[0]==='buy')run(async()=>{
  const o=shopOffer(parts[1]);if(!o)throw Error('商品已下架或尚未載入');
  const input=b.closest('.shop-detail')?.querySelector('[data-shop-qty]');
  const qty=shopQty(input?.value,shopLimit(o));
  if(parts[0]==='buy'){await submitShop([shopLine(o,qty)]);return;}
  const ctx=shopState();if(ctx.state.pending)throw Error('請先確認上次結帳');
  ctx.state.cart[o.offer_id]=shopQty(Number(ctx.state.cart[o.offer_id]||0)+qty,shopLimit(o));
  saveShopState(ctx);renderShopCart();msg('已加入購物車：'+shopName(o)+' × '+qty);
 });
 }));
}
async function run(fn){
 if(busy){msg('正在處理上一個操作，請完成後再試');return;}busy=true;msg('處理中…');
 try{await fn()}catch(e){msg(e.userFacingMessage||'操作失敗：'+(e.message||e))}finally{busy=false}
}
// Only an explicit recovery email callback opens the account centre automatically.
if(!qaGuest&&session?.user?.is_anonymous){session=null;try{localStorage.removeItem(storeKey);}catch{}}
if(recovery)show();
else if(session?.access_token){
 getToken().then(()=>rpc('initialize',{})).then(reload).catch(error=>{
  // Network/DB failure is not proof of a revoked Auth session.
  // Keep refresh tokens until the user explicitly switches accounts.
  dashboard=null;catalog=null;draw();
  msg('帳號資料暫時無法同步：'+(error?.message||'網路或伺服器異常')+'。請重新讀取，或改用其他帳號登入。');
 });
}
window.xtankAccount={show,hide,showBattleStats:(id=null)=>{statsTarget=id;tab='battleStats';show();},refresh:reload,getAccessToken:getToken,savePreferences,saveCloudBindings,getActiveVehicle:()=>activeVehicle,getNickname:()=>dashboard?.profile?.display_name,isQaGuest:()=>qaGuest,lobbyChat:body=>{if(!activeVehicle)throw Error('請先選擇坦克');return rpcNamed('xtank_lobby_chat',{p_vehicle_id:activeVehicle.vehicle_id,p_body:body??null});},
 getMatchReceipt:matchId=>rpcNamed('xtank_player_match_receipt',{p_match_id:matchId}),
 getSignedInPlayerId:()=>dashboard?.profile?.player_id??null,getAccountEpoch:()=>accountEpoch};

async function vehicleRpc(action,payload={}){return rpcNamed('xtank_vehicle_api',{p_action:action,p_payload:payload});}
function gate(){
 document.body.classList.remove('xtank-boot');
 if(qaGuest){
  document.body.classList.remove('xtank-before-lobby');
  launch.classList.remove('xtank-lobby-locked');
  overlay.classList.remove('xtank-login-gate');
  overlay.dataset.screen=['garage','inventory','shop'].includes(tab)?tab:'login';
  $('#xtankAccountClose').hidden=false;
  const guestTank=$('#tankSelect');if(guestTank)guestTank.disabled=false;
  return;
 }
 const screen=recovery?'recovery':!session?.access_token?'login':!activeVehicle||tab==='garage'||tab==='inventory'?'garage':tab==='shop'?'shop':'account';
 overlay.dataset.screen=screen;document.body.classList.toggle('xtank-before-lobby',!activeVehicle);
 launch.classList.toggle('xtank-lobby-locked',!activeVehicle);
 overlay.classList.toggle('xtank-login-gate',!activeVehicle);
 $('#xtankAccountClose').hidden=!activeVehicle;
 const sel=$('#tankSelect');if(sel)sel.disabled=true;
 const wallet=$('#lobbyWallet');if(wallet&&dashboard)wallet.textContent=Number(dashboard.wallet.find(x=>x.currency_code==='COIN')?.balance??0).toLocaleString('zh-TW');
 const level=$('#lobbyLevel');if(level&&dashboard)level.textContent='LV. '+(activeVehicle?.level||1);
 if(activeVehicle){sel.value=activeVehicle.tank_id;$('#playerName').value=dashboard.profile.display_name;const label=$('#activeVehicleLabel');if(label)label.textContent=dashboard.profile.display_name+' · '+activeVehicle.tank_id+'-TANK';}
}
const attrs=[['speed','速度'],['attack','攻擊'],['defense','防禦'],['energy','護盾'],['collision','碰撞傷害']];
const typeNames={X:'均衡型',D:'重裝型',M:'撞擊型',R:'極速型',H:'高速型',A:'雷達型',O:'重盾型',S:'隱形型'};
function rosterView(){
 if(rosterCreating){vehicleCreateView();return;}
 const owned=(kind,id)=>dashboard.inventory.some(v=>v[kind]===id&&Number(v.quantity)>0);
 const eq=(v)=>'<details><summary>裝備設定</summary><form data-equip="'+v.vehicle_id+'"><strong>武器（至少一種）</strong><div class="vehicle-equip">'+catalog.weapons.filter(x=>['hurricane','death_knight','vulcan','plasma','emp'].includes(x.weapon_id)||owned('weapon_id',x.weapon_id)).map(x=>'<label><input type="checkbox" name="weapon" value="'+escaped(x.weapon_id)+'" '+(v.weapons.includes(x.weapon_id)?'checked':'')+'>'+escaped(x.display_name)+'</label>').join('')+'</div><strong>道具</strong><div class="vehicle-equip">'+catalog.items.filter(x=>owned('item_id',x.item_id)&&GUEST_ITEMS.some(([id])=>id===x.item_id)).map(x=>'<label><input type="checkbox" name="item" value="'+escaped(x.item_id)+'" '+(v.items.includes(x.item_id)?'checked':'')+'>'+escaped(x.display_name)+'</label>').join('')+'</div><button type="submit">儲存裝備</button></form></details>';
 const focused=vehicles.find(v=>v.vehicle_id===focusVehicleId)||vehicles.find(v=>v.vehicle_id===activeVehicle?.vehicle_id)||vehicles[0]||null;
 if(focused)focusVehicleId=focused.vehicle_id;
 const entries=vehicles;
 const pages=Math.max(1,Math.ceil(entries.length/4));rosterPage=Math.max(0,Math.min(rosterPage,pages-1));
 const visible=entries.slice(rosterPage*4,rosterPage*4+4);
 const previewKind=focused?.tank_id;
 const profileName=dashboard.profile.display_name||'';
 const nickname=rosterNicknameDraft??(/^Player-[0-9a-f]{8}$/i.test(profileName)?'':profileName);
 const enterFor=v=>'<button id="rosterEnter" type="button" class="vehicle-enter" '+(v?'data-enter="'+v.vehicle_id+'"':'disabled')+'>'+(v?(activeVehicle?.vehicle_id===v.vehicle_id?'返回大廳':'使用 '+escaped(v.tank_id)+'-TANK 登入遊戲'):'請先建立並選擇坦克')+'</button>';
 const card=v=>'<button type="button" class="vehicle-card '+(v.vehicle_id===focused?.vehicle_id?'is-focused':'')+'" data-focus-vehicle="'+v.vehicle_id+'"><span class="vehicle-thumb" data-tank-thumb="'+escaped(v.tank_id)+'"><span class="vehicle-letter">'+escaped(v.tank_id)+'</span></span><span class="vehicle-card-label"><strong>'+escaped(v.tank_id)+'-TANK</strong><small>'+('LV. '+(v.level||1)+' · '+(v.is_selected?'已選用':'待命'))+'</small></span></button>';
 const cards=visible.map(card).join('');
 const pager=pages>1?'<div class="vehicle-page-buttons"><button type="button" data-roster-page="previous" '+(rosterPage===0?'disabled':'')+'>◀ 上一頁</button><span>'+(rosterPage+1)+' / '+pages+'</span><button type="button" data-roster-page="next" '+(rosterPage===pages-1?'disabled':'')+'>下一頁 ▶</button></div>':'';

 const detailFor=focused=>{
  const t=TANKS[focused?.tank_id||'X'],u=focused?.upgrades||{},xp=xpProgress(focused?.total_xp||0);
  return focused?'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h2 style="margin:0">'+escaped(focused.tank_id)+'-TANK</h2><button type="button" data-delete-vehicle="'+escaped(focused.vehicle_id)+'" style="background:#63292b;color:#fff;border:1px solid #bd6a6a;padding:7px 12px;border-radius:4px;cursor:pointer">刪除坦克</button></div><p class="vehicle-type">'+escaped(focused.tank_id)+'-TANK / '+typeNames[focused.tank_id]+'</p><p>LV. '+xp.level+' / 999　可用升級點：'+(focused.unspent_points||0)+'</p><progress max="100" value="'+xp.percent+'" aria-label="經驗值"></progress><p>'+ (xp.required?xp.current+' / '+xp.required+' XP':'已達最高等級')+'</p><div class="vehicle-metrics"><div><small>裝甲</small><strong>'+t.hp+'</strong></div><div><small>護盾</small><strong>'+Math.round(t.shield*(1+.02*effectiveUpgrade(u.energy||0)))+'</strong></div><div><small>速度 m/s</small><strong>'+(t.speed*(1+.015*effectiveUpgrade(u.speed||0))).toFixed(2)+'</strong></div></div><h3>屬性升級</h3>'+attrs.map(([k,n])=>{const max=Math.max(0,Math.min(Number(focused.unspent_points)||0,998-(Number(u[k])||0))),disabled=max<1?' disabled':'';return '<div class="upgrade-line"><span>'+n+'</span><div class="upgrade-meter"><i style="width:'+((u[k]||0)/998*100)+'%"></i></div><small>'+(u[k]||0)+'/998</small><div class="upgrade-quantity"><input type="number" inputmode="numeric" min="1" max="'+Math.max(1,max)+'" step="1" value="1" data-upgrade-amount aria-label="'+n+'增加點數"'+disabled+'><button type="button" data-upgrade="'+focused.vehicle_id+':'+k+'" aria-label="升級'+n+'"'+disabled+'>＋</button></div></div>';}).join('')+eq(focused):'<h2>建立坦克</h2><p>選擇型號即可建立。遊戲中使用帳號暱稱。</p>';
 };
 content.innerHTML='<div class="classic-roster-screen"><div class="classic-window-title">選擇戰車</div><div class="vehicle-header"><div><h2>選擇坦克</h2></div><span>每台坦克獨立成長 <b>最高 999 級</b></span><div class="roster-login-actions"><label>玩家暱稱<input id="rosterNickname" maxlength="24" minlength="3" autocomplete="nickname" value="'+escaped(nickname)+'" placeholder="輸入遊戲暱稱"></label><div id="rosterEnterSlot">'+enterFor(focused)+'</div></div><button id="vehicleLogout" type="button">登出</button></div><div class="vehicle-stage"><aside class="vehicle-sidebar"><div class="vehicle-roster-heading"><h3>我的坦克 <span>'+vehicles.length+' / 20</span></h3>'+pager+'</div><div class="vehicle-list">'+(cards||'<p class="vehicle-empty">目前沒有坦克，請按「建立坦克」選擇第一台戰車。</p>')+'</div><div class="vehicle-create-launch"><button id="vehicleCreateOpen" type="button" '+(vehicles.length>=20?'disabled':'')+'>＋ 建立坦克</button>'+(vehicles.length>=20?'<p>已達 20 台上限</p>':'')+'</div></aside><section class="vehicle-showcase"><div class="classic-roster-logo"><strong>X TANK</strong><small>ONLINE</small></div><h2>'+(focused?escaped(previewKind)+'-TANK':'尚未持有坦克')+'</h2>'+(focused?'<div id="rosterPreview" class="xtank-garage-preview" aria-label="3D 坦克預覽"></div><p>拖曳模型旋轉</p>':'<p>建立坦克後即可在此預覽。</p>')+'</section><aside class="vehicle-detail">'+detailFor(focused)+'</aside></div><div class="classic-roster-bottom-grid" aria-hidden="true"></div></div>';
 if(focused){try{disposeGaragePreview=mountGaragePreview($('#rosterPreview'),previewKind,()=>{},content.querySelectorAll('[data-tank-thumb]'));const sel=$('#rosterPreview select');if(sel)sel.hidden=true;}catch(e){$('#rosterPreview').textContent='3D 預覽暫時無法載入';}}
 const showPreviewKind=kind=>{
  const select=$('#rosterPreview select');
  if(select){select.value=kind;select.dispatchEvent(new Event('change'));}
  content.querySelector('.vehicle-showcase h2').textContent=kind+'-TANK';
 };
 const ownedCards=[...content.querySelectorAll('[data-focus-vehicle]')];
 ownedCards.forEach(button=>button.onclick=()=>{
  const next=vehicles.find(v=>v.vehicle_id===button.dataset.focusVehicle);
  if(!next)return;
  focusVehicleId=next.vehicle_id;
  $('#rosterEnterSlot').innerHTML=enterFor(next);bindDetailActions($('#rosterEnterSlot'));
  ownedCards.forEach(card=>card.classList.toggle('is-focused',card===button));
  // Keep the focused button and mounted WebGL context. The native chooser
  // replaces only the model and its framing at the current comparison angle.
  showPreviewKind(next.tank_id);
  const detail=content.querySelector('.vehicle-detail');
  detail.innerHTML=detailFor(next);
  bindDetailActions(detail);
 });
 content.querySelectorAll('[data-roster-page]').forEach(btn=>btn.onclick=()=>{rosterPage=Math.max(0,Math.min(pages-1,rosterPage+(btn.dataset.rosterPage==='next'?1:-1)));draw();});
 $('#rosterNickname').oninput=e=>{rosterNicknameDraft=e.target.value;};
 $('#vehicleCreateOpen').onclick=()=>{if(vehicles.length>=20)return;rosterDraftKind='X';rosterCreating=true;draw();};
 $('#vehicleLogout').onclick=()=>run(async()=>{const token=await getToken().catch(()=>null);if(token)await rest('/auth/v1/logout?scope=local',{method:'POST',token}).catch(()=>{});saveSession(null);dashboard=null;catalog=null;tab='home';draw();});
 function bindDetailActions(scope){
  scope.querySelectorAll('[data-enter]').forEach(btn=>btn.onclick=()=>run(async()=>{const id=btn.dataset.enter;const nickname=$('#rosterNickname').value.trim();if(nickname.length<3||nickname.length>24){$('#rosterNickname').focus();msg('請輸入 3 至 24 字的玩家暱稱');return;}if(nickname!==dashboard.profile.display_name){await rpc('rename',{name:nickname});}rosterNicknameDraft=null;await vehicleRpc('select',{vehicle_id:id});activeVehicle=vehicles.find(v=>v.vehicle_id===id);await reload();if(!activeVehicle)throw Error('坦克未選取');gate();hide();document.dispatchEvent(new CustomEvent('xtank-vehicle-entered'));}));
  scope.querySelectorAll('[data-delete-vehicle]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.deleteVehicle,v=vehicles.find(x=>x.vehicle_id===id);if(!v)return;if(!confirm('確定刪除 '+v.tank_id+'-TANK（LV. '+(v.level||1)+'）？這台坦克的等級、經驗及升級點將無法恢復；帳號金幣、背包與歷史戰績不受影響。'))return;run(async()=>{await vehicleRpc('delete',{vehicle_id:id});if(activeVehicle?.vehicle_id===id){activeVehicle=null;document.dispatchEvent(new CustomEvent('xtank-auth-changed'));}if(focusVehicleId===id)focusVehicleId=null;await reload();msg('坦克已刪除');});});
  scope.querySelectorAll('[data-upgrade]').forEach(btn=>{
   const input=btn.parentElement.querySelector('[data-upgrade-amount]');
   const apply=()=>run(async()=>{
    const [id,attribute]=btn.dataset.upgrade.split(':'),amount=input.valueAsNumber,max=Number(input.max);
    if(!Number.isInteger(amount)||amount<1||amount>max){msg('請輸入 1 至 '+max+' 的整數點數');input.focus();return;}
    await vehicleRpc('upgrade',{vehicle_id:id,attribute,amount});await reload();msg('升級成功，已分配 '+amount+' 點');
   });
   btn.onclick=apply;
   input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();if(!btn.disabled)apply();}});
  });
  scope.querySelectorAll('[data-equip]').forEach(form=>form.onsubmit=e=>{
   e.preventDefault();
   const data=new FormData(form),weapons=data.getAll('weapon'),items=data.getAll('item');
   if(weapons.length===0){msg('每台坦克至少需要裝備一種武器');return;}
   if(weapons.length>7||new Set(weapons).size!==weapons.length){msg('最多裝備 7 種不同武器');return;}
   if(items.length>7||new Set(items).size!==items.length){msg('最多裝備 7 種不同道具');return;}
   run(async()=>{
     await vehicleRpc('equip',{vehicle_id:form.dataset.equip,weapons,items});
     await reload();msg('裝備已儲存');
   });
  });
 }
 bindDetailActions(content.querySelector('.vehicle-detail'));
 bindDetailActions($('#rosterEnterSlot'));
}

function vehicleCreateView(){
 const kinds=Object.keys(TANKS);
 if(!kinds.includes(rosterDraftKind))rosterDraftKind=kinds[0];
 const options=kinds.map(k=>'<button type="button" class="vehicle-card '+(k===rosterDraftKind?'is-focused':'')+'" data-create-kind="'+k+'" aria-pressed="'+(k===rosterDraftKind)+'"><span class="vehicle-thumb" data-tank-thumb="'+k+'"><span class="vehicle-letter">'+k+'</span></span><span class="vehicle-card-label"><strong>'+k+'-TANK</strong><small>'+typeNames[k]+'</small></span></button>').join('');
 const description=k=>{const t=TANKS[k];return '<h2>'+k+'-TANK · '+typeNames[k]+'</h2><div class="vehicle-metrics"><div><small>裝甲</small><strong>'+t.hp+'</strong></div><div><small>護盾</small><strong>'+t.shield+'</strong></div><div><small>速度 m/s</small><strong>'+t.speed+'</strong></div></div>';};
 content.innerHTML='<div class="classic-roster-screen classic-create-screen"><div class="classic-window-title">建立坦克</div><div class="vehicle-header"><h2>選擇新坦克型號</h2><span>全部 '+kinds.length+' 種型號 · 已持有 '+vehicles.length+' / 20 台</span><button id="vehicleCreateCancel" type="button">返回我的坦克</button></div><div class="vehicle-stage"><aside class="vehicle-sidebar"><div class="vehicle-roster-heading"><h3>可建立的坦克</h3></div><div class="vehicle-list">'+options+'</div></aside><section class="vehicle-showcase"><div class="classic-roster-logo"><strong>X TANK</strong><small>ONLINE</small></div><h2 id="createPreviewTitle">'+rosterDraftKind+'-TANK</h2><div id="rosterPreview" class="xtank-garage-preview" aria-label="新坦克 3D 預覽"></div><p>拖曳模型旋轉</p></section><aside class="vehicle-detail"><div id="createKindDetail">'+description(rosterDraftKind)+'</div><form id="vehicleCreate" class="vehicle-create-confirm"><button type="submit" '+(vehicles.length>=20?'disabled':'')+'>確認建立 '+rosterDraftKind+'-TANK</button></form></aside></div></div>';
 try{disposeGaragePreview=mountGaragePreview($('#rosterPreview'),rosterDraftKind,()=>{},content.querySelectorAll('[data-tank-thumb]'));const select=$('#rosterPreview select');if(select)select.hidden=true;}catch(e){$('#rosterPreview').textContent='3D 預覽暫時無法載入';}
 $('#vehicleCreateCancel').onclick=()=>{if(busy)return;rosterCreating=false;draw();};
 content.querySelectorAll('[data-create-kind]').forEach(btn=>btn.onclick=()=>{rosterDraftKind=btn.dataset.createKind;for(const card of content.querySelectorAll('[data-create-kind]')){const selected=card===btn;card.classList.toggle('is-focused',selected);card.setAttribute('aria-pressed',String(selected));}const select=$('#rosterPreview select');if(select){select.value=rosterDraftKind;select.dispatchEvent(new Event('change'));}$('#createPreviewTitle').textContent=rosterDraftKind+'-TANK';$('#createKindDetail').innerHTML=description(rosterDraftKind);$('#vehicleCreate button').textContent='確認建立 '+rosterDraftKind+'-TANK';});
 $('#vehicleCreate').onsubmit=e=>{e.preventDefault();if(vehicles.length>=20){msg('每個帳號最多建立 20 台坦克');return;}const kind=rosterDraftKind;run(async()=>{const existing=new Set(vehicles.map(v=>v.vehicle_id));const result=await vehicleRpc('create',{name:kind+'-TANK',tank_id:kind});rosterCreating=false;await reload();const index=vehicles.findIndex(v=>v.vehicle_id===result?.vehicle_id||!existing.has(v.vehicle_id));if(index>=0){focusVehicleId=vehicles[index].vehicle_id;rosterPage=Math.floor(index/4);}draw();msg('坦克已建立');});};
}

if(!qaGuest){gate();show();}else document.body.classList.remove('xtank-boot');
