import test from 'node:test';import assert from 'node:assert/strict';import {authErrorMessage,validateRegistration,isAlreadyRegistered} from '../src/auth-flow.js';
test('existing account is guided to login instead of leaking English error',()=>{
 const error=Object.assign(new Error('User already registered'),{code:'email_exists'});
 assert.match(authErrorMessage(error,'signup'),/已經註冊過/);assert.match(authErrorMessage(error,'signup'),/忘記密碼/);
 assert.equal(isAlreadyRegistered(error),true);
});
test('existing account message also accepts auth code without raw string',()=>assert.equal(isAlreadyRegistered({code:'user_already_exists',message:'unavailable'}),true));
test('bad password, unverified email and rate limits have actionable localized messages',()=>{
 assert.match(authErrorMessage({code:'invalid_credentials'}),/密碼不正確/);
 assert.match(authErrorMessage({code:'email_not_confirmed'}),/驗證/);
 assert.match(authErrorMessage({code:'over_email_send_rate_limit'}),/次數過多|頻繁/);
 assert.match(authErrorMessage({code:'signup_disabled'},'signup'),/無法註冊/);
});
test('new registration validates email, password strength and matching confirmation',()=>{
 assert.deepEqual(validateRegistration(' test@example.com ','abcdefgh','abcdefgh'),{email:'test@example.com',password:'abcdefgh'});
 assert.throws(()=>validateRegistration('invalid','abcdefgh','abcdefgh'),/電子郵件/);
 assert.throws(()=>validateRegistration('test@example.com','123456','123456'),/8 個/);
 assert.throws(()=>validateRegistration('test@example.com','abcdefgh','abcdefgh0'),/不一致/);
});
