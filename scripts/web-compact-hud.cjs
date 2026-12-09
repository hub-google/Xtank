// Standalone local acceptance. Build with npm run build:web before running.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const fs=require('node:fs');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
const port=process.env.XTANK_QA_PORT||'4188';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function run(){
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
    const requested=process.env.XTANK_QA_SIZE;
    const sizes=requested?[requested.split('x').map(Number)]:[[320,568],[359,640],[390,844],[600,960]];
    for(const [width,height] of sizes){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
      try{
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url,{waitUntil:'domcontentloaded'});
        await page.selectOption('#graphicsQuality','low');
        await page.selectOption('#roomCapacity','2');
        await page.locator('#startButton').tap();
        await page.waitForFunction(()=>window.xtankDiagnostics?.().match?.tick>.4,null,{timeout:65000});
        const layout=await page.evaluate(()=>{
          const rects=s=>[...document.querySelectorAll(s)].map(n=>({name:n.id||n.dataset.touch||n.textContent,rect:n.getBoundingClientRect().toJSON()})).filter(e=>e.rect.width>0&&e.rect.height>0);
          const panels=rects('.classic-hud-health'),buttons=rects('#touchControls button');
          const weapon=rects('#weaponList .slot.selected'),aim=rects('#aimReticle');
          const overlaps=panels.flatMap(p=>[...buttons,...weapon,...aim].map(b=>{
            const a=p.rect,c=b.rect;
            const w=Math.min(a.right,c.right)-Math.max(a.left,c.left);
            const h=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
            return {meter:p.name,against:b.name,w,h};
          }).filter(o=>o.w>1&&o.h>1));
          return {panels,buttons,weapon,aim,overlaps,selector:getComputedStyle(document.querySelector('#hud')).display};
        });
        console.log('LAYOUT',width+'×'+height,'panel overlaps',JSON.stringify(layout.overlaps));
        assert.deepEqual(layout.overlaps,[],'HP/shield must not overlap any control, selected weapon or aim');
        assert.equal(layout.selector,'grid');
        assert.equal(layout.panels.length,2);
        assert.equal(layout.buttons.length,11);
        for(const {rect} of layout.buttons)assert.ok(rect.width>=44&&rect.height>=38&&rect.left>=0&&rect.right<=width+1&&rect.top>=0&&rect.bottom<=height+1);
        // Actual documented order: default chase (3), first person (4), overhead (2), chase.
        assert.equal(await page.evaluate(()=>window.xtankDiagnostics().view.mode),3);
        fs.mkdirSync('test-results',{recursive:true});
        await captureBattleScreenshot(page,{path:'test-results/touch-'+width+'x'+height+'.png',timeout:60000});
        for(const expected of [4,2,3]){
          await page.locator('#touchCameraButton').tap();
          await page.waitForFunction(mode=>window.xtankDiagnostics().view.mode===mode,expected);
        }
        const forward=page.getByRole('button',{name:'前進'});
        const box=await forward.boundingBox(),point={x:box.x+box.width/2,y:box.y+box.height/2};
        const initial=await page.evaluate(()=>{const p=window.xtankDiagnostics().match.tanks[0];return {x:p.x,z:p.z};});
        const touch=await page.context().newCDPSession(page);
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        try{await page.waitForFunction(({x,z})=>{const p=window.xtankDiagnostics().match.tanks[0];return Math.hypot(p.x-x,p.z-z)>.2;},initial,{timeout:20000});}
        finally{await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
        assert.deepEqual(errors,[]);
        console.log('PASS',width+'×'+height,'HP/shield clear; all 11 touch controls in bounds; camera and accessible Forward work');
      }finally{await page.close();}
    }
  }finally{if(browser)await browser.close();server.kill('SIGTERM');}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
