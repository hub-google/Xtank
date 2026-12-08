// Standalone browser acceptance, not part of the Pages publication workflow.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const {captureBattleScreenshot}=require('./battle-screenshot.cjs');
const port=process.env.XTANK_QA_PORT||'4188',url='http://127.0.0.1:'+port+'/Xtank/?qa_guest=1';

async function checkProjection(){
 const {cameraPose}=await import('../src/camera-presets.js');
 const arena={width:300,depth:300};
 for(const [x,z,aimYaw] of [[1.55,1.55,-3*Math.PI/4],[298.45,298.45,Math.PI/4],[1.55,298.45,-Math.PI/4],[298.45,1.55,3*Math.PI/4]]){
  const player={x,z,aimYaw},before=cameraPose(player,2),after=cameraPose(player,2,arena);
  assert.deepEqual(after.target,before.target);
  assert.equal(after.position.y,before.position.y);
  assert.deepEqual(cameraPose(player,4,arena),cameraPose(player,4));
  for(const axis of ['x','z'])assert.ok(after.position[axis]>=.5-1e-8&&after.position[axis]<=299.5+1e-8);
  const dx0=before.position.x-x,dz0=before.position.z-z,dx1=after.position.x-x,dz1=after.position.z-z;
  assert.ok(Math.abs(dx0*dz1-dz0*dx1)<1e-8,'corner clipping must not change the camera heading');
 }
 const center={x:150,z:150,aimYaw:-1.25};
 assert.deepEqual(cameraPose(center,2,arena),cameraPose(center,2));
}

async function run(){
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',port,'--strictPort','--base','/Xtank/'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;;i++){
   if(server.exitCode!==null)throw Error('Vite preview exited');
   try{if((await fetch(url)).ok)break;}catch{}
   if(i===59)throw Error('Preview unavailable; run npm run build:web first');
   await new Promise(r=>setTimeout(r,200));
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.XTANK_CHROMIUM_EXECUTABLE||undefined,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage']});
  fs.mkdirSync('camera-results',{recursive:true});
  const snapshot=page=>page.evaluate(()=>{
   const d=window.xtankDiagnostics(),p=d.match.tanks[0];
   return {tank:[p.x,p.z],camera:d.camera,aim:d.view.yaw,view:d.view.mode,paused:d.paused,map:d.match.mapId};
  });
  for(const map of ['desk','chess','circuit']){
   const page=await browser.newPage({viewport:{width:1366,height:768}});
   try{
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.selectOption('#graphicsQuality','low');
    await page.selectOption('#roomCapacity','2');await page.selectOption('#mapSelect',map);await page.selectOption('#tankSelect','R');
    await page.locator('#startButton').click();
    await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.4,null,{timeout:65000});
    const initial=await snapshot(page);assert.equal(initial.view,3);
    await page.keyboard.press('c');
    await page.waitForFunction(()=>window.xtankDiagnostics().view.mode===4);
    await page.keyboard.press('c');
    await page.waitForFunction(()=>window.xtankDiagnostics().view.mode===2);
    await page.keyboard.down('s');
    try{await page.waitForFunction(()=>window.xtankDiagnostics().match.tanks[0].x<2,null,{timeout:35000});}
    finally{await page.keyboard.up('s');}
    await page.waitForFunction(()=>window.xtankDiagnostics().camera[1]>21.8,null,{timeout:30000});
    await page.waitForTimeout(430);
    const edge=await snapshot(page);
    await captureBattleScreenshot(page,{path:'camera-results/'+map+'-overhead-edge.png'});
    console.log('OVERHEAD',JSON.stringify(edge));
    assert.equal(edge.map,map);assert.equal(edge.view,2);assert.ok(edge.tank[0]>=1.5&&edge.tank[0]<2.1);
    assert.ok(edge.camera[0]>=.5&&edge.camera[0]<2.2,'overhead camera left the arena at the west wall');
    assert.equal(edge.aim,initial.aim);
    await page.keyboard.press('c');
    await page.waitForFunction(()=>window.xtankDiagnostics().view.mode===3);
    await page.keyboard.press('c');
    await page.waitForFunction(()=>{const d=window.xtankDiagnostics();return d.view.mode===4&&d.camera[1]<1.3;});
    const near=await snapshot(page);
    await captureBattleScreenshot(page,{path:'camera-results/'+map+'-near-edge.png'});
    assert.equal(near.aim,initial.aim);
    assert.ok(Math.hypot(near.camera[0]-near.tank[0],near.camera[2]-near.tank[1])<.31);
    await page.keyboard.down('w');
    try{await page.waitForFunction(()=>window.xtankDiagnostics().match.tanks[0].x>4,null,{timeout:15000});}
    finally{await page.keyboard.up('w');}
    console.log('PASS',map,'overhead and close views, unchanged aim and movement');
   }finally{await page.close();}
  }
  await checkProjection();
  console.log('PASS edge and corner projection math, unchanged interior and close camera');
 }finally{if(browser)await browser.close();server.kill('SIGTERM');}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
