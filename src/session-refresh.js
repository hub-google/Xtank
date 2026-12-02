// Serialize simultaneous refresh-token requests in one account client.
// The captured session object is the generation marker. A late reply must
// never restore an account after logout, account switching or recovery.
export function createSessionTokenProvider({read,write,refresh,now=()=>Date.now()/1000}){
 let pending=null;
 return async function getToken(){
  const current=read();
  if(current?.access_token&&current.expires_at>now()+50)return current.access_token;
  if(!current?.refresh_token)throw Error('請先登入');
  if(pending?.session===current)return pending.promise;
  const flight={session:current,promise:null};
  flight.promise=Promise.resolve().then(async()=>{
   if(read()!==current)throw Error('登入狀態已變更，請重新操作');
   const data=await refresh(current.refresh_token);
   if(read()!==current)throw Error('登入狀態已變更，請重新操作');
   if(!data?.access_token||!data?.refresh_token)throw Error('登入權杖更新失敗');
   const next={...data,user:data.user||current.user,needsAccountUpgrade:current.needsAccountUpgrade===true,
    expires_at:Math.floor(now())+(data.expires_in||3600)};
   write(next);
   return next.access_token;
  }).finally(()=>{if(pending===flight)pending=null;});
  pending=flight;
  return flight.promise;
 };
}

// Serialize token rotation across same-origin tabs when Web Locks is available.
// A missing/changed stored identity must never silently become another account.
export function createSharedTokenProvider({getLocal,read,readShared,adopt,lock}){
 return async function getToken(){
  const identity=read()?.user?.id;
  if(!identity)return getLocal();
  const task=async()=>{
   const current=read();
   if(current?.user?.id!==identity)throw Error('登入狀態已變更，請重新操作');
   const stored=readShared();
   if(stored!==undefined){
    if(stored?.user?.id!==identity){adopt(null);throw Error('登入狀態已變更，請重新登入');}
    if(stored.access_token&&stored.refresh_token&&stored.refresh_token!==current.refresh_token)adopt(stored);
   }
   return getLocal();
  };
  return lock?lock(task):task();
 };
}
