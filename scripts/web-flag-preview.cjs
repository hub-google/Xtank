'use strict';
// Standalone browser acceptance, not registered in publication.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4231';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

(async()=>{
 let browser,server;
 try{
  const {Game}=await import('../src/simulation.js');
  // Independent oracle: the actual simulation seeded repeatedly, not a second
  // duplicate of the permitted point list or drawing algorithm.
  const oracle={};
  for(const mapId of ['desk','chess','circuit','seoul','railway']){
   const flags=new Set();
   for(let i=0;i<160;i++){
    const seed=Math.imul(i+1,0x9e3779b9)>>>0;
    const match=new Game({mode:'FLAG_HOLD',mapId,size:2,seed});
    assert.ok(match.isWalkable(match.flag.x,match.flag.z,.8));
    flags.add(JSON.stringify([match.flag.x,match.flag.z]));
   }
   oracle[mapId]=[...flags].map(JSON.parse);
  }
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===60)throw Error('Build the web app before running this check');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const rows=[];
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   const page=await browser.newPage({viewport,isMobile:viewport.width===390,hasTouch:viewport.width===390});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.selectOption('#graphicsQuality','low');
   for(const mapId of Object.keys(oracle)){
    await page.selectOption('#mapSelect',mapId);
    const canvas=page.locator('#mapPreview');
    for(const mode of ['FLAG_HOLD','FFA','TDM','FLAG_HOLD']){
     if(await page.locator('#modeSelect').inputValue()!==mode)await page.selectOption('#modeSelect',mode);
     await canvas.scrollIntoViewIfNeeded();
     const info=await canvas.evaluate((c,expected)=>{
      const {width:w,height:h}=c;
      const d=c.getContext('2d').getImageData(0,0,w,h).data;
      const rgb=(x,y)=>Array.from(d.slice((y*w+x)*4,(y*w+x)*4+3)).join(',');
      const matte='24,45,69';
      let x0=0,x1=w-1;
      while(x0<x1&&rgb(x0,2)===matte)x0++;
      while(x1>x0&&rgb(x1,2)===matte)x1--;
      const pixels=[];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgb(x,y)==='255,224,122')pixels.push([x,y]);
      const project=([x,y])=>[x0+x*(x1-x0+1)/300,y*h/300];
      const target=expected.map(project);
      const near=([x,y],[tx,ty])=>Math.hypot(x-tx,y-ty)<5;
      const legend=document.getElementById('mapPreviewFlagLegend');
      const bounds=c.getBoundingClientRect(),legendBounds=legend?.getBoundingClientRect();
      return {count:pixels.length,allLocated:target.every(t=>pixels.some(p=>near(p,t))),unexpected:pixels.filter(p=>!target.some(t=>near(p,t))).length,center:pixels.some(p=>near(p,project([150,150]))),
       label:c.getAttribute('aria-label'),description:c.getAttribute('aria-describedby'),legend:legend?.textContent||'',legendVisible:!!legend&&!legend.hidden&&legendBounds.width>0,clipped:bounds.left<0||bounds.right>innerWidth||(legend&&!legend.hidden&&(legendBounds.left<0||legendBounds.right>innerWidth))};
     },oracle[mapId]);
     rows.push({screen:viewport.width,mapId,mode,expected:oracle[mapId],...info});
    }
    if(viewport.width===1366){
     await page.locator('#startButton').click();
     await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.25);
     const live=await page.evaluate(()=>{const {mapId,flag}=window.xtankDiagnostics().match;return {mapId,flag:[flag.x,flag.z]};});
     assert.equal(live.mapId,mapId);
     assert.ok(oracle[mapId].some(p=>JSON.stringify(p)===JSON.stringify(live.flag)),JSON.stringify(live));
     await page.goto(url,{waitUntil:'domcontentloaded'});
     await page.selectOption('#graphicsQuality','low');
    }
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log(JSON.stringify(rows));
  for(const row of rows){
   assert.equal(row.clipped,false,JSON.stringify(row));
   assert.equal(row.center,false,JSON.stringify(row));
   if(row.mode==='FLAG_HOLD'){
    assert.ok(row.count>0&&row.allLocated&&row.unexpected===0,JSON.stringify(row));
    assert.ok(row.legendVisible&&row.legend.includes('可能')&&row.label.includes('旗幟')&&row.description.split(' ').includes('mapPreviewFlagLegend'),JSON.stringify(row));
   }else{
    assert.equal(row.count,0,JSON.stringify(row));
    assert.equal(row.legendVisible,false,JSON.stringify(row));
    assert.ok(!row.label.includes('旗幟')&&!(row.description||'').split(' ').includes('mapPreviewFlagLegend'),JSON.stringify(row));
   }
  }
  console.log('PASS game-spawn-aligned flag preview, actual battles, dynamic modes/maps, accessible legend and mobile layout');
 }finally{await browser?.close();server?.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
