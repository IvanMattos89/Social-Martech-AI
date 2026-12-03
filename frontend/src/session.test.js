import test from 'node:test';
import assert from 'node:assert/strict';
import {Session} from './session.js';
const value={access_token:'old',refresh_token:'refresh',expires_at:30};
test('refresh is shared by concurrent calls',async()=>{
 let calls=0;const s=new Session(async()=>{calls++;return {...value,access_token:'new',expires_at:500}},()=>{},()=>{},()=>0);
 try{s.set(value);assert.deepEqual(await Promise.all([s.token(),s.token()]),['new','new']);assert.equal(calls,1);}finally{s.clear();}
});
test('refresh completing after logout never restores a session',async()=>{
 let resolve;const changes=[];const s=new Session(()=>new Promise(r=>resolve=r),t=>changes.push(t),()=>{},()=>0);
 s.set(value);const pending=s.token();s.clear();resolve({...value,access_token:'new',expires_at:500});
 await assert.rejects(pending,/Sessão encerrada/);assert.equal(s.value,null);assert.deepEqual(changes,['old']);
});
test('refresh failure clears credentials and asks for sign in once',async()=>{
 let expired=0;const s=new Session(async()=>{throw Error('revoked')},()=>{},()=>expired++,()=>0);s.set(value);
 await assert.rejects(s.token(),/revoked/);assert.equal(s.value,null);assert.equal(expired,1);
});
test('valid token needs no refresh',async()=>{
 const s=new Session(()=>assert.fail('refresh unnecessary'),()=>{},()=>{},()=>0);
 try{s.set({...value,expires_at:500});assert.equal(await s.token(),'old');}finally{s.clear();}
});
