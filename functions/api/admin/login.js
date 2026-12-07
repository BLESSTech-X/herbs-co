import {json,sign} from '../../_lib.js';

const enc=new TextEncoder();
function b64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function fromB64url(value){const s=String(value).replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
async function verifyPassword(password,row){
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromB64url(row.password_salt),iterations:Number(row.iterations)||310000},key,256);
  const actual=new Uint8Array(bits),expected=fromB64url(row.password_hash);
  if(actual.length!==expected.length)return false;
  let diff=0;for(let i=0;i<actual.length;i++)diff|=actual[i]^expected[i];
  return diff===0;
}
export async function onRequestPost({request,env}){
  if(!env.SESSION_SECRET)return json({error:'Admin sessions are not configured.'},503);
  let body;try{body=await request.json()}catch{return json({error:'Invalid request.'},400)}
  const password=String(body.password||'');
  let valid=false;
  if(env.DB){
    try{
      const row=await env.DB.prepare('SELECT password_hash,password_salt,iterations FROM admin_credentials WHERE id=1').first();
      if(row)valid=await verifyPassword(password,row);
      else valid=Boolean(env.ADMIN_PASSWORD)&&password===env.ADMIN_PASSWORD;
    }catch{return json({error:'The password security database is not ready. Apply migration 0005 first.'},503)}
  }else{
    valid=Boolean(env.ADMIN_PASSWORD)&&password===env.ADMIN_PASSWORD;
  }
  if(!valid)return json({error:'Incorrect password.'},401);
  const payload=b64url(enc.encode(JSON.stringify({exp:Date.now()+8*60*60*1000})));
  const sig=await sign(payload,env.SESSION_SECRET);
  return json({ok:true},200,{'Set-Cookie':'hbw_admin='+payload+'.'+sig+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800'});
}
export async function onRequestDelete(){return json({ok:true},200,{'Set-Cookie':'hbw_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'})}
