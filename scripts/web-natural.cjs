const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const [mode,map]=process.argv.slice(2);
 if(!['FFA','TDM','FLAG_HOLD'].includes(mode)||!['desk','chess','circuit'].includes(map))throw Error('Invalid case');
 fs.mkdirSync('natural-results',{recursive:true});
 const prefix='natural-results/'+mode+'-'+map;
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser,page;let result={mode,map,status:'FAIL',scope:'ordinary real-time match, no clock modifications'};
 try{
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===59)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,300))}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:30000});
  await page.selectOption('#graphicsQuality','low');await page.selectOption('#modeSelect',mode);await page.selectOption('#mapSelect',map);
  // The user-visible room setting permits 1-minute matches. Keep the real
  // simulation clock untouched; a 10-minute game is not a useful 11-minute CI.
  if(mode==='FFA'){
   await page.selectOption('#roomCapacity','4');
   await page.locator('#roomMinutes').fill('1');
  }
  await page.locator('#startButton').click();
  await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:30000});
  if(mode==='FFA'){
   const d=await page.evaluate(()=>window.xtankDiagnostics().match);
   if(d.tanks.length!==4||d.time<=0||d.time>60)throw Error('FFA room failed to apply legitimate 4-seat / 1-minute settings');
  }
  await page.keyboard.down('Control');
  try{await page.waitForFunction(()=>window.xtankDiagnostics()?.events.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:45000})}finally{await page.keyboard.up('Control')}
  await page.screenshot({path:prefix+'-battle.png'});
  // No modification of the game, simulation clock, HP, score or test-only match duration.
  await page.locator('#resultMenu').waitFor({state:'visible',timeout:11*60*1000});
  const match=await page.evaluate(()=>window.xtankDiagnostics().match);
  if(!match.ended||match.mode!==mode||match.mapId!==map)throw Error('Incorrect natural result');
  result.match={tick:match.tick,time:match.time,ended:match.ended,scores:match.scores,player:match.tanks.find(t=>t.id==='player')};
  result.rewards=await page.locator('#resultRewards').textContent();
  if(!result.rewards.includes('單機練習不發放正式獎勵'))throw Error('Incorrect offline reward message');
  await page.screenshot({path:prefix+'-result.png'});
  await page.locator('#againButton').click();
  await page.waitForFunction(()=>{const d=window.xtankDiagnostics();return d.match&&!d.match.ended&&d.match.tick>.1},null,{timeout:30000});
  if(errors.length)throw Error(errors.join(' | '));
  result.status='PASS';console.log(JSON.stringify(result));
 }catch(error){result.error=String(error);console.error(error);if(page)try{await page.screenshot({path:prefix+'-failure.png',timeout:5000})}catch{};process.exitCode=1}
 finally{fs.writeFileSync(prefix+'.json',JSON.stringify(result,null,2));if(browser)await browser.close();server.kill('SIGTERM')}
})().catch(e=>{console.error(e);process.exitCode=1});
