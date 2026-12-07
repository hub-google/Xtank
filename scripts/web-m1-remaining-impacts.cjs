'use strict';
// Only missing per-weapon browser damage/impact evidence. Real LAN authority;
// browser shooter uses normal UI/keyboard/mouse, opponent uses normal WS INPUT.
// Read-only diagnostics; no edits to HP, positions, time, ammo, projectiles or scores.
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {WebSocket}=require('ws');
const {createHost}=require('../server/host.cjs');
const fs=require('node:fs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const groups=[
 ['hurricane','death_knight','vulcan','chemical'],
 ['ion_missile','flak','flak_2','flak_3'],
 ['tomahawk','emp','fireball','assassin'],
 ['ion_cannon','blade','laser','skull_thunder'],
 ['roller','napalm','humming_missile','harpoon_missile'],
 ['nuke','cloaking_mine','nitromethane','mine']
];
const group=Number(process.argv[2]);
if(!groups[group])throw Error('INVALID_QA_GROUP');
const out='m1-impact-results';fs.mkdirSync(out,{recursive:true});
const results=[];
async function poll(fn,ms=30000){
 const end=Date.now()+ms;for(;;){const x=await fn();if(x)return x;if(Date.now()>=end)throw Error('CONDITION_TIMEOUT');await delay(70);}
}
async function main(){
 const {WEAPONS,MAPS,isWalkable,WIDTH,DEPTH,RADIUS}=await import('../src/simulation.js');
 const {planGroundRoute,walkableSegment}=await import('../src/navigation.js');
 const {battleWeaponKeys}=await import('../src/weapon-loadout.js');
 const host=await createHost({host:'127.0.0.1',port:0});
 const wsUrl='ws://127.0.0.1:'+host.port;
 const preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 const url='http://127.0.0.1:4173/Xtank/?qa_guest=1&qa_effects=1';
 let browser;
 try{
  await poll(async()=>{try{return (await fetch(url)).ok}catch{return false}},30000);
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  for(const weapon of groups[group]){
   let context,page,ws,frame,slot,seq=0,entry={weapon,status:'FAIL',scope:'real browser shooter + actual LAN peer; normal inputs; controlled target'};
   const errors=[],w=WEAPONS[weapon],mapId='desk',obs=MAPS[mapId].obstacles;
   const walk=(x,z)=>isWalkable(x,z,RADIUS,obs);
   const send=(msg)=>ws.send(JSON.stringify(msg));
   const cmd=(dx=0,dz=0)=>send({type:'INPUT',seq:++seq,dx,dz,aimYaw:0,fire:false});
   async function drive(goal){
    const e=frame.tanks.find(t=>t.id===slot);
    const route=planGroundRoute(e,goal,{width:WIDTH,depth:DEPTH,walkable:walk,step:2.5});
    if(!route.length)throw Error('NO_LEGAL_ROUTE');
    for(const p of route){
     await poll(()=>{const t=frame?.tanks.find(t=>t.id===slot);if(!t?.alive)throw Error('TARGET_DEAD_DURING_APPROACH');
      const dx=p.x-t.x,dz=p.z-t.z,dist=Math.hypot(dx,dz);
      if(dist<.58)return true;const scale=Math.min(1,dist/1.5);cmd(dx/dist*scale,dz/dist*scale);return false;},45000);
    }
    cmd();await delay(250);
   }
   const diag=()=>page.evaluate(()=>{const d=window.xtankDiagnostics();return {match:d.match,view:d.view,events:d.events,render:d.render,slot:d.networkSlot}});
   async function aim(target){
    await poll(async()=>{const d=await diag(),p=d.match.tanks[0],yaw=Math.atan2(-(target.x-p.x),-(target.z-p.z));
     const diff=Math.atan2(Math.sin(d.view.yaw-yaw),Math.cos(d.view.yaw-yaw));if(Math.abs(diff)<.018)return true;
     await page.locator('#viewport canvas').dispatchEvent('mousemove',{movementX:Math.max(-150,Math.min(150,Math.round(diff/.0026))),clientX:683,clientY:384});return false;},20000);
   }
   try{
    context=await browser.newContext({viewport:{width:1366,height:768}});
    await context.addInitScript(weapon=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({weapon})),weapon);
    page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function');
    if(!await page.locator('#onlineOptions').evaluate(e=>e.open))await page.locator('#onlineOptions summary').click();
    await page.locator('#serverAddress').fill(wsUrl);
    await page.locator('#playerName').fill('Shooter');
    await page.locator('#tankSelect').selectOption('X');
    await page.locator('#modeSelect').selectOption('TDM');
    await page.locator('#mapSelect').selectOption(mapId);
    await page.locator('#roomCapacity').selectOption('2');
    await page.locator('#graphicsQuality').selectOption('low');
    await page.locator('#makeRoomButton').click();
    await page.waitForFunction(()=>document.getElementById('roomCode').value.length===6,null,{timeout:15000});
    const roomId=await page.locator('#roomCode').inputValue();
    ws=new WebSocket(wsUrl);let joined=false;
    ws.on('message',raw=>{const m=JSON.parse(String(raw));if(m.type==='JOINED')joined=true;if(m.type==='START')slot=m.slotId;if(m.type==='SNAPSHOT')frame=m;if(m.type==='ERROR')errors.push(m.code)});
    await new Promise((ok,fail)=>{ws.once('open',ok);ws.once('error',fail)});
    send({type:'JOIN',roomId,name:'Target',tank:'X'});await poll(()=>joined,15000);
    await page.waitForFunction(()=>document.getElementById('roomPeople').textContent.includes('Target'),null,{timeout:15000});
    await page.locator('#startNetworkButton').click();
    await poll(()=>slot&&frame?.tanks?.length===2,30000);
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tanks?.length===2,null,{timeout:30000});
    const d0=await diag(),p0=d0.match.tanks[0];
    let goal=null;
    for(const dist of [16,12,20]){for(let i=0;i<16;i++){
     const a=i*Math.PI/8,x=p0.x+Math.cos(a)*dist,z=p0.z+Math.sin(a)*dist;
     if(walk(x,z)&&walkableSegment(p0.x,p0.z,x,z,walk)){goal={x,z};break}
    }if(goal)break;}
    if(!goal)throw Error('NO_CLEAR_APPROACH');
    await drive(goal);
    const e0=frame.tanks.find(t=>t.id===slot);await aim(e0);
    const index=battleWeaponKeys(null,weapon).indexOf(weapon)+1;
    if(index<1)throw Error('WEAPON_NOT_IN_NORMAL_SLOT');
    await page.keyboard.press(String(index));
    await page.waitForFunction(id=>window.xtankDiagnostics().match.tanks[0].weapon===id,weapon,{timeout:15000});
    const before=await diag();entry.before={enemyHp:before.match.tanks[1].hp,enemyShield:before.match.tanks[1].shield,ammo:before.match.tanks[0].ammo[weapon]};
    await page.keyboard.down('Control');
    try{await page.waitForFunction(id=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon===id),weapon,{timeout:15000});}
    finally{await page.keyboard.up('Control')}
    if(w.mine){
     const mine=await poll(async()=>{const d=await diag();return d.match.projectiles.find(b=>b.owner==='player'&&b.kind===weapon)},15000);
     await page.keyboard.down('s');
     try{await page.waitForFunction(({x,z})=>{const p=window.xtankDiagnostics().match.tanks[0];return Math.hypot(p.x-x,p.z-z)>4},{x:mine.x,z:mine.z},{timeout:15000})}finally{await page.keyboard.up('s')}
     await drive({x:mine.x,z:mine.z});
    }
    const hit=await poll(async()=>{const d=await diag();return d.events.find(e=>e.type==='hit'&&e.owner==='player'&&e.id!=='player'&&e.weapon===weapon&&e.hpDamage>0&&e.shieldDamage>0)},20000);
    const after=await diag();
    if(!(after.match.tanks[1].hp<entry.before.enemyHp&&after.match.tanks[1].shield<entry.before.enemyShield))throw Error('AUTHORITY_DAMAGE_NOT_REFLECTED');
    if(w.ammo>0&&!(after.match.tanks[0].ammo[weapon]<entry.before.ammo))throw Error('AMMO_NOT_CONSUMED');
    entry.hit=hit;entry.after={enemyHp:after.match.tanks[1].hp,enemyShield:after.match.tanks[1].shield,ammo:after.match.tanks[0].ammo[weapon]};
    const frames=await poll(async()=>{const f=await page.evaluate(()=>window.xtankCombatFrames());return f.some(x=>x.key==='player-hit'&&x.event.weapon===weapon)?f:null},15000);
    entry.frames=[];
    for(const {image,...meta} of frames.filter(x=>x.event.weapon===weapon)){const file=weapon+'-'+meta.key+'.png';fs.writeFileSync(out+'/'+file,Buffer.from(image.split(',')[1],'base64'));entry.frames.push({...meta,file});}
    if(errors.length)throw Error(errors.join('; '));
    entry.status='PASS';
   }catch(e){entry.error=String(e);entry.errors=errors;try{entry.diagnostics=await diag();await page.screenshot({path:out+'/'+weapon+'-failure.png',timeout:5000})}catch{}}
   finally{ws?.terminate();await context?.close();results.push(entry);console.log('M1_IMPACT',JSON.stringify({weapon,status:entry.status,error:entry.error,hit:entry.hit,frames:entry.frames?.map(f=>f.file)}));fs.writeFileSync(out+'/group-'+group+'.json',JSON.stringify(results,null,2));}
  }
  if(results.some(e=>e.status!=='PASS'))process.exitCode=1;
 }finally{await browser?.close();preview.kill('SIGTERM');await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
