const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const modes=['FFA','TDM','FLAG_HOLD'],maps=['desk','chess','circuit','seoul','railway'],tanks=['X','D','M','R','H','A','O','S'];
(async()=>{
 const mode=process.argv[2],mapFilter=process.argv[3];
 if(!modes.includes(mode)||mapFilter&&!maps.includes(mapFilter))throw Error('Expected mode and optional valid map');
 const testMaps=mapFilter?[mapFilter]:maps;
 const seatCount=mode==='FFA'?4:8;
 fs.mkdirSync('matrix-results',{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;const results=[];
 try{
  const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===59)throw Error('Preview did not start');await new Promise(r=>setTimeout(r,300))}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const map of testMaps)for(const tank of tanks){
   const id=mode+'-'+map+'-'+tank;
   try{
    errors=[];
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:30000});
    await page.selectOption('#graphicsQuality','low');await page.selectOption('#tankSelect',tank);await page.selectOption('#modeSelect',mode);await page.selectOption('#mapSelect',map);
    // The room capacity is authoritative: 4-seat FFA is a deliberate QA choice,
    // not an assumption about the 8-seat default or a hidden FFA selector.
    await page.selectOption('#roomCapacity',String(seatCount));
    if(!(await page.locator('#xtankAccountOverlay').isHidden()))throw Error('login overlay');
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:30000});
    const initial=await page.evaluate(()=>window.xtankDiagnostics().match);
    if(initial.mode!==mode||initial.mapId!==map||initial.tanks[0].kind!==tank||initial.tanks.length!==seatCount)
     throw Error('Incorrect start config '+JSON.stringify({expected:{mode,map,tank,seats:seatCount},actual:{mode:initial.mode,map:initial.mapId,tank:initial.tanks[0].kind,seats:initial.tanks.length}}));
    const p=initial.tanks[0];
    // Direction W has open space from the initial spawn in all three P maps.
    await page.keyboard.down('w');
    try{await page.waitForFunction(({x,z})=>{const t=window.xtankDiagnostics()?.match?.tanks[0];return t&&Math.hypot(t.x-x,t.z-z)>.30},{x:p.x,z:p.z},{timeout:30000})}finally{await page.keyboard.up('w')}
    await page.keyboard.down('Control');
    try{await page.waitForFunction(()=>window.xtankDiagnostics()?.events.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:30000})}finally{await page.keyboard.up('Control')}
    await page.screenshot({path:'matrix-results/'+id+'.png',timeout:60000,animations:'disabled'});
    await page.keyboard.press('Escape');await page.locator('#pauseHomeButton').click();await page.locator('#startButton').waitFor({state:'visible'});
    if(errors.length)throw Error(errors.join(' | '));
    results.push({id,mode,map,tank,status:'PASS',scope:'start / move / player fire / return; not natural match end'});console.log('PASS',id);
   }catch(error){results.push({id,mode,map,tank,status:'FAIL',error:String(error)});console.error('FAIL',id,String(error));try{await page.screenshot({path:'matrix-results/'+id+'-failure.png',timeout:5000})}catch{}}
   fs.writeFileSync('matrix-results/'+mode+'-'+(mapFilter||'all')+'.json',JSON.stringify(results,null,2));
  }
  if(results.length!==testMaps.length*tanks.length||results.some(x=>x.status!=='PASS'))process.exitCode=1;
 }finally{if(browser)await browser.close();server.kill('SIGTERM')}
})().catch(e=>{console.error(e);process.exitCode=1});
