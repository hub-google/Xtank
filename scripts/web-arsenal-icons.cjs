'use strict';
// Standalone public-guest browser acceptance, not a release workflow.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4201';
const url='http://127.0.0.1:'+port+'/Xtank/';
const out=process.env.XTANK_QA_OUTPUT||'arsenal-icon-results';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

(async()=>{
 let server,browser;
 const errors=[];
 try{
  fs.mkdirSync(out,{recursive:true});
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===65)throw Error('Build the web app before running this check');await delay(200);}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  async function publicGuest(mobile){
   const page=await browser.newPage(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1366,height:768}});
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#xtankGuestContinue').click();
   await page.getByRole('button',{name:'快捷鍵與設定'}).click();
   await page.locator('#highContrastToggle').check();
   await page.locator('#graphicsQuality').selectOption('low');
   assert.equal(await page.evaluate(()=>window.xtankDiagnostics().graphics.highContrast),true);
   await page.locator('button[data-view="battle"]').click();
   return page;
  }
  async function battle(page){
   await page.locator('#lobbyCreateToggle').click();
   await page.locator('#roomCapacity').selectOption('2');
   await page.locator('#makeRoomButton').click();
   await page.locator('#startButton').click();
   await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.35,null,{timeout:45000});
  }
  const desktop=await publicGuest(false);
  await battle(desktop);
  const hud=desktop.locator('#weaponList .slot .equipment-icon');
  const metrics=await hud.evaluateAll(icons=>({count:icons.length,widths:icons.map(icon=>icon.getBoundingClientRect().width),distinct:new Set(icons.map(icon=>icon.innerHTML)).size}));
  console.log('REAL HUD',JSON.stringify(metrics));
  const aimMode=await desktop.evaluate(()=>window.xtankDiagnostics().view.mode);
  await desktop.keyboard.press('c');
  await desktop.waitForFunction(mode=>window.xtankDiagnostics().view.mode!==mode,aimMode);
  await desktop.keyboard.press('2');
  await desktop.keyboard.press('Control');
  await desktop.waitForFunction(()=>window.xtankDiagnostics().events.some(e=>e.type==='fire'&&e.owner==='player'&&e.weapon==='death_knight'));

  await desktop.keyboard.press('Escape');await desktop.locator('#pauseHomeButton').click();
  await desktop.locator('#hubShopButton').click();
  const shop=desktop.locator('#xtankGuestShop'),cards=shop.locator('.xtank-card-grid article');
  await shop.waitFor();
  const iconCount=await shop.locator('.equipment-icon').count();
  console.log('REAL SHOP',JSON.stringify({cards:await cards.count(),icons:iconCount}));
  assert.equal(iconCount,36,'25 weapon + 11 item entries must show actual icons');
  assert.deepEqual(metrics,{count:7,widths:Array(7).fill(16),distinct:7},'seven desktop combat slots must use distinct icons at supported size');
  // Rasterize the actual visible shop vectors at the 16px HUD size. Force all
  // colors to one tone so a color-only variant cannot pass as a new silhouette.
  const shapes=await cards.evaluateAll(async nodes=>{
   const weapons=nodes.slice(0,25);
   return Promise.all(weapons.map(async card=>{
    const svg=card.querySelector('svg').cloneNode(true);
    svg.setAttribute('width','16');svg.setAttribute('height','16');
    svg.querySelectorAll('*').forEach(part=>{
     if(part.hasAttribute('fill')&&part.getAttribute('fill')!=='none')part.setAttribute('fill','#eee');
     if(part.hasAttribute('stroke')&&part.getAttribute('stroke')!=='none')part.setAttribute('stroke','#eee');
    });
    svg.setAttribute('stroke','#eee');svg.style.color='#eee';
    const image=new Image();image.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));await image.decode();
    const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16;
    const c=canvas.getContext('2d');c.drawImage(image,0,0);
    const pixel=c.getImageData(0,0,16,16).data;
    return {name:card.querySelector('h3').textContent,shape:[...pixel].filter((_,i)=>i%4===3).map(v=>v>=125?1:0)};
   }));
  });
  let closest={pixels:Infinity,names:[]};
  for(let i=0;i<shapes.length;i++)for(let j=i+1;j<shapes.length;j++){
   const pixels=shapes[i].shape.reduce((n,v,k)=>n+Number(v!==shapes[j].shape[k]),0);
   if(pixels<closest.pixels)closest={pixels,names:[shapes[i].name,shapes[j].name]};
  }
  console.log('MONOCHROME 16PX CLOSEST PAIR',JSON.stringify(closest));
  assert.ok(closest.pixels>=12,'weapon silhouettes must remain distinct, not merely have unequal SVG markup or colors');
  await desktop.screenshot({path:out+'/desktop-shop-high-contrast.png'});

  const mobile=await publicGuest(true);
  await mobile.locator('#hubShopButton').tap();
  const mobileShop=mobile.locator('#xtankGuestShop');
  await mobileShop.waitFor();
  assert.equal(await mobileShop.locator('.equipment-icon').count(),36);
  const fitting=await mobileShop.locator('.xtank-card-grid article').evaluateAll(nodes=>nodes.every(card=>{
   const box=card.getBoundingClientRect(),icon=card.querySelector('svg').getBoundingClientRect();
   return box.x>=0&&box.right<=innerWidth+1&&icon.width>=32&&icon.right<=box.right;
  }));
  assert.ok(fitting,'mobile shop card/icon must fit without horizontal overflow');
  await mobile.screenshot({path:out+'/mobile-shop-high-contrast.png'});
  await mobile.locator('#xtankAccountClose').tap();
  await battle(mobile);
  const mobileIcon=mobile.locator('#hudWeaponIcon svg');
  const before=await mobileIcon.innerHTML();
  await mobile.locator('[data-touch="weapon"]').tap();
  await mobile.waitForFunction(html=>document.querySelector('#hudWeaponIcon svg')?.innerHTML!==html,before);
  assert.deepEqual(errors,[]);
  console.log('PASS actual high-contrast desktop HUD / public shop / monochrome 25 shapes / 390px shop and touch weapon switch');
 }finally{
  if(browser)await browser.close();
  if(server)server.kill('SIGTERM');
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
