'use strict';
const assert=require('node:assert/strict');
const BASE='https://fanffwnhkxpfhttylntw.supabase.co';
const UID='00000000-0000-4000-8000-000000000001';
const session={access_token:'qa-test-access',refresh_token:'qa-test-refresh',expires_in:3600,user:{id:UID,is_anonymous:false}};
async function verifyAuthFlows(browser,url){
 const modes=['duplicate','weak-client','mismatch','signup-success','signup-pending','invalid-login','recovery','rate-limit'];
 for(const mode of modes){
  const context=await browser.newContext({viewport:{width:1200,height:820}}),page=await context.newPage();
  let signupCalls=0,recoveryCalls=0;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(BASE+'/**',async route=>{
   const req=route.request(),path=new URL(req.url()).pathname;
   const body=(()=>{try{return JSON.parse(req.postData()||'{}')}catch{return {}}})();
   let status=200,json={};
   if(path==='/auth/v1/signup'){
    signupCalls++;
    if(mode==='duplicate'){status=422;json={code:'email_exists',message:'User already registered'};}
    else if(mode==='rate-limit'){status=429;json={code:'over_email_send_rate_limit',message:'Too many requests'};}
    else if(mode==='signup-pending'){json={user:{id:UID,identities:[{provider:'email'}]},session:null};}
    else json=session;
   }else if(path==='/auth/v1/token'){
    if(mode==='invalid-login'){status=400;json={code:'invalid_credentials',message:'Invalid login credentials'};}
    else json=session;
   }else if(path==='/auth/v1/recover'){recoveryCalls++;json={};}
   else if(path.endsWith('/xtank_player_api')){
    switch(body.p_action){
     case 'dashboard':json={profile:{player_id:UID,display_name:'QA'},
      progress:{level:1,total_xp:0,unspent_points:1},wallet:[],inventory:[],
      stats:{matches_played:0,wins:0,kills:0},tanks:[],upgrades:[],loadouts:[],settings:{master_volume:.7,keybindings:{a:'KeyA'},graphics_quality:'low'}};break;
     case 'catalog':json={weapons:[],items:[],offers:[]};break;
     default:json={ok:true};
    }
   }else if(path.endsWith('/xtank_vehicle_api'))json={vehicles:[],points:1};
   else if(path.endsWith('/xtank_admin_api')){status=403;json={message:'forbidden'};}
   else json={ok:true};
   await route.fulfill({status,json,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
  });
  try{
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#xtankAuthForm').waitFor({state:'visible',timeout:20000});
   if(mode==='recovery'||mode==='invalid-login'){
    await page.locator('[name=email]').first().fill('qa@example.test');
    if(mode==='recovery'){
     await page.locator('#xtankRecoverPassword').click();
     await page.locator('#xtankAccountStatus').getByText(/密碼重設郵件/).waitFor({timeout:10000});
     assert.equal(recoveryCalls,1);
    }else{
     await page.locator('#xtankAuthForm [name=password]').fill('incorrect');
     await page.locator('#xtankAuthSubmit').click();
     await page.locator('#xtankAccountStatus').getByText(/電子郵件或密碼不正確/).waitFor({timeout:10000});
    }
   }else{
    await page.locator('#xtankAuthModeSignup').click();
    assert.equal(await page.locator('#xtankAuthTitle').textContent(),'建立帳號');
    assert.equal(await page.locator('#xtankAuthForm [name=confirmation]').isVisible(),true);
    await page.locator('#xtankAuthForm [name=email]').fill('qa@example.test');
    await page.locator('#xtankAuthForm [name=password]').fill(mode==='weak-client'?'12345678':'some-valid-pass');
    await page.locator('#xtankAuthForm [name=confirmation]').fill(mode==='mismatch'?'mismatch-pass':'some-valid-pass');
    if(mode==='weak-client'){
     await page.locator('#xtankAuthForm [name=password]').fill('1234567');
     // Browser minlength blocks a request (and never creates an account).
     await page.locator('#xtankAuthSubmit').click();
     assert.equal(signupCalls,0);
     assert.equal(await page.locator('#xtankAuthForm [name=password]').evaluate(e=>e.validity.tooShort),true);
    }else{
     await page.locator('#xtankAuthSubmit').click();
     if(mode==='mismatch'){
      await page.locator('#xtankAccountStatus').getByText(/兩次輸入的密碼不一致/).waitFor({timeout:10000});assert.equal(signupCalls,0);
     }else if(mode==='duplicate'){
      await page.locator('#xtankAccountStatus').getByText(/已經註冊過/).waitFor({timeout:15000});
      assert.equal(await page.locator('#xtankAuthModeLogin').getAttribute('aria-selected'),'true');
      assert.equal(await page.locator('#xtankAuthForm [name=email]').inputValue(),'qa@example.test');
      assert.equal(signupCalls,1);
      await page.screenshot({path:'test-results/auth-existing-account.png'});
      await page.locator('#xtankAuthForm [name=password]').fill('already-existing-pass');
      await page.locator('#xtankAuthSubmit').click();
      await page.locator('#vehicleCreate').waitFor({timeout:20000});
     }else if(mode==='signup-pending'){
      await page.locator('#xtankAccountStatus').getByText(/驗證信/).waitFor({timeout:10000});
      assert.equal(await page.locator('#xtankAuthModeLogin').getAttribute('aria-selected'),'true');
     }else if(mode==='rate-limit'){
      await page.locator('#xtankAccountStatus').getByText(/嘗試次數過多/).waitFor({timeout:10000});
     }else if(mode==='signup-success'){
      await page.locator('#vehicleCreate').waitFor({timeout:20000});
      assert.equal(signupCalls,1);
      await page.screenshot({path:'test-results/auth-new-account.png'});
     }
    }
   }
   assert.deepEqual(errors,[],mode+' browser console errors');
   console.log('PASS AUTH-'+mode.toUpperCase());
  }catch(error){
   await page.screenshot({path:'test-results/auth-failed-'+mode+'.png'}).catch(()=>{});
   console.error('AUTH_FAILED',mode,await page.evaluate(()=>({status:document.querySelector('#xtankAccountStatus')?.textContent,screen:document.querySelector('#xtankAccountOverlay')?.dataset.screen,form:!!document.querySelector('#xtankAuthForm')})).catch(()=>({})),errors);
   throw error;
  }finally{await context.close();}
 }
}
module.exports={verifyAuthFlows};
