'use strict';
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {firefox,webkit}=require('playwright');

const engines={firefox,webkit};
const engine=process.argv[2];
if(!Object.hasOwn(engines,engine))throw Error('Expected firefox or webkit');
const output='browser-results';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const preview=spawn(process.execPath,
    ['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],
    {stdio:['ignore','pipe','pipe']});
  let logs='',browser,page;
  preview.stdout.on('data',c=>logs+=c);
  preview.stderr.on('data',c=>logs+=c);
  const result={engine,environment:'GitHub Actions Linux browser engine; not macOS Safari or Microsoft Edge',
    checks:[],errors:[],status:'FAIL',startedAt:new Date().toISOString()};
  const check=name=>{result.checks.push(name);console.log('PASS',engine,name)};
  try{
    const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';
    for(let i=0;i<60;i++){
      if(preview.exitCode!==null)throw Error('Vite exited: '+logs.slice(-600));
      try{if((await fetch(url)).ok)break;}catch{}
      if(i===59)throw Error('Preview not ready');
      await delay(300);
    }
    browser=await engines[engine].launch({
      // Headed Firefox under Xvfb exposes software GLX on otherwise GPU-less CI runners.
      headless:!(engine==='firefox'&&process.env.XTANK_FIREFOX_HEADED==='1'),
      ...(engine==='firefox'?{firefoxUserPrefs:{
        'webgl.force-enabled':true,
        'webgl.disable-fail-if-major-performance-caveat':true,
        'webgl.disabled':false
      }}:{})
    });
    result.browserVersion=browser.version();
    page=await browser.newPage({viewport:{width:1366,height:768}});
    page.on('pageerror',e=>result.errors.push(e.message));
    page.on('response',response=>{
      if(response.url().startsWith(url)&&response.status()>=400)
        result.errors.push('HTTP '+response.status()+' '+response.url());
    });
    let response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
    if(response?.status()!==200)throw Error('Site did not return 200');
    await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:60000});
    if(!(await page.locator('#xtankAccountOverlay').isHidden()))throw Error('Anonymous user blocked by login');
    check('load-assets-and-guest-entry');
    await page.selectOption('#graphicsQuality','low');
    await page.selectOption('#tankSelect','A');
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.3,null,{timeout:60000});
    const initial=await page.evaluate(()=>window.xtankDiagnostics());
    if(initial.view.mode!==4||initial.match.tanks[0].kind!=='A')
      throw Error('Wrong camera or A tank model');
    check('first-person-A-start');
    const before=initial.match.tanks[0];
    await page.keyboard.down('w');
    try{
      await page.waitForFunction(({x,z})=>{
        const player=window.xtankDiagnostics()?.match?.tanks[0];
        return player&&Math.hypot(player.x-x,player.z-z)>.25;
      },{x:before.x,z:before.z},{timeout:60000});
    }finally{await page.keyboard.up('w')}
    check('real-keyboard-movement');
    await page.keyboard.down('Control');
    try{
      await page.waitForFunction(()=>window.xtankDiagnostics()?.events.some(e=>e.type==='fire'&&e.owner==='player'),null,{timeout:60000});
    }finally{await page.keyboard.up('Control')}
    check('real-fire-event');
    await page.screenshot({path:output+'/'+engine+'-battle.png',timeout:60000});
    await page.keyboard.press('Escape');
    await page.locator('#pauseHomeButton').waitFor({state:'visible',timeout:20000});
    await page.locator('#pauseHomeButton').click();
    await page.locator('#startButton').waitFor({state:'visible',timeout:20000});
    check('escape-and-return');
    response=await page.reload({waitUntil:'domcontentloaded',timeout:60000});
    // Firefox may return null for a successful reload navigation. Verify the
    // reinitialized game and a fresh HTTP 200 independently, never skip reload.
    // Conditional Firefox reloads may validly return HTTP 304 when the cached
    // application document is reused. Still require initialized UI and a separate
    // unconditional HTTP 200 below, so this is not a skipped reload assertion.
    if(response&&![200,304].includes(response.status()))
      throw Error('Reload returned HTTP '+response.status());
    await page.waitForFunction(()=>typeof window.xtankDiagnostics==='function',null,{timeout:60000});
    await page.locator('#startButton').waitFor({state:'visible',timeout:30000});
    if(await page.evaluate(()=>window.location.pathname)!=='/Xtank/')throw Error('Reload left the app route');
    const reloadedSite=await page.request.get(url);
    if(reloadedSite.status()!==200)throw Error('Reloaded site HTTP status '+reloadedSite.status());
    check('reload');
    if(result.errors.length)throw Error('Browser errors: '+result.errors.join(' | '));
    result.status='PASS';
    console.log('CROSS_BROWSER_PASS',JSON.stringify(result));
  }catch(error){
    result.errors.push(String(error));console.error('CROSS_BROWSER_FAIL',JSON.stringify(result));
    process.exitCode=1;
    if(page)try{await page.screenshot({path:output+'/'+engine+'-failure.png',timeout:15000});}catch{}
  }finally{
    result.completedAt=new Date().toISOString();
    fs.writeFileSync(output+'/'+engine+'.json',JSON.stringify(result,null,2));
    if(browser)await browser.close();
    preview.kill('SIGTERM');
  }
})().catch(error=>{console.error(error);process.exitCode=1});
