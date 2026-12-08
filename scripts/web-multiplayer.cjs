'use strict';
// Browser-to-browser LAN end-to-end, using the real authoritative 20 Hz server.
// This is NOT real separate-network human acceptance or an official paid match.
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {createHost}=require('../server/host.cjs');
const {withParkedBattleFrame}=require('./battle-screenshot.cjs');
const fs=require('node:fs'),path=require('node:path');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const out='multiplayer-results';
async function evidence(page,name){
 await page.bringToFront();
 const target=path.join(out,name+'.png');
 // Park real battle animation while the compositor captures the actual image.
 // Network authority and other clients keep running; no simulated evidence.
 await withParkedBattleFrame(page,async()=>{
  const cdp=await page.context().newCDPSession(page);let timer;
  try{
   const result=await Promise.race([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('CDP screenshot timeout')),30000)})]);
   const png=Buffer.from(result.data,'base64');
   if(png.readUInt32BE(16)!==1366||png.readUInt32BE(20)!==768)throw Error('Unexpected screenshot size');
   fs.writeFileSync(target,png);
  }catch(error){console.warn('CDP fallback',String(error));await page.screenshot({path:target,timeout:60000});}
  finally{clearTimeout(timer);await cdp.detach().catch(()=>{});}
 });
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const report={scope:'3 isolated Chromium contexts + real localhost WebSocket authority (LAN only)',status:'FAIL',checks:[],errors:[]};
 let browser,host,preview;
 const clients=[];
 const check=async(name,fn)=>{await fn();report.checks.push({name,status:'PASS'});console.log('PASS',name)};
 try{
  host=await createHost({host:'127.0.0.1',port:0});
  const wsUrl='ws://127.0.0.1:'+host.port;
  preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i===75)throw Error('preview failed');await delay(200)}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  async function open(name,tank){
   const context=await browser.newContext({viewport:{width:1366,height:768}});
   const page=await context.newPage();
   clients.push({context,page,name});
   page.on('pageerror',e=>report.errors.push(name+': '+e.message));
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
   await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:30000});
   if(!await page.locator('#onlineOptions').evaluate(e=>e.open))await page.locator('#onlineOptions summary').click();
   if(!await page.locator('#advancedNetworkSetup').evaluate(e=>e.open))await page.locator('#advancedNetworkSetup summary').click();
   await page.locator('#serverAddress').fill(wsUrl);
   await page.locator('#playerName').fill(name);
   await page.locator('#tankSelect').selectOption(tank);
   await page.locator('#modeSelect').selectOption('TDM');
   await page.locator('#mapSelect').selectOption('chess');
   await page.locator('#graphicsQuality').selectOption('low');
   return page;
  }
  const owner=await open('BrowserHost','X');
  await check('create-room',async()=>{
   await owner.locator('#makeRoomButton').click();
   await owner.waitForFunction(()=>document.getElementById('roomCode').value.length===6,null,{timeout:15000});
   if(await owner.locator('#networkLobby').isHidden())throw Error('owner lobby never appeared');
  });
  const roomId=await owner.locator('#roomCode').inputValue();
  report.roomId=roomId;
  const guest=await open('BrowserGuest','D');
  await check('join-from-independent-browser-context',async()=>{
   await guest.locator('#roomCode').fill(roomId);
   await guest.locator('#joinRoomButton').click();
   await guest.waitForFunction(()=>document.getElementById('roomPeople').textContent.includes('BrowserGuest'),null,{timeout:15000});
   await owner.waitForFunction(()=>document.getElementById('roomPeople').textContent.includes('BrowserGuest'),null,{timeout:15000});
  });
  await check('two-real-browser-rendering-authoritative-snapshots',async()=>{
   await owner.locator('#startNetworkButton').click();
   for(const page of [owner,guest]){
    await page.waitForFunction(()=>{const d=window.xtankDiagnostics?.();return d?.online&&d.match?.tick>1&&d.match.tanks.length===8&&d.networkFrames.length>0},null,{timeout:35000});
    const state=await page.evaluate(()=>window.xtankDiagnostics());
    if(state.match.mapId!=='chess'||state.match.mode!=='TDM'||state.view.mode!==3||state.match.tanks[0].id!=='player')throw Error('default chase camera, room mode, local slot or map not synced');
   }
  });
  await check('remote-player-movement-synchronizes-across-two-visual-clients',async()=>{
   // Observe the exact host slot on the remote page, rather than comparing
   // snapshots captured at different moments while movement is still active.
   const beforeOwner=await owner.evaluate(()=>{
    const t=window.xtankDiagnostics()?.match?.tanks?.find(x=>x.id==='player');
    return {x:t.x,z:t.z};
   });
   const beforeRemote=await guest.evaluate(()=>{
    const t=window.xtankDiagnostics()?.match?.tanks?.find(x=>x.id==='remote-host');
    if(!t)throw Error('Host slot not visible on second client');
    return {x:t.x,z:t.z};
   });
   await owner.bringToFront();
   await owner.keyboard.down('w');
   try{
    await owner.waitForFunction(start=>{const t=window.xtankDiagnostics()?.match?.tanks?.find(x=>x.id==='player');return t&&Math.hypot(t.x-start.x,t.z-start.z)>.3},beforeOwner,{timeout:20000});
   }finally{await owner.keyboard.up('w')}
   await guest.waitForFunction(start=>{const t=window.xtankDiagnostics()?.match?.tanks?.find(x=>x.id==='remote-host');return t&&Math.hypot(t.x-start.x,t.z-start.z)>.3},beforeRemote,{timeout:20000});
   // Do not compare two unrelated wall-clock samples while the real authority
   // is still moving the tank. Verify each displayed client state against its
   // own received authoritative tick, then compare the SAME tick across both.
   const sample=(page,id)=>page.evaluate(id=>{
    const d=window.xtankDiagnostics(),frames=d.networkFrames;
    const live=d.match.tanks.find(t=>t.id===id),latest=frames.at(-1);
    const authority=latest?.tanks?.find(t=>t.id==='player');
    return {tick:d.match.tick,latestTick:latest?.tick,live:live&&{x:live.x,z:live.z},
     authority:authority&&{x:authority.x,z:authority.z},
     frames:frames.map(f=>{const t=f.tanks.find(t=>t.id==='player');return {tick:f.tick,x:t?.x,z:t?.z};})};
   },id);
   const start=Date.now();let evidencePair;
   while(Date.now()-start<20000){
    const [a,b]=await Promise.all([sample(owner,'player'),sample(guest,'remote-host')]);
    if(!a.live||!b.live||!a.authority||!b.authority)throw Error('Missing live host slot or authoritative snapshot');
    for(const v of [a,b])if(v.tick!==v.latestTick||Math.hypot(v.live.x-v.authority.x,v.live.z-v.authority.z)>1e-6)
     throw Error('Client state diverges from the received authority snapshot: '+JSON.stringify(v));
    for(const f of a.frames){
     const same=b.frames.find(other=>other.tick===f.tick);
     if(!same||!Number.isFinite(f.x)||!Number.isFinite(same.x)||Math.hypot(f.x-beforeOwner.x,f.z-beforeOwner.z)<=.3)continue;
     const difference=Math.hypot(f.x-same.x,f.z-same.z);
     if(difference>1e-6)throw Error('Same-tick authority position differs: '+JSON.stringify({f,same,difference}));
     evidencePair={host:f,guest:same,difference,hostCurrent:a.live,guestCurrent:b.live};
    }
    if(evidencePair)break;
    await delay(100);
   }
   if(!evidencePair)throw Error('No common moved authoritative tick within 20 seconds');
   report.remoteMovement={beforeOwner,beforeRemote,...evidencePair};
  });
  await check('two-browser-live-fire-and-rendered-hud',async()=>{
   await owner.keyboard.down('Space');
   try{
    await owner.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:15000});
   }finally{await owner.keyboard.up('Space')}
   if(await owner.locator('#hud').isHidden()||await guest.locator('#hud').isHidden())throw Error('battle HUD hidden');
   await evidence(owner,'host');
   await evidence(guest,'guest');
  });
  const spectator=await open('BrowserSpectator','S');
  await check('third-browser-spectates-without-taking-player-seat',async()=>{
   await spectator.locator('#roomCode').fill(roomId);
   await spectator.locator('#spectateRoomButton').click();
   await spectator.waitForFunction(()=>{const d=window.xtankDiagnostics?.();return d?.online&&d.match?.tick>1&&d.networkFrames.length>0&&d.match.tanks.length===8},null,{timeout:20000});
   const game=host.rooms.get(roomId);
   if(!game||game.spectators.size!==1||[...game.people.values()].filter(p=>p.ws).length!==2)throw Error('spectator changed live player count');
   if(!(await spectator.locator('#battleChat').isHidden()))throw Error('spectator has active combat chat controls');
   await evidence(spectator,'spectator');
  });
  await check('spectator-recovers-after-authority-websocket-disconnect',async()=>{
   const room=host.rooms.get(roomId);
   const oldSocket=[...room.spectators][0];
   if(!oldSocket)throw Error('missing spectator websocket');
   const oldTick=await spectator.evaluate(()=>window.xtankDiagnostics().networkFrames.at(-1).tick);
   // Simulate a true server-side socket loss, without modifying the client.
   oldSocket.terminate();
   await spectator.waitForFunction(previous=>{
    const d=window.xtankDiagnostics?.();
    return d?.online&&d?.networkFrames?.at(-1)?.tick>previous+1&&
      document.getElementById('networkStatus')?.textContent?.includes('觀戰');
   },oldTick,{timeout:20000});
   if(room.spectators.size!==1||[...room.spectators][0]===oldSocket)
    throw Error('spectator not re-subscribed to original room');
   if([...room.people.values()].filter(p=>p.ws).length!==2)
    throw Error('spectator recovery allocated a player seat');
   await evidence(spectator,'spectator-reconnected');
  });
  if(report.errors.length)throw Error('uncaught browser errors: '+report.errors.join('; '));
  report.status='PASS';
 }catch(error){report.errors.push(String(error));console.error(error);process.exitCode=1}
 finally{
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));
  if(browser)await browser.close().catch(()=>{});
  preview?.kill('SIGTERM');
  if(host)await host.close();
 }
}
main().catch(error=>{console.error(error);process.exitCode=1});
