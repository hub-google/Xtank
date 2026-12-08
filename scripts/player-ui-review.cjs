const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base','/Xtank/'],{stdio:'ignore'});
const url='http://127.0.0.1:4173/Xtank/';
fs.mkdirSync('ui-review',{recursive:true});
const proposal=`
#startMenu .lobby-body{grid-template-columns:170px minmax(0,1fr)!important}
#startMenu .lobby-right{grid-column:1/-1;border-top:1px solid #535a60;border-left:0;padding:10px 24px;display:flex;align-items:center;gap:20px}
#startMenu .lobby-selected{display:flex;align-items:center;gap:12px;padding:0;border:0}
#startMenu .lobby-chat-details{margin:0}
#startMenu .lobby-center{padding:12px 22px}
#startMenu .lobby-heading{gap:8px}
#startMenu .lobby-heading h1{font-size:24px;margin:0}
#startMenu .lobby-heading p{margin:3px 0}
#startMenu .lobby-modes-title{margin:4px 0}
#startMenu .lobby-mode-card{padding:10px!important;min-height:0!important}
#startMenu .lobby-mode-card p{margin:4px 0!important}
#startMenu .lobby-quick{grid-template-columns:minmax(160px,1fr) minmax(260px,1.4fr);align-items:start;gap:12px}
#startMenu .lobby-quick-pickers{display:grid;grid-column:1;grid-row:1;gap:9px}
#startMenu .lobby-quick .map-preview{grid-column:2;grid-row:1/3;padding:8px!important}
#startMenu .lobby-quick .map-preview canvas{max-width:400px}
#startMenu .lobby-quick-actions{grid-column:1;grid-row:2;display:grid}
#startMenu .lobby-quick-actions button{min-height:50px}
#startMenu .lobby-rooms{margin:8px 0}
#hud .score{top:12px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;font-size:16px!important;max-width:70vw}
#hud .score-details{font-size:13px!important}
#hud .classic-hud-meter-title{font-size:15px!important}
#hud .classic-hud-name{font-size:13px!important;color:#fff!important}
#hud .classic-weapon-console .slot{font-size:14px!important;line-height:1.25;min-height:25px}
#hud .classic-weapon-console .slot small{font-size:12px!important}
#hud .classic-weapon-console .weapon-name{font-size:14px!important}
#hud .classic-bank-title{font-size:14px!important}
#hud .stats .status{font-size:14px!important}
#hud #hudAbilityButton{font-size:15px!important;min-height:36px}
`;
fs.writeFileSync('ui-review/proposed.css',proposal);
(async()=>{let browser,page;const errors=[];try{
for(let n=0;n<60;n++){try{if((await fetch(url)).ok)break}catch{}if(n===59)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,250));}
browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-webgl']});
page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
page.on('pageerror',e=>errors.push(e.message));
await page.goto(url,{waitUntil:'domcontentloaded'});
await page.locator('#xtankGuestContinue').waitFor({state:'visible',timeout:30000});
await page.screenshot({path:'ui-review/01-login.png'});
await page.locator('#xtankGuestContinue').click();
await page.locator('.lobby-heading').waitFor({state:'visible'});
await page.screenshot({path:'ui-review/02-lobby-before.png'});
await page.addStyleTag({content:proposal});
await page.screenshot({path:'ui-review/03-lobby-proposal.png'});
await page.locator('#mapSelect').selectOption('desk');
await page.locator('#lobbyQuickStart').click();
await page.locator('#hud').waitFor({state:'visible',timeout:40000});
await page.waitForFunction(()=>window.xtankDiagnostics()?.match?.tick>.35,null,{timeout:40000});
await page.keyboard.press('Escape');
await page.locator('#pauseBadge').waitFor({state:'visible'});
// Freeze the genuine game canvas, temporarily hide only the pause overlay for matched HUD captures.
await page.evaluate(()=>{document.querySelector('#pauseBadge').style.visibility='hidden';});
await page.evaluate(()=>{document.querySelector('style[data-review]')?.remove()});
const style=await page.addStyleTag({content:proposal});
await page.screenshot({path:'ui-review/05-battle-proposal.png'});
await style.evaluate(e=>e.remove());
// Remove the earlier injected proposal too, preserving the actual paused scene.
await page.evaluate(css=>{for(const el of document.querySelectorAll('style'))if(el.textContent===css)el.remove()},proposal);
await page.screenshot({path:'ui-review/04-battle-before.png'});
fs.writeFileSync('ui-review/results.json',JSON.stringify({errors,version:await page.evaluate(async()=>await (await fetch('./version.txt')).text()),sameScene:true},null,2));
assert.deepEqual(errors,[]);
}catch(e){console.error(e);if(page)await page.screenshot({path:'ui-review/failure.png'}).catch(()=>{});process.exitCode=1}
finally{if(browser)await browser.close();server.kill('SIGTERM')}})();
