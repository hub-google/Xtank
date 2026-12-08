'use strict';
// Local QA only: evidence comes from accepted shots, actual rendered geometry
// and the existing WebAudio scheduling path. No synthetic projectile/HP writes.
const {spawn}=require('node:child_process');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const shard=Number(process.env.XTANK_WEAPON_SHARD||0);
assert.ok(Number.isInteger(shard)&&shard>=0&&shard<5);
const output='weapon-evidence';fs.mkdirSync(output,{recursive:true});
const native=process.env.XTANK_NATIVE_WEAPON_ART==='1';
const viewport=native?{width:1920,height:1080}:{width:1280,height:720};
const results=[],url='http://127.0.0.1:4173/Xtank/?qa_guest=1&qa_effects=1&qa_projectiles=1'+(native?'&qa_native_art=1':'');
(async()=>{
 const {WEAPONS}=await import('../src/simulation.js');
 const ids=Object.keys(WEAPONS).filter((_,i)=>i%5===shard);
 let browser;
 const preview=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 try{
  for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i===59)throw Error('preview unavailable');await new Promise(r=>setTimeout(r,300));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-dev-shm-usage']});
  for(const weapon of ids){
   const page=await browser.newPage({viewport});
   const result={weapon,status:'FAIL'},errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    await page.addInitScript(weapon=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({weapon})),weapon);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof window.xtankCombatFrames==='function');
    await page.selectOption('#graphicsQuality','low');
    await page.selectOption('#roomCapacity','2');
    await page.locator('#startButton').click();
    await page.waitForFunction(w=>window.xtankDiagnostics().match?.tanks[0]?.weapon===w&&window.xtankAudio?.ctx?.state==='running',weapon,{timeout:45000});
    await page.evaluate(()=>{
     const audio=window.xtankAudio,orig=audio.event,play=audio.play,noise=audio.noise;
     window.qaShots=[];let active=null;
     audio.event=function(event,own,...args){
      active=event.type==='fire'&&own&&event.owner==='player'?{weapon:event.weapon,tones:[],noise:[]}:null;
      try{return orig.call(this,event,own,...args);}
      finally{if(active){window.qaShots.push(active);active=null;}}
     };
     audio.play=function(...args){if(active&&this.ctx?.state==='running'&&this.volume)active.tones.push(args);return play.apply(this,args);};
     audio.noise=function(...args){if(active&&this.ctx?.state==='running'&&this.volume)active.noise.push(args);return noise.apply(this,args);};
    });
    if(WEAPONS[weapon].mine){
     await page.keyboard.press('c');await page.keyboard.press('c');
     await page.waitForFunction(()=>window.xtankDiagnostics().view.mode===2);
    }
    const key=WEAPONS[weapon].beam?'player-beam':'projectile-'+weapon;
    await page.keyboard.down('Space');
    try{
     await page.waitForFunction(w=>window.qaShots.some(x=>x.weapon===w&&x.tones.length),weapon,{timeout:45000});
     if(WEAPONS[weapon].mine){
      await page.keyboard.up('Space');await page.keyboard.down('w');
      try{await page.waitForFunction(k=>window.xtankCombatFrames().some(x=>x.key===k),key,{timeout:35000});}
      finally{await page.keyboard.up('w');}
     }else await page.waitForFunction(k=>window.xtankCombatFrames().some(x=>x.key===k),key,{timeout:45000});
    }finally{await page.keyboard.up('Space');}
    const evidence=await page.evaluate(({key,weapon})=>({frame:window.xtankCombatFrames().find(x=>x.key===key),audio:window.qaShots.find(x=>x.weapon===weapon&&x.tones.length),event:window.xtankDiagnostics().events.find(x=>x.type==='fire'&&x.owner==='player'&&x.weapon===weapon)}),{key,weapon});
    assert.ok(evidence.event&&evidence.audio&&evidence.frame);
    if(WEAPONS[weapon].beam)assert.equal(evidence.frame.event.weapon,weapon);
    else assert.equal(evidence.frame.projectile.kind,weapon);
    const {image,...frame}=evidence.frame;
    const png=Buffer.from(image.split(',')[1],'base64');
    assert.ok(png.length>1000);
    if(native)assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080],'native evidence may not silently downgrade resolution');
    fs.writeFileSync(output+'/'+weapon+'.png',png);
    Object.assign(result,{frame,audio:evidence.audio,event:evidence.event,framebuffer:[png.readUInt32BE(16),png.readUInt32BE(20)]});
    assert.deepEqual(errors,[]);result.status='PASS';
   }catch(error){result.error=String(error);result.errors=errors;process.exitCode=1;}
   finally{results.push(result);console.log(JSON.stringify(result));fs.writeFileSync(output+'/results.json',JSON.stringify(results,null,2));await page.close();}
  }
 }finally{if(browser)await browser.close();preview.kill('SIGTERM');}
})().catch(error=>{console.error(error);process.exitCode=1;});
