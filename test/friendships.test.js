import test from 'node:test';
import assert from 'node:assert/strict';
import {friendshipRows,acceptedFriendships} from '../src/friendships.js';
// Write tests during feature development; execute only after feature freeze.
test('received invitations are actionable; sent invitations cannot be self-accepted',()=>{
 const me='self',bob='bob',alice='alice';
 const data=[{player_id:bob,friend_id:me,status:'pending',friend_name:'Bob'},
 {player_id:me,friend_id:alice,status:'pending',friend_name:'Alice'},
 {player_id:'unrelated',friend_id:'another',status:'accepted'}];
 const rows=friendshipRows(data,me);
 assert.equal(rows.length,2);
 assert.deepEqual(rows.map(row=>row.canAccept),[true,false]);
 assert.deepEqual(rows.map(row=>row.direction),['incoming','outgoing']);
 assert.deepEqual(acceptedFriendships(data,me),[]);
});
test('accepted friendship resolves the other account for DM',()=>{
 const data=[{player_id:'self',friend_id:'friend',status:'accepted',friend_name:'Friend'}];
 assert.deepEqual(acceptedFriendships(data,'self'),[{id:'friend',name:'Friend'}]);
 assert.deepEqual(acceptedFriendships(data,'friend'),[{id:'self',name:'Friend'}]);
 assert.deepEqual(friendshipRows(null,'self'),[]);
 assert.deepEqual(friendshipRows(data,''),[]);
});

// Separate server-side APIs must stay distinct: search is nickname-only,
// social actions are UUID-authorized, block reversal is its own API.
test('friendship UI data model never treats strangers or outgoing pending as accepted',()=>{
 const rows=[{player_id:'me',friend_id:'pending',status:'pending',friend_name:'Pending'},
 {player_id:'stranger',friend_id:'other',status:'accepted',friend_name:'Stranger'},
 {player_id:'other',friend_id:'me',status:'accepted',friend_name:'Other'}];
 assert.deepEqual(acceptedFriendships(rows,'me'),[{id:'other',name:'Other'}]);
});
