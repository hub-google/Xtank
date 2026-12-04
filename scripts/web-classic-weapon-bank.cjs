// Standalone browser acceptance. Not invoked by the Pages publication flow.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
const port=process.env.XTANK_QA_PORT||'4188';
const storage=process.env.XTANK_QA_OUTPUT||'weapon-bank-results';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function run(){
 fs.mkdirSync(storage,{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 const issues=[];
 try{
  for(let i=0;;i++){
   if(server.exitCode!==null)throw Error('Preview exited');
   try{if((await fetch(url)).ok)break;}catch{}
   if(i===59)throw Error('Build the web app before running the standalone check');
   await new Promise(r=>setTimeout(r,200));
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const scenarios=[['circuit',1366,768,false],['chess',1366,768,false],['chess',1024,600,false],['chess',390,844,true]];
  for(const [map,width,height,mobile] of scenarios){
   const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   try{
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.selectOption('#graphicsQuality','low');
    await page.selectOption('#roomCapacity','2');await page.selectOption('#mapSelect',map);
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.4,null,{timeout:65000});
    if(!mobile){
     await page.keyboard.press('5');
     await page.waitForFunction(()=>window.xtankDiagnostics().match.tanks[0].weapon==='chemical');
     await page.keyboard.down('Control');
     try{await page.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon==='chemical'),null,{timeout:20000});}
     finally{await page.keyboard.up('Control');}
     // The HUD refresh can trail the combat event by one frame; sample the actual
     // selected row once it reflects the player's independently observed ammo.
     await page.waitForFunction(()=>{
      const row=document.querySelector('#weaponList .slot.selected');
      const ammo=window.xtankDiagnostics().match.tanks[0].ammo.chemical;
      return row?.querySelector('.weapon-name')?.textContent==='化學爆破彈'&&
       row.querySelector('small')?.textContent==='彈量 '+ammo;
     },null,{timeout:15000});
    }
    const hud=await page.evaluate(()=>{
     const list=document.querySelector('#weaponList'),stats=window.xtankDiagnostics();
     const measure=node=>node.getBoundingClientRect().toJSON();
     return {map:stats.match.mapId,aim:measure(document.querySelector('#aimReticle')),
      bank:measure(list.closest('.weapons')),weapon:stats.match.tanks[0].weapon,
      ammo:stats.match.tanks[0].ammo.chemical,columns:getComputedStyle(list).gridTemplateColumns,
      slots:[...list.querySelectorAll('.slot')].filter(el=>el.getBoundingClientRect().height>0).map(el=>{
       const label=el.querySelector('.weapon-name'),count=el.querySelector('small');
       return {label:label.innerText,width:label.clientWidth,needed:label.scrollWidth,ammo:count.textContent,
        ammoShown:getComputedStyle(count).display!=='none',top:el.getBoundingClientRect().top,
        selected:el.classList.contains('selected')};
      })};
    });
    await captureBattleScreenshot(page,{path:storage+'/'+map+'-'+width+'x'+height+'.png'});
    console.log('WEAPON BANK',JSON.stringify({width,height,mobile,...hud}));
    assert.equal(hud.map,map);assert.deepEqual(errors,[]);
    if(mobile){
     assert.equal(hud.slots.length,1,'touch portrait should still show just current equipment');
     continue;
    }
    assert.equal(hud.weapon,'chemical');assert.ok(hud.ammo<18);
    const rows=new Set(hud.slots.map(slot=>Math.round(slot.top))).size;
    const clipped=hud.slots.filter(slot=>slot.needed>slot.width+1);
    const selected=hud.slots.find(slot=>slot.selected);
    if(rows!==7||hud.slots.length!==7||clipped.length||!selected?.ammoShown||selected.label!=='化學爆破彈'||
        selected.ammo!=='彈量 '+hud.ammo||hud.bank.left<=hud.aim.right||hud.bank.right>width)
     issues.push({width,height,map,rows,clipped:clipped.map(s=>s.label),selected,bank:hud.bank,aim:hud.aim});
   }finally{await page.close();}
  }
  assert.deepEqual(issues,[],'desktop: seven visible rows, full names, live ammunition, and clear aim center');
  console.log('PASS circuit and chess one-row-per-slot bank and actual ammo change; touch layout unchanged');
 }finally{if(browser)await browser.close();server.kill('SIGTERM');}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
