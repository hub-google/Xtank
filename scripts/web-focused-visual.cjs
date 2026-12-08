'use strict';
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {chromium}=require('playwright');
const out='focused-visual-results';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 const url='http://127.0.0.1:4173/Xtank/?qa_guest=1';let browser;
 const results=[];
 try{
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}if(i===59)throw Error('preview unavailable');await sleep(250)}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:25000});
  const start=async weapon=>{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await wait(()=>typeof window.xtankDiagnostics==='function');
    await page.evaluate(weapon=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({weapon})),weapon);
    await page.reload({waitUntil:'domcontentloaded'});
    await wait(()=>typeof window.xtankDiagnostics==='function');
    await page.selectOption('#graphicsQuality','low');
    await page.selectOption('#tankSelect','X');
    await page.selectOption('#roomCapacity','2');
    await page.locator('#startButton').click();
    await wait(()=>window.xtankDiagnostics()?.match?.tick>.25);
  };
  const capture=async name=>{await page.screenshot({path:out+'/'+name+'.png',timeout:30000});results.push(name);fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));};
  await start('hurricane');
  await wait(()=>window.xtankDiagnostics().view.mode===3);
  await capture('00-chase');
  await page.keyboard.press('c');
  await wait(()=>window.xtankDiagnostics().view.mode===4);
  await capture('01-near');
  await page.keyboard.press('c');
  await wait(()=>window.xtankDiagnostics().view.mode===2);
  await sleep(350);await capture('02-overhead');
  await page.keyboard.press('c');await wait(()=>window.xtankDiagnostics().view.mode===3);
  await page.keyboard.press('c');await wait(()=>window.xtankDiagnostics().view.mode===4);
  for(const weapon of ['laser','skull_thunder','flak','flak_2','flak_3','tomahawk','mine','cloaking_mine']){
    await start(weapon);await page.keyboard.press('c');await wait(()=>window.xtankDiagnostics().view.mode===4);await page.keyboard.press('c');await wait(()=>window.xtankDiagnostics().view.mode===2);
    await wait(k=>window.xtankDiagnostics().match.tanks[0].weapon===k,weapon);
    await page.keyboard.down('Control');
    try{
      await wait(k=>window.xtankDiagnostics().events.some(e=>e.owner==='player'&&e.weapon===k&&e.type===(k==='laser'||k==='skull_thunder'?'beam':'fire')),weapon);
      await capture('weapon-'+weapon);
    }finally{await page.keyboard.up('Control')}
  }
 }finally{if(browser)await browser.close();server.kill('SIGTERM')}
}
main().catch(e=>{console.error(e);process.exitCode=1});
