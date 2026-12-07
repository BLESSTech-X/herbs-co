import {json,isAdmin} from '../../../_lib.js';

const ITERATIONS=310000;
const enc=new TextEncoder();
function b64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function fromB64url(value){const s=String(value).replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
async function hashPassword(password,salt,iterations=ITERATIONS){
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  return b64url(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256));
}
async function verifyPassword(password,row){
  const actual=await hashPassword(password,fromB64url(row.password_salt),Number(row.iterations)||ITERATIONS);
  const a=fromB64url(actual),b=fromB64url(row.password_hash);if(a.length!==b.length)return false;
  let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
async function currentPasswordIsValid(password,env){
  const row=await env.DB.prepare('SELECT password_hash,password_salt,iterations FROM admin_credentials WHERE id=1').first();
  if(row)return verifyPassword(password,row);
  return Boolean(env.ADMIN_PASSWORD)&&password===env.ADMIN_PASSWORD;
}
export async function onRequestGet({request,env}){
  if(!await isAdmin(request,env))return json({error:'Sign in to the Command Centre first.'},401);
  if(!env.DB)return json({error:'The D1 database is not connected.'},503);
  try{const row=await env.DB.prepare('SELECT id FROM admin_credentials WHERE id=1').first();return json({ok:true,passwordConfigured:Boolean(row)})}
  catch{return json({error:'Apply database migration 0005 before changing the password.'},503)}
}
export async function onRequestPost({request,env}){
  if(!await isAdmin(request,env))return json({error:'Your session has expired. Sign in again.'},401);
  if(!env.DB)return json({error:'The D1 database is not connected.'},503);
  let body;try{body=await request.json()}catch{return json({error:'Invalid request.'},400)}
  const current=String(body.currentPassword||''),next=String(body.newPassword||'');
  if(Array.from(next).length!==7)return json({error:'Your new password must contain exactly 7 characters.'},400);
  if(!current)return json({error:'Enter your current password to confirm this change.'},400);
  try{
    if(!await currentPasswordIsValid(current,env))return json({error:'Current password is incorrect.'},401);
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const password_hash=await hashPassword(next,salt);
    await env.DB.prepare("INSERT INTO admin_credentials (id,password_hash,password_salt,iterations,updated_at) VALUES (1,?,?,?,datetime('now')) ON CONFLICT(id) DO UPDATE SET password_hash=excluded.password_hash,password_salt=excluded.password_salt,iterations=excluded.iterations,updated_at=datetime('now')").bind(password_hash,b64url(salt),ITERATIONS).run();
    return json({ok:true,message:'Password updated. Your next sign-in will use the new password.'});
  }catch(e){return json({error:'Could not update the password: '+String(e?.message||e)},500)}
}
