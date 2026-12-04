// Standalone local acceptance; it is not part of the Pages publication flow.
// Build first with npm run build:web, then run node scripts/web-touch-item-status.cjs.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port='4180',url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function main(){
  const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  let browser;
  try{
    for(let i=0;;i++){
      if(server.exitCode!==null)throw Error('Vite preview exited');
      try{if((await fetch(url)).ok)break;}catch{}
      if(i===59)throw Error('Vite preview unavailable; run npm run build:web first');
      await new Promise(resolve=>setTimeout(resolve,200));
    }
    browser=await chromium.launch({
      headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage'],
    });
    for(const [width,height] of [[844,390],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
      try{
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(()=>localStorage.setItem('xtank_practice_gear_v1',JSON.stringify({
          slots:[null,null,null,null,null,null,'radar_ping'],
        })));
        await page.goto(url,{waitUntil:'domcontentloaded'});
        await page.selectOption('#graphicsQuality','low');
        await page.selectOption('#roomCapacity','2');
        await page.locator('#startButton').tap();
        await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
        const select=page.locator('#touchItemButton'),use=page.locator('#touchUseItem');
        await select.tap();
        await page.waitForFunction(()=>window.xtankDiagnostics().controls.selectedItem===7&&
          document.querySelector('#touchItemState').textContent==='就緒 · ×999');
        await use.tap();
        await page.waitForFunction(()=>{
          const {match,events}=window.xtankDiagnostics();
          const stock=match.tanks[0].itemsRemaining.radar_ping;
          const status=document.querySelector('#touchItemState').textContent;
          return events.some(e=>e.type==='radar'&&e.id==='player')&&stock===998&&
            /^冷卻 \d+ 秒 · ×998$/u.test(status)&&document.querySelector('#touchUseItem').disabled;
        });
        const state=await select.innerText(),rect=await select.boundingBox();
        assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width&&rect.y>height/2&&rect.y+rect.height<=height);
        assert.deepEqual(errors,[]);
        console.log('PASS',width+'×'+height,state.replace(/\n/g,' / '));
      }finally{await page.close();}
    }
  }finally{if(browser)await browser.close();server.kill('SIGTERM');}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
