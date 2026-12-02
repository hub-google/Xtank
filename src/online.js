// Browser-side connection transport; never trusts client-side damage / hit claims.
export class OnlineConnection {
 constructor(onMessage,onStatus,getResumeAccessToken=null){
  this.onMessage=onMessage;this.onStatus=onStatus;this.getResumeAccessToken=getResumeAccessToken;
  this.socket=null;this.url='';this.roomId=null;this.playerId=null;this.token=null;
  this.intent=null;this.manual=false;this.disconnectedAt=0;this.reconnectTimer=null;this.pingTimer=null;
 }
 open(url,intent){
  if(!/^wss?:\/\/[^/\s]+(?:\/[^\s]*)?$/.test(url))throw Error('伺服器必須是 ws:// 或 wss:// 網址');
  this.close();
  // A new JOIN/CREATE/SPECTATE intent must never reuse a previous room's
  // resume token, particularly if the new server rejects the first attempt.
  this.roomId=null;this.playerId=null;this.token=null;this.disconnectedAt=0;
  this.url=url;this.intent=intent;this.manual=false;
  return this._connect(false);
 }
 _connect(resume){
  this.onStatus(resume?'正在重新連線…':'連接伺服器中…');
  const ws=new WebSocket(this.url);this.socket=ws;
  ws.addEventListener('open',async()=>{
   if(ws!==this.socket)return;
   let accessToken=this.intent?.accessToken;
   if(resume&&accessToken&&this.getResumeAccessToken){
    try{
     accessToken=await this.getResumeAccessToken();
     if(!accessToken)throw Error('LOGIN_REQUIRED');
    }catch{
     if(ws!==this.socket)return; // Old asynchronous refresh may reject after another room opens.
     this.onStatus('登入已失效，請重新登入後加入房間');
     this.close();
     return;
    }
   }
   if(ws!==this.socket||ws.readyState!==WebSocket.OPEN)return;
   // Spectators have no playerId/resume token. They must re-SPECTATE their
   // existing public room; sending RESUME with a null player is invalid.
   const action=resume
    ?(this.intent?.type==='SPECTATE'
      ?{type:'SPECTATE',roomId:this.roomId,accessToken}
      :{type:'RESUME',roomId:this.roomId,playerId:this.playerId,token:this.token,accessToken})
    :this.intent;
   if(this.send(action))this.onStatus(resume?'已連上，恢復房間中…':'伺服器已連接，正在加入房間…');
  });
  ws.addEventListener('message',e=>{
   if(ws!==this.socket)return;
   let m;try{m=JSON.parse(e.data);}catch{return;}
   if(m.type==='JOINED'){
    this.roomId=m.roomId;this.playerId=m.playerId;this.token=m.token;this.disconnectedAt=0;
    clearInterval(this.pingTimer);
    const ping=()=>{if(ws===this.socket&&ws.readyState===WebSocket.OPEN)this.send({type:'PING',clientTime:Date.now()});};
    ping();this.pingTimer=setInterval(ping,5000);
   }
   if(m.type==='PONG'&&Number.isSafeInteger(m.clientTime)){
    const elapsed=Date.now()-m.clientTime;
    if(elapsed>=0&&elapsed<=60000)this.onMessage({type:'NETWORK_LATENCY',ms:elapsed});
   }
   if(resume&&m.type==='ERROR'&&['AUTH_FAILED','INVALID_SESSION','WRONG_ACCOUNT'].includes(m.code)){
    this.onStatus('房間恢復失敗（'+m.code+'），請重新登入或加入房間');
    this.close();
   }
   this.onMessage(m);
  });
  ws.addEventListener('error',()=>{if(ws===this.socket)this.onStatus('無法連接伺服器；確認主機網址與防火牆');});
  ws.addEventListener('close',()=>{
   // Retired sockets can close after a new socket has joined. Ignore stale
   // close events before touching the active heartbeat or reconnection state.
   if(this.socket!==ws)return;
   clearInterval(this.pingTimer);this.pingTimer=null;
   if(this.manual)return;
   this.onStatus('伺服器斷線，正在嘗試恢復…');
   if(!this.disconnectedAt)this.disconnectedAt=Date.now();
   if(this.roomId&&(this.token||this.intent?.type==='SPECTATE')&&Date.now()-this.disconnectedAt<29_000){
    this.reconnectTimer=setTimeout(()=>this._connect(true),1200);
   }else this.onStatus('連線中斷；請重新加入房間');
  });
 }
 send(obj){
  const ws=this.socket;
  if(ws?.readyState!==WebSocket.OPEN)return false;
  const payload=JSON.stringify(obj);
  try{ws.send(payload);return true;}
  catch{
   if(ws===this.socket){
    this.onStatus('傳送失敗，正在檢查連線…');
    ws.close(); // Let the existing close handler recover the room when possible.
   }
   return false;
  }
 }
 close(){
  this.manual=true;clearTimeout(this.reconnectTimer);clearInterval(this.pingTimer);this.pingTimer=null;
  if(this.socket){this.socket.close();this.socket=null;}
 }
}
