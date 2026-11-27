// Recovery credentials are accepted only from an explicit Supabase recovery
// callback. They stay in memory until password submission, never in storage.
export function parseRecoveryCallback(hash){
 const p=new URLSearchParams(String(hash||'').replace(/^#/,''));
 if(p.get('type')!=='recovery')return null;
 if(p.get('error')||p.get('error_code'))return {error:'密碼重設連結無效或已過期，請重新寄送。'};
 const token=p.get('access_token');
 if(!token||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))return {error:'密碼重設連結缺少有效驗證資料。'};
 return {token};
}
export function validateRecoveryPasswords(password,confirmation){
 if(typeof password!=='string'||password.length<8)throw Error('新密碼至少 8 字');
 if(password!==confirmation)throw Error('兩次輸入的密碼不一致');
 return password;
}
