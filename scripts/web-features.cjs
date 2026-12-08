const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
const result=[];fs.mkdirSync('feature-results',{recursive:true});
async function main(){
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
 try{
  for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i===59)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,300))}
  // Keep SwiftShader WebGL, but compose the test viewport on the CPU. Chromium's
  // GPU compositor can stall reading back a real battle PNG on software-only CI.
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const evidence=(name)=>captureBattleScreenshot(page,{path:'feature-results/'+name+'.png'});
  const wait=(fn,arg=null)=>page.waitForFunction(fn,arg,{timeout:45000});
  const start=async(kind='X',capacity=8,evidence=false)=>{
   await page.goto(url+(evidence?'&qa_effects=1':''),{waitUntil:'domcontentloaded'});
   await wait(()=>typeof window.xtankDiagnostics==='function');
   await page.selectOption('#graphicsQuality','low');
   await page.selectOption('#tankSelect',kind);
   await page.selectOption('#roomCapacity',String(capacity));
   await page.locator('#startButton').click();
   await wait(()=>window.xtankDiagnostics()?.match?.tick>.25);
  };
  async function check(id,fn){
   try{await fn();result.push({id,status:'PASS'});console.log('PASS',id)}
   catch(e){result.push({id,status:'FAIL',error:String(e)});console.error('FAIL',id,String(e));try{await page.screenshot({path:'feature-results/'+id+'-failure.png',timeout:5000})}catch{}}
   fs.writeFileSync('feature-results/results.json',JSON.stringify(result,null,2));
  }
  await start();
  const weapons=['hurricane','death_knight','vulcan','plasma','chemical','ion_missile','mine'];
  for(let i=0;i<weapons.length;i++){
   const weapon=weapons[i];
   await check('weapon-'+weapon,async()=>{
    await page.keyboard.press(String(i+1));
    await wait(k=>window.xtankDiagnostics().match.tanks[0].weapon===k,weapon);
    await page.keyboard.down('Space');
    try{await wait(k=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon===k),weapon)}
    finally{await page.keyboard.up('Space')}
    await evidence('weapon-'+weapon);
   });
  }
  for(const [weapon,name] of [['flak','高射炮'],['flak_2','高射炮 II'],['flak_3','高射炮 III'],['tomahawk','戰斧飛彈'],["emp","EMP 電磁炮"],["fireball","火球飛彈"],["assassin","刺客飛彈"],["ion_cannon","離子炮"],["blade","刀鋒機炮"],["laser","雷射炮"],["skull_thunder","骷髏雷射"],["roller","滾輪炮"],["napalm","凝固汽油彈"],["humming_missile","蜂鳴飛彈"],["harpoon_missile","魚叉飛彈"],["nuke","核彈高射炮"],["cloaking_mine","隱形地雷"],["nitromethane","硝基甲烷彈"]]){
   await check('weapon-'+weapon,async()=>{
    await page.evaluate(weapon=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({weapon})),weapon);
    await start();
    await wait(k=>window.xtankDiagnostics().match.tanks[0].weapon===k,weapon);
    if(!(await page.locator('#weaponList').innerText()).includes(name))throw Error('Missing new weapon HUD label');
    await page.keyboard.down('Space');
    try{await wait(k=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon===k),weapon)}finally{await page.keyboard.up('Space');}
    await evidence('weapon-'+weapon);
   });
  }
  await page.evaluate(()=>localStorage.removeItem('xtank_practice_gear_v1'));
  await start();
  for(const [slot,mode,name] of [[2,4,'near'],[3,2,'overhead'],[1,3,'chase']]){
   await check('camera-'+name,async()=>{
    await page.keyboard.press('c');
    await wait(({slot,mode})=>document.getElementById('cameraModeBadge').textContent.includes('視角 '+slot+'/3')&&window.xtankDiagnostics().view.mode===mode,{slot,mode});
    await evidence('camera-'+name);
   });
  }
  // Each item needs a fresh, living player; a previous five-minute bot match
  // is not a valid input state for further item checks.
  for(const [key,event] of [['F2','boost'],['F4','radar'],['F5','smoke'],['F6','teamRepair']]){
   await check('item-'+event,async()=>{
    await start();
    await page.keyboard.press(key);await page.keyboard.press('q');
    await wait(type=>window.xtankDiagnostics().events.some(e=>e.type===type&&e.id==='player'),event);
    await evidence('item-'+event);
   });
  }
  // Healing and shields require actual damage: drive toward the other team;
  // do not change HP/shield from Playwright or diagnostic state.
  for(const [key,field,max,event] of [['F3','shield','maxShield','shield'],['F1','hp','maxHp','repair']]){
   await check('item-'+event,async()=>{
    await start('S',2);
    if(field==='hp'){
     // Trigger real self-inflicted skill HP cost via the normal E input.
     // No diagnostics or browser code is allowed to edit HP directly.
     await page.keyboard.press('e');
     await wait(()=>window.xtankDiagnostics().events.some(e=>e.type==='ability'&&e.id==='player'));
    }else{
     // Reach an actual opposing bot, allowing legitimate projectile or ram damage.
     await page.keyboard.down('w');
     try{
      await page.waitForFunction(({field,max})=>{const t=window.xtankDiagnostics()?.match?.tanks?.[0];return t&&t.alive&&t[field]<t[max]}, {field,max},{timeout:65000});
     }finally{await page.keyboard.up('w');}
    }
    await wait(({field,max})=>{const t=window.xtankDiagnostics()?.match?.tanks?.[0];return t&&t.alive&&t[field]<t[max]}, {field,max});
    const item=field==='shield'?'shield_cell':'repair';
    const stock=await page.evaluate(id=>window.xtankDiagnostics().match.tanks[0].itemsRemaining[id],item);
    if(!Number.isInteger(stock)||stock<1)throw Error('Expected available '+item+' before use');
    await page.keyboard.press(key);await page.keyboard.press('q');
    await wait(type=>window.xtankDiagnostics().events.some(e=>e.type===type&&e.id==='player'),event);
    // A fast screenshot can otherwise precede the HUD paint for the real use.
    await wait(({item,stock,field,max})=>{
     const t=window.xtankDiagnostics().match.tanks[0];
     return t.itemsRemaining[item]===stock-1&&document.getElementById('hudItemCount').textContent==='×'+(stock-1)
       &&document.getElementById(field==='shield'?'shieldText':'hpText').textContent===Math.ceil(t[field])+'/'+t[max];
    },{item,stock,field,max});
    await evidence('item-'+event);
   });
  }
  // Exercise all five advanced consumables via the real keyboard controls.
  // Equipping them through the normal saved practice loadout is not a cheat:
  // no simulation state, health, clock, NPC or score is modified by Playwright.
  for(const item of ['battlefield','vampire','ammo_double','stun','slow']){
   await check('item-'+item,async()=>{
    await page.evaluate(item=>{
     const weapon=item==='ammo_double'?'flak':'hurricane';
     localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({
      weapon,slots:[item],items:{[item]:true}
     }));
    },item);
    await start('X',2);
    if((await page.evaluate(()=>window.xtankDiagnostics().match.tanks[0].itemSlots[0]))!==item)
     throw Error('Selected special consumable did not enter the actual room');

    let startingHp=null,startingAmmo=null;
    if(item==='vampire'){
     await page.keyboard.press('e');
     await wait(()=>window.xtankDiagnostics().events.some(e=>e.type==='ability'&&e.id==='player'));
     await wait(()=>{const t=window.xtankDiagnostics().match.tanks[0];return t.hp<t.maxHp&&t.abilityTime>0;});
     await page.keyboard.press('e');
     await wait(()=>window.xtankDiagnostics().match.tanks[0].abilityTime===0);
     startingHp=await page.evaluate(()=>window.xtankDiagnostics().match.tanks[0].hp);
    }
    if(item==='ammo_double'){
     await page.keyboard.down('Space');
     try{await wait(()=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon==='flak'))}
     finally{await page.keyboard.up('Space')}
     startingAmmo=await page.evaluate(()=>window.xtankDiagnostics().match.tanks[0].ammo.flak);
     if(!(startingAmmo>0&&startingAmmo<16))throw Error('A real finite-ammo flak shot was not consumed');
    }

    await page.keyboard.press('F1');await page.keyboard.press('q');
    await wait(item=>window.xtankDiagnostics().events.some(e=>e.type==='itemEffect'&&e.item===item&&e.id==='player'),item);
    await wait(({item,startingHp,startingAmmo})=>{
     const match=window.xtankDiagnostics().match,p=match.tanks[0];
     const enemy=match.tanks.find(t=>t.id!=='player');
     if(!p||!enemy)return false;
     if(item==='battlefield')return !enemy.alive&&p.kills>=1;
     if(item==='vampire')return p.vampireTime>0&&p.hp>startingHp&&enemy.hp<enemy.maxHp;
     if(item==='ammo_double')return p.ammo.flak===startingAmmo*2;
     if(item==='stun')return enemy.stunTime>0;
     if(item==='slow')return enemy.slowTime>0;
     return false;
    },{item,startingHp,startingAmmo});
    await evidence('item-'+item);
   });
  }
  await page.evaluate(()=>localStorage.removeItem('xtank_practice_gear_v1'));
  for(const [tank,ability] of [['X','nitro'],['D','nitro'],['M','accel'],['R','defense'],['A','radar'],['S','invisible']]){
   await check('ability-'+tank+'-'+ability,async()=>{
    await start(tank);await page.keyboard.press('e');
    await wait(()=>window.xtankDiagnostics().events.some(e=>e.type==='ability'&&e.id==='player'));
    await wait(()=>{const t=window.xtankDiagnostics().match.tanks[0];return t.hp<t.maxHp&&t.abilityTime>0;});
    const p=await page.evaluate(()=>window.xtankDiagnostics().match.tanks[0]);
    if(p.abilityTime<=0||p.abilityCooldown<=0||p.hp>=p.maxHp)throw Error('Ability state not applied');
    await evidence('ability-'+tank+'-'+ability);
   });
  }
  await check('actual-browser-player-kills-active-npc',async()=>{
   await start('D',2,true);await page.keyboard.press('4');
   await wait(()=>window.xtankDiagnostics().match.tanks[0].weapon==='plasma');
   // Read-only diagnostics for automated aiming; normal DOM mouse/keyboard inputs only.
   // Do not change positions, health, clock, NPC logic or invoke Game.hit/fire directly.
   const canvas=page.locator('#viewport canvas');
   const aim=async()=>{
    const a=await page.evaluate(()=>{const d=window.xtankDiagnostics(),p=d.match.tanks[0],t=d.match.tanks.find(t=>t.id!=='player'&&t.alive);if(!p.alive||!t)return null;const flight=Math.hypot(t.x-p.x,t.z-p.z)/140;const desired=Math.atan2(-(t.x+t.vx*flight-p.x),-(t.z+t.vz*flight-p.z));const delta=Math.atan2(Math.sin(d.view.yaw-desired),Math.cos(d.view.yaw-desired));return {mx:Math.max(-150,Math.min(150,Math.round(delta/.0026))),hp:p.hp,kills:p.kills};});
    if(a)await canvas.dispatchEvent('mousemove',{movementX:a.mx,clientX:683,clientY:384});return a;
   };
   let firstHit=false,death=false;const until=Date.now()+180000;
   await page.keyboard.down('Space');
   try{while(Date.now()<until){const a=await aim();if(a&&a.hp<65){await page.keyboard.press('F1');await page.keyboard.press('q');}
    const result=await page.evaluate(()=>{const d=window.xtankDiagnostics();return {hit:d.events.some(e=>e.type==='hit'&&e.owner==='player'&&e.id!=='player'&&e.hpDamage>0),death:d.events.some(e=>e.type==='death'&&e.owner==='player'&&e.id!=='player'),kills:d.match.tanks[0].kills};});
    if(result.hit&&!firstHit){firstHit=true;await evidence('npc-hit');}
    if(result.death&&result.kills>0){death=true;break;}await page.waitForTimeout(50);
   }}finally{await page.keyboard.up('Space');}
   if(!firstHit||!death)throw Error('Browser failed actual NPC damage/kill: '+JSON.stringify({firstHit,death}));
   await evidence('npc-kill');
   const frames=await page.evaluate(()=>window.xtankCombatFrames());
   const metadata=[];
   for(const {image,...entry} of frames){
    const file='effect-'+entry.key+'.png';
    fs.writeFileSync('feature-results/'+file,Buffer.from(image.split(',')[1],'base64'));
    metadata.push({...entry,file});
   }
   fs.writeFileSync('feature-results/combat-effect-frames.json',JSON.stringify(metadata,null,2));
   console.log('REAL_COMBAT_EFFECT_FRAMES',metadata.map(v=>v.key).join(','));
   if(!metadata.some(v=>v.key==='player-hit'))throw Error('Actual player hit had no visible rendered effect frame');
  });
  await check('password-recovery-ui-local-only',async()=>{
   await page.goto(url+'&qa_recovery=1#type=recovery&access_token=a.b.c',{waitUntil:'domcontentloaded'});
   await page.locator('#xtankRecoveryForm').waitFor({state:'visible'});
   const state=await page.evaluate(()=>({hash:location.hash,session:localStorage.getItem('xtank_auth_session_v1')}));
   if(state.hash||state.session?.includes('a.b.c'))throw Error('Recovery token retained in URL or storage');
   await page.locator('#xtankCancelRecovery').click();
   await page.locator('#xtankAuthForm').waitFor({state:'visible'});
  });
  if(errors.length)result.push({id:'uncaught-browser-errors',status:'FAIL',error:errors.join(' | ')});
  fs.writeFileSync('feature-results/results.json',JSON.stringify(result,null,2));
  if(result.some(x=>x.status!=='PASS'))process.exitCode=1;
 }finally{if(browser)await browser.close();server.kill('SIGTERM')}
}
main().catch(e=>{console.error(e);process.exitCode=1});
