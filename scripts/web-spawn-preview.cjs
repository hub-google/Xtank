'use strict';
// Standalone real-browser start/preview acceptance; not part of publication.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4245';
const url='http://127.0.0.1:'+port+'/Xtank/';

(async()=>{
 let browser,server;
 try{
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===60)throw Error('Build web first');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage','--disable-gpu-compositing']});
  const rows=[];
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   for(const [mapId,mode,capacity,teams] of [['desk','FFA',2,2],['chess','TDM',4,4],['desk','FFA',8,2],['chess','TDM',8,8],['circuit','FLAG_HOLD',8,2]]){
    const page=await browser.newPage({viewport,isMobile:viewport.width===390,hasTouch:viewport.width===390});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
     const C=CanvasRenderingContext2D.prototype,r=C.fillRect,a=C.arc,t=C.fillText;
     window.qaSpawnPaint={dots:[],labels:[]};
     // Observe the normal Start click after its target handler but before
     // the next frame can drive the AI off its true initial position.
     document.addEventListener('click',event=>{
      if(!event.target.closest('#startButton'))return;
      const match=window.xtankDiagnostics()?.match;
      if(match&&match.tick===0)window.qaInitialSpawn={mode:match.mode,mapId:match.mapId,
       tanks:match.tanks.map(({id,x,z,team})=>({id,x,z,team}))};
     });
     C.fillRect=function(x,y,w,h){
      if(this.canvas.id==='mapPreview'&&x===0&&y===0&&w===this.canvas.width&&h===this.canvas.height)window.qaSpawnPaint={dots:[],labels:[]};
      return r.apply(this,arguments);
     };
     C.arc=function(x,y){
      if(this.canvas.id==='mapPreview'&&['#d6ebfa','#ff998b','#7cbdfc'].includes(this.fillStyle)){
       const point=this.getTransform().transformPoint({x,y});window.qaSpawnPaint.dots.push([point.x,point.y,this.fillStyle]);
      }
      return a.apply(this,arguments);
     };
     C.fillText=function(text,x,y){
      if(this.canvas.id==='mapPreview'&&this.fillStyle==='#091923'){
       const point=this.getTransform().transformPoint({x,y});window.qaSpawnPaint.labels.push([String(text),point.x,point.y]);
      }
      return t.apply(this,arguments);
     };
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#xtankGuestContinue').click();
    await page.getByRole('button',{name:'快捷鍵與設定'}).click();
    await page.locator('#graphicsQuality').selectOption('low');
    await page.locator('button[data-view="battle"]').click();
    await page.locator('#lobbyCreateToggle').click();
    await page.selectOption('#mapSelect',mapId);
    await page.selectOption('#modeSelect',mode);
    await page.selectOption('#roomCapacity',String(capacity));
    if(mode==='TDM')await page.selectOption('#roomTeamCount',String(teams));
    const inspect=()=>page.locator('#mapPreview').evaluate(canvas=>{
     const b=canvas.getBoundingClientRect(),legend=document.getElementById('mapPreviewSpawnLegend');
     const l=legend?.getBoundingClientRect();
     return {dots:window.qaSpawnPaint.dots,labels:window.qaSpawnPaint.labels,
      legend:legend?.textContent||'',description:canvas.getAttribute('aria-describedby')||'',width:canvas.width,height:canvas.height,
      clipped:b.left<0||b.right>innerWidth||!!l&&(l.left<0||l.right>innerWidth),legendVisible:!!l&&l.width>0&&l.height>0};
    });
    const before=await inspect();
    await page.locator('#advancedNetworkSetup summary').click();
    await page.locator('#serverAddress').fill('ws://127.0.0.1:4289');
    const network=await inspect();
    await page.locator('#serverAddress').fill('');
    await page.locator('#makeRoomButton').click();
    await page.locator('#localRoomSeats .local-seat').first().waitFor();
    let invalid=null;
    if(mode==='TDM'){
     await page.locator('select[data-local-team="1"]').selectOption('1');
     invalid=await inspect();
     await page.locator('select[data-local-team="2"]').selectOption('0');
    }
    const ready=await inspect();
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>0.01);
    const live=await page.evaluate(()=>window.qaInitialSpawn);
    assert.ok(live,'expected an observed initial frame at tick zero');
    assert.equal(live.mapId,mapId);
    assert.equal(live.mode,mode);
    assert.equal(live.tanks.length,capacity);
    assert.deepEqual(errors,[]);
    rows.push({screen:viewport.width,mapId,mode,capacity,teams,before,network,invalid,ready,live});
    await page.close();
   }
  }
  console.log(JSON.stringify(rows));
  for(const row of rows){
   const {mode,capacity,ready,before,network,invalid,live}=row;
   assert.equal(before.clipped,false);
   assert.equal(ready.clipped,false);
   assert.equal(before.dots.length,capacity,JSON.stringify(row));
   assert.ok(ready.legendVisible&&ready.legend.includes('開局')&&ready.legend.includes('非重生')&&ready.description.split(' ').includes('mapPreviewSpawnLegend'));
   assert.equal(ready.dots.length,capacity,JSON.stringify(row));
   assert.equal(ready.labels.length,capacity,JSON.stringify(row));
   assert.equal(network.dots.length,0);
   assert.ok(network.legend.includes('伺服器'));
   if(invalid){assert.equal(invalid.dots.length,0);assert.ok(invalid.legend.includes('分隊'));}
   const scale=Math.min(ready.width/300,ready.height/300),xPad=(ready.width-300*scale)/2,yPad=(ready.height-300*scale)/2;
   live.tanks.forEach(({x,z,team},i)=>{
    const expected=String(mode==='FFA'?i+1:team+1);
    assert.ok(ready.labels.some(([label,px,py])=>label===expected&&Math.hypot(px-(xPad+x*scale),py-(yPad+z*scale))<.01),JSON.stringify({row,i,expected}));
   });
  }
  console.log('PASS desktop and 390px actual AI initial spawn points: 2 FFA, 4 teams with reassignment, and 8 seats on all three maps');
 }finally{await browser?.close();server?.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
