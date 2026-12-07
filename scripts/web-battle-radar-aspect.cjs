'use strict';
// Exercise the live HUD, not a drawing fixture. Inspect final composited pixels
// so CSS stretching after the canvas draw is covered as well.
const {spawn}=require('node:child_process'), {chromium}=require('playwright'),assert=require('node:assert/strict');
const port=process.env.XTANK_QA_PORT||'4293',url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';
(async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=60)throw Error('Build web app before running QA');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  const cases=[['desk',1366,768,56.25,150],['chess',1920,1080,87.5,103.125],['circuit',390,844,62.5,215.625]];
  for(const [map,width,height,x,z] of cases){
   const p=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.selectOption('#graphicsQuality','low');await p.selectOption('#mapSelect',map);
   await p.locator('#startButton').click();
   await p.waitForFunction(id=>window.xtankDiagnostics()?.match?.mapId===id&&window.xtankDiagnostics().match.tick>.2,map);
   const target=p.locator('#minimap');
   // A real rendered screenshot includes frame CSS and any obscuring HUD.
   const png=(await target.screenshot({timeout:45000})).toString('base64');
   const metrics=await p.evaluate(async({png,x,z})=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
    const {data}=ctx.getImageData(0,0,c.width,c.height);
    const near=(px,py,r,g,b,t=3)=>{const i=4*(py*c.width+px);return Math.abs(data[i]-r)<=t&&Math.abs(data[i+1]-g)<=t&&Math.abs(data[i+2]-b)<=t;};
    let l=c.width,r=-1,t=c.height,b=-1,legend=0;
    for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
     if(near(i,j,16,41,59)){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j);}
     if(near(i,j,11,28,43))legend++;
    }
    const w=r-l+1,h=b-t+1,cx=Math.round(l+x*w/300),cy=Math.round(t+z*h/300);
    const solid=(dx,dy)=>{let n=0;while(n<25&&near(cx+dx*(n+1),cy+dy*(n+1),82,96,120,8))n++;return n;};
    return {screen:[c.width,c.height],field:[w,h],disk:[1+solid(-1,0)+solid(1,0),1+solid(0,-1)+solid(0,1)],obstacle:near(cx,cy,82,96,120,8),legend};
   },{png,x,z});
   console.log(map,width,JSON.stringify(metrics));
   assert.ok(metrics.field[0]>=45&&Math.abs(metrics.field[0]-metrics.field[1])<=2,'square arena in final screenshot');
   assert.ok(metrics.obstacle&&Math.min(...metrics.disk)>=2&&Math.abs(metrics.disk[0]-metrics.disk[1])<=2,'round obstacle at the correct projected coordinate');
   assert.ok(metrics.legend>=50,'legend remains outside the field');assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
