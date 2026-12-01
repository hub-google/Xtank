// Pure translation of authenticated social API rows into community controls.
export function friendshipRows(rows,playerId){
 if(!Array.isArray(rows)||typeof playerId!=='string'||!playerId)return [];
 return rows.filter(row=>row&&['pending','accepted'].includes(row.status)&&
   (row.player_id===playerId||row.friend_id===playerId)).map(row=>{
   const incoming=row.friend_id===playerId;
   const otherId=incoming?row.player_id:row.friend_id;
   return {id:otherId,name:row.friend_name||otherId,status:row.status,
     direction:incoming?'incoming':'outgoing',
     statusLabel:row.status==='accepted'?'已成為好友':incoming?'收到邀請':'已發出邀請',
     canAccept:row.status==='pending'&&incoming,canBlock:true};
 });
}
export function acceptedFriendships(rows,playerId){
 return friendshipRows(rows,playerId).filter(row=>row.status==='accepted').map(row=>({id:row.id,name:row.name}));
}
