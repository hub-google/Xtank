import './community.css';
import {friendshipRows,acceptedFriendships} from './friendships.js';
const BASE='https://fanffwnhkxpfhttylntw.supabase.co';
const API_KEY='sb_publishable_fsrieSLUXlq-_WDpPY9K_w_eO-dN_jT';
const safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const qs=(x,root=document)=>root.querySelector(x);
let data=null,friendData=null,blockedData=null,friendMatches=[],tab='friends',busy=false,selectedClan=null,selectedFriend=null;
const menu=qs('#startMenu .panel');
if(menu){
  const launch=qs('#xtankCommunityOpen')||document.createElement('button');
  if(!launch.isConnected){launch.id='xtankCommunityOpen';launch.className='secondary';launch.type='button';launch.textContent='公會／聊天／信件／通知';menu.insertBefore(launch,menu.querySelector('.online-box'));}
  const layer=document.createElement('div');layer.id='xtankCommunityOverlay';layer.className='xtank-community-layer';layer.hidden=true;
  layer.innerHTML='<section class="xtank-community-dialog" role="dialog" aria-modal="true" aria-label="玩家社群"><header><strong>玩家社群</strong><button type="button" id="xtankCommunityClose">關閉</button></header><p id="xtankCommunityStatus" role="status"></p><nav id="xtankCommunityNav"></nav><main id="xtankCommunityMain"></main></section>';
  document.body.append(layer);
  qs('#xtankCommunityClose').onclick=()=>{layer.hidden=true};
  layer.addEventListener('click',e=>{if(e.target===layer)layer.hidden=true});
  launch.onclick=async()=>{layer.hidden=false;await refresh().catch(()=>{});};
  const epoch=()=>window.xtankAccount?.getAccountEpoch?.()??0;
  let lastEpoch=epoch(),refreshSerial=0,conversationSerial=0,memberSerial=0;
  const checkEpoch=e=>{if(e!==epoch())throw Error('登入狀態已變更，請重新操作');};
  document.addEventListener('xtank-auth-changed',()=>{
    const next=epoch();if(next===lastEpoch)return;lastEpoch=next;
    refreshSerial++;conversationSerial++;memberSerial++;data=friendData=blockedData=null;friendMatches=[];selectedClan=selectedFriend=null;tab='friends';
    layer.hidden=true;qs('#xtankCommunityMain').replaceChildren();qs('#xtankCommunityNav').replaceChildren();status('');
  });
  const status=s=>qs('#xtankCommunityStatus').textContent=String(s||'');
  async function rpc(name,params){
    const e=epoch(),token=await window.xtankAccount?.getAccessToken?.();checkEpoch(e);
    if(!token)throw Error('請先在「玩家帳號」登入');
    const r=await fetch(BASE+'/rest/v1/rpc/'+name,{method:'POST',headers:{'apikey':API_KEY,'Authorization':'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(params)});
    const result=await r.json().catch(()=>({}));checkEpoch(e);
    if(!r.ok)throw Error(result.message||result.error||'HTTP '+r.status);
    return result;
  }
  const api=(action,payload={})=>rpc('xtank_community_api',{p_action:action,p_payload:payload});
  async function run(action){
    if(busy)return;busy=true;const e=epoch();status('處理中…');
    try{await action();checkEpoch(e);await refresh();checkEpoch(e);status('已完成並寫入資料庫')}catch(error){if(e===epoch())status('失敗：'+error.message)}finally{busy=false}
  }
  async function refresh(){
    const e=epoch(),serial=++refreshSerial;
    try{
      status('正在讀取社群資料…');
      const next=await Promise.all([api('overview'),rpc('xtank_social_api',{p_action:'list'}),rpc('xtank_blocks_api',{p_action:'list'})]);
      if(e!==epoch()||serial!==refreshSerial)return;
      [data,friendData,blockedData]=next;status('');render();
    }catch(error){if(e===epoch()&&serial===refreshSerial){data=friendData=blockedData=null;status(error.message);qs('#xtankCommunityNav').replaceChildren();qs('#xtankCommunityMain').textContent='需要先登入正式玩家帳號。';throw error;}}
  }
  function form(id,fields,button){
    return '<form id="'+id+'">'+fields+'<button type="submit">'+button+'</button></form>';
  }
  const friends=()=>acceptedFriendships(friendData?.friends,window.xtankAccount?.getSignedInPlayerId?.());
  function render(){
    const nav=qs('#xtankCommunityNav'),main=qs('#xtankCommunityMain');
    nav.innerHTML=[['friends','好友管理'],['clans','公會'],['chat','好友私訊'],['mail','信件'],['notifications','通知'],['report','檢舉']].map(([id,name])=>'<button type="button" data-tab="'+id+'" class="'+(tab===id?'active':'')+'">'+name+'</button>').join('');
    nav.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
    if(tab==='friends'){
      const myId=window.xtankAccount?.getSignedInPlayerId?.();
      const entries=friendshipRows(friendData?.friends,myId);
      main.innerHTML='<h2>好友邀請與管理</h2><p>可搜尋遊戲暱稱，或用玩家代碼邀請。封鎖會移除好友，解除封鎖不會自動重新成為好友。</p>'+
        form('xtankFriendSearch','<label>尋找玩家暱稱<input name="query" required minlength="3" maxlength="24" autocomplete="off" placeholder="至少 3 個字元"></label>','搜尋')+
        '<div id="xtankFriendSearchResults" aria-live="polite"></div>'+
        form('xtankFriendInvite','<label>對方玩家代碼（UUID）<input name="player_id" required pattern="[0-9a-fA-F-]{36}" autocomplete="off" placeholder="00000000-0000-0000-0000-000000000000"></label>','發送好友邀請')+
        '<div class="xtank-friend-my-id"><span>我的玩家代碼：<code>'+safe(myId||'尚未登入')+'</code></span><button type="button" id="xtankCopyMyId">複製</button></div>'+
        '<h3>好友與待處理邀請</h3>'+
        (entries.map(f=>'<article class="xtank-friend-row"><div><strong>'+safe(f.name)+'</strong><small>'+safe(f.id)+'</small></div><span>'+safe(f.statusLabel)+'</span>'+
          (f.canAccept?'<button type="button" data-friend-accept="'+safe(f.id)+'">接受邀請</button>':'')+
          (f.canBlock?'<button type="button" data-friend-block="'+safe(f.id)+'">封鎖</button>':'')+'</article>').join('')||'<p>目前沒有好友或邀請。</p>')+
        '<h3>封鎖清單</h3>'+
        ((blockedData?.blocked||[]).map(blocked=>'<article class="xtank-friend-row"><div><strong>'+safe(blocked.name)+'</strong><small>'+safe(blocked.player_id)+'</small></div><button type="button" data-friend-unblock="'+safe(blocked.player_id)+'">解除封鎖</button></article>').join('')||'<p>目前沒有封鎖玩家。</p>');
      const sendInvite=target=>{if(target===myId)return status('不能邀請自己');run(()=>rpc('xtank_social_api',{p_action:'invite',p_target:target}))};
      qs('#xtankFriendInvite').onsubmit=e=>{e.preventDefault();sendInvite(e.currentTarget.elements.player_id.value.trim())};
      qs('#xtankFriendSearch').onsubmit=async e=>{
        e.preventDefault();if(busy)return;busy=true;
        const query=e.currentTarget.elements.query.value.trim(),results=qs('#xtankFriendSearchResults');
        results.textContent='正在搜尋玩家…';
        try{
          const matches=await rpc('xtank_find_players',{p_query:query});
          friendMatches=Array.isArray(matches.players)?matches.players:[];
          if(!results.isConnected)return;
          results.innerHTML=friendMatches.map(match=>'<article class="xtank-friend-row"><div><strong>'+safe(match.name)+'</strong><small>'+safe(match.player_id)+'</small></div><button type="button" data-search-invite="'+safe(match.player_id)+'">邀請</button></article>').join('')||'<p>找不到符合的玩家。</p>';
          results.querySelectorAll('[data-search-invite]').forEach(b=>b.onclick=()=>sendInvite(b.dataset.searchInvite));
        }catch(error){if(results.isConnected)results.textContent='搜尋失敗：'+error.message;}
        finally{busy=false}
      };
      qs('#xtankCopyMyId').onclick=async()=>{try{if(!myId)throw Error('尚未取得玩家代碼');await navigator.clipboard.writeText(myId);status('已複製玩家代碼');}catch(e){status('無法複製：'+e.message)}};
      main.querySelectorAll('[data-friend-accept]').forEach(b=>b.onclick=()=>run(()=>rpc('xtank_social_api',{p_action:'accept',p_target:b.dataset.friendAccept})));
      main.querySelectorAll('[data-friend-block]').forEach(b=>b.onclick=()=>{
        if(!confirm('封鎖後會移除好友關係，確定封鎖？'))return;
        run(()=>rpc('xtank_social_api',{p_action:'block',p_target:b.dataset.friendBlock}));
      });
      main.querySelectorAll('[data-friend-unblock]').forEach(b=>b.onclick=()=>run(()=>rpc('xtank_blocks_api',{p_action:'unblock',p_target:b.dataset.friendUnblock})));

    }else if(tab==='clans'){
      const own=data.clans||[],list=data.public_clans||[];
      main.innerHTML='<h2>我的公會</h2>'+(own.map(c=>'<article><strong>'+safe(c.name)+'</strong> ['+safe(c.tag)+'] ('+safe(c.role)+') <button data-clan-chat="'+safe(c.clan_id)+'">公會聊天</button><button data-leave="'+safe(c.clan_id)+'">退出／解散</button></article>').join('')||'<p>尚未加入公會</p>')
      +'<h2>公開公會</h2>'+list.map(c=>'<article>'+safe(c.name)+' ['+safe(c.tag)+'] <button data-join="'+safe(c.id)+'">加入</button></article>').join('')
      +form('xtankCreateClan','<label>公會名稱 <input name="name" required minlength="3" maxlength="40"></label><label>公會標籤 <input name="tag" required minlength="2" maxlength="6"></label>','建立公會')
      +'<h3>公會成員及幹部管理</h3><div id="xtankClanMembers"></div><h3>公會訊息</h3><div id="xtankClanMessages"></div>'+form('xtankClanChat','<label>訊息 <input name="body" required maxlength="500"></label>','發送公會訊息');
      main.querySelector('#xtankCreateClan').onsubmit=e=>{e.preventDefault();run(()=>api('create_clan',{name:e.target.elements.name.value,tag:e.target.elements.tag.value}))};
      main.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>run(()=>api('join_clan',{clan_id:b.dataset.join})));
      main.querySelectorAll('[data-leave]').forEach(b=>b.onclick=()=>run(()=>api('leave_clan',{clan_id:b.dataset.leave})));
      main.querySelectorAll('[data-clan-chat]').forEach(b=>b.onclick=()=>{selectedClan=b.dataset.clanChat;loadConversation();loadMembers()});
      main.querySelector('#xtankClanChat').onsubmit=e=>{e.preventDefault();if(!selectedClan)return status('請先選擇公會聊天');run(()=>api('send_clan_chat',{clan_id:selectedClan,body:e.target.elements.body.value}))};
      if(selectedClan){loadConversation();loadMembers()}
    }else if(tab==='chat'){
      main.innerHTML='<h2>好友私訊</h2><label>對象 <select id="xtankDmTarget">'+friends().map(f=>'<option value="'+safe(f.id)+'">'+safe(f.name)+'</option>').join('')+'</select></label><div id="xtankDmMessages"></div>'
       +form('xtankDmForm','<label>訊息 <input name="body" required maxlength="500"></label>','送出訊息');
      const sel=qs('#xtankDmTarget');
      if(selectedFriend&&[...sel.options].some(x=>x.value===selectedFriend))sel.value=selectedFriend;
      selectedFriend=sel.value;
      sel.onchange=()=>{selectedFriend=sel.value;loadConversation()};
      qs('#xtankDmForm').onsubmit=e=>{e.preventDefault();run(()=>api('send_dm',{recipient_id:selectedFriend,body:e.target.elements.body.value}))};
      loadConversation();
    }else if(tab==='mail'){
      main.innerHTML='<h2>收到的信件</h2>'+(data.mail||[]).map(m=>'<article><strong>'+safe(m.title)+'</strong> '+(m.read_at?'':'（未讀）')+'<p>'+safe(m.body)+'</p><button data-mail-read="'+safe(m.mail_id)+'">標為已讀</button></article>').join('')
      +'<h3>寫信給好友</h3>'+form('xtankMailForm','<label>好友 <select name="recipient_id">'+friends().map(f=>'<option value="'+safe(f.id)+'">'+safe(f.name)+'</option>').join('')+'</select></label><label>主旨<input name="title" required maxlength="80"></label><label>內容<textarea name="body" required maxlength="500"></textarea></label>','寄送');
      qs('#xtankMailForm').onsubmit=e=>{e.preventDefault();const f=e.target;run(()=>api('send_mail',{recipient_id:f.elements.recipient_id.value,title:f.elements.title.value,body:f.elements.body.value}))};
      main.querySelectorAll('[data-mail-read]').forEach(b=>b.onclick=()=>run(()=>api('read_mail',{mail_id:b.dataset.mailRead})));
    }else if(tab==='notifications'){
      main.innerHTML='<h2>通知</h2>'+(data.notifications||[]).map(n=>'<article>'+safe(n.kind)+' '+safe(JSON.stringify(n.payload))+' '+(n.read_at?'':'<button data-notify="'+safe(n.notification_id)+'">已讀</button>')+'</article>').join('');
      main.querySelectorAll('[data-notify]').forEach(b=>b.onclick=()=>run(()=>api('read_notification',{notification_id:b.dataset.notify})));
    }else if(tab==='report'){
      main.innerHTML='<h2>玩家檢舉</h2>'+form('xtankReportForm','<label>玩家 UUID <input name="reported_id" required></label><label>理由<input name="reason" minlength="5" maxlength="200" required></label><label>補充說明<textarea name="details" maxlength="1000"></textarea></label>','送出檢舉');
      qs('#xtankReportForm').onsubmit=e=>{e.preventDefault();const f=e.target;run(()=>api('report',{reported_id:f.elements.reported_id.value,reason:f.elements.reason.value,details:f.elements.details.value}))};
    }
  }
  async function loadMembers(){
    const request=++memberSerial,e=epoch(),clan=selectedClan;
    const root=qs('#xtankClanMembers');
    if(!root)return;
    if(!selectedClan){root.textContent='請選擇公會';return}
    root.textContent='讀取公會成員中…';
    try{
      const data=await rpc('xtank_clan_admin_api',{p_action:'members',p_clan_id:clan});
      if(!root.isConnected||e!==epoch()||request!==memberSerial||clan!==selectedClan)return;
      const ownRole=(data?.clans||[]).find(x=>x.clan_id===selectedClan)?.role||
         (await api('overview')).clans?.find(x=>x.clan_id===selectedClan)?.role;
      if(!root.isConnected||e!==epoch()||request!==memberSerial||clan!==selectedClan)return;
      const me=window.xtankAccount?.getSignedInPlayerId?.();
      root.innerHTML=(data.members||[]).map(member=>{
        const id=safe(member.player_id),canManage=member.player_id!==me&&
          (ownRole==='leader'||ownRole==='officer'&&member.role==='member');
        const actions=!canManage?'':(ownRole==='leader'?
          (member.role==='officer'?'<button data-clan-action="demote" data-target="'+id+'">撤銷幹部</button>':
           '<button data-clan-action="promote" data-target="'+id+'">升為幹部</button>')+
          '<button data-clan-action="transfer" data-target="'+id+'">移交會長</button>':'')+
          '<button data-clan-action="kick" data-target="'+id+'">移除成員</button>';
        return '<article>'+safe(member.name)+'（'+safe(member.role)+'） '+actions+'</article>';
      }).join('')||'<p>公會沒有成員</p>';
      root.querySelectorAll('[data-clan-action]').forEach(button=>button.onclick=()=>{
        const action=button.dataset.clanAction,target=button.dataset.target;
        if(['transfer','kick'].includes(action)&&!confirm(action==='transfer'?'確定移交會長？':'確定移除這名成員？'))return;
        run(()=>rpc('xtank_clan_admin_api',{p_action:action,p_clan_id:selectedClan,p_target:target}));
      });
    }catch(error){if(root.isConnected&&e===epoch()&&request===memberSerial)root.textContent=error.message;}
  }
  async function loadConversation(){
    const e=epoch(),request=++conversationSerial;
    const root=tab==='clans'?qs('#xtankClanMessages'):qs('#xtankDmMessages');
    if(!root)return;
    const payload=tab==='clans'?{clan_id:selectedClan}:{recipient_id:selectedFriend};
    if(!Object.values(payload)[0]){root.textContent='尚未選擇對話';return}
    root.textContent='讀取訊息中…';
    try{
      const response=await api('messages',payload);
      if(root.isConnected&&e===epoch()&&request===conversationSerial)root.replaceChildren(...(response.messages||[]).map(m=>{
        const item=document.createElement('p');item.textContent=m.sender_id+': '+m.body;return item;
      }));
    }catch(error){if(root.isConnected&&e===epoch()&&request===conversationSerial)root.textContent=error.message}
  }
}
