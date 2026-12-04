'use strict';
// Standalone actual browser pixel check, not part of publication.
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const port=process.env.XTANK_QA_PORT||'4227';
const url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

(async()=>{
 let browser,server;
 try{
  server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
  for(let n=0;;n++){try{if((await fetch(url)).ok)break;}catch{}if(n===60)throw Error('Build the web app before running this check');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const rows=[];
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
   const page=await browser.newPage({viewport,isMobile:viewport.width===390,hasTouch:viewport.width===390,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url,{waitUntil:'domcontentloaded'});
   for(const [id,worldX,worldZ,color] of [
    ['desk',56.25,150,[41,61,80]],['chess',87.5,103.125,[41,61,80]],['circuit',62.5,215.625,[116,212,187]]
   ]){
    await page.selectOption('#mapSelect',id);
    const canvas=page.locator('#mapPreview');
    await canvas.scrollIntoViewIfNeeded();
    const info=await canvas.evaluate((canvas,{worldX,worldZ,color,id})=>{
     const {width:w,height:h}=canvas;
     const {data}=canvas.getContext('2d').getImageData(0,0,w,h);
     const rgb=(x,y)=>Array.from(data.slice(4*(y*w+x),4*(y*w+x)+3)).join(',');
     const at=(x,y)=>rgb(x,y)===color.join(',');
     // Match actual painted background edges (the letterbox may be zero).
     const matte='24,45,69'; // #182d45
     let x0=0,x1=w-1,y0=0,y1=h-1;
     while(x0<x1&&rgb(x0,2)===matte)x0++;
     while(x1>x0&&rgb(x1,2)===matte)x1--;
     while(y0<y1&&rgb(w>>1,y0)===matte)y0++;
     while(y1>y0&&rgb(w>>1,y1)===matte)y1--;
     const extent=[x1-x0+1,y1-y0+1];
     const x=Math.floor(x0+worldX*extent[0]/300),y=Math.floor(y0+worldZ*extent[1]/300);
     if(!at(x,y))throw Error('Missing expected obstacle pixel at '+x+','+y);
     const axis=(dx,dy)=>{let i=1;while(x+i*dx>=x0&&x+i*dx<=x1&&y+i*dy>=y0&&y+i*dy<=y1&&at(x+i*dx,y+i*dy))i++;return i-1;};
     const disk=[1+axis(-1,0)+axis(1,0),1+axis(0,-1)+axis(0,1)];
     const chess=[];
     if(id==='chess'){
      const shade=(x,y)=>{const i=4*(y*w+x);const r=data[i],b=data[i+2];return r>b;};
      // First unobstructed corner tile; sample at quarter stride.
      const step=(dx,dy)=>{const a=x0+5,b=y0+5,s=shade(a,b);let i=1;while(i<40&&shade(a+i*dx,b+i*dy)===s)i++;return i+5;};
      chess.push(step(1,0),step(0,1));
     }
     const box=canvas.getBoundingClientRect();
     return {extent,disk,chess,width:box.width,height:box.height,left:box.left,right:box.right,title:document.getElementById('mapPreviewTitle').textContent};
    },{worldX,worldZ,color,id});
    rows.push({screen:viewport.width,id,...info});
    if(process.env.XTANK_MAP_EVIDENCE)await canvas.screenshot({path:process.env.XTANK_MAP_EVIDENCE+'-'+viewport.width+'-'+id+'.png'});
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log(JSON.stringify(rows));
  for(const row of rows){
   assert.ok(row.left>=0&&row.right<=row.screen,JSON.stringify(row));
   assert.ok(row.width>=150&&row.height>=120&&row.title,JSON.stringify(row));
   assert.equal(row.extent[0],row.extent[1],'square arena must be shown at actual aspect '+JSON.stringify(row));
   assert.ok(Math.abs(row.disk[0]-row.disk[1])<=1,'circular cover is not stretched '+JSON.stringify(row));
   if(row.chess.length)assert.ok(Math.abs(row.chess[0]-row.chess[1])<=1,'chess tiles must remain square '+JSON.stringify(row));
  }
  console.log('PASS three actual map previews at desktop and 390px, real round obstacles and undistorted chess tiles');
 }finally{await browser?.close();server?.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
