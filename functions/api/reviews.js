import {json} from '../_lib.js';
async function digest(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function onRequestGet({env}){
 if(!env.DB)return json({error:'Reviews are not available yet.'},503);
 try{
  const rows=await env.DB.prepare("SELECT id,CASE WHEN display_name_consent=1 THEN display_name ELSE 'Customer' END AS display_name,rating,feedback,created_at FROM customer_reviews WHERE status IN ('published','pending') ORDER BY created_at DESC LIMIT 40").all();
  const stats=await env.DB.prepare("SELECT COUNT(*) AS count,COALESCE(AVG(rating),0) AS average FROM customer_reviews WHERE status IN ('published','pending')").first();
  return json({reviews:rows.results||[],count:Number(stats?.count||0),average:Number(stats?.average||0)},200,{'cache-control':'public, max-age=60'});
 }catch(e){return json({error:'Could not load customer reviews.'},500)}
}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({error:'Reviews are not available yet.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Please complete the review form.'},400)}
 const name=String(body.customer_name||'').trim().slice(0,100),feedback=String(body.feedback||'').trim().slice(0,1200),rating=Number(body.rating);
 if(!name||feedback.length<8||!Number.isInteger(rating)||rating<1||rating>5)return json({error:'Enter your name, choose a star rating and write a little more feedback.'},400);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown',ipHash=await digest(ip+'|'+(new URL(request.url).hostname));
 try{
  const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM customer_reviews WHERE ip_hash=? AND created_at>=datetime('now','-1 hour')").bind(ipHash).first();
  if(Number(recent?.n||0)>=3)return json({error:'Please wait before submitting another review.'},429);
  await env.DB.prepare("INSERT INTO customer_reviews(customer_name,display_name,display_name_consent,rating,feedback,ip_hash,status) VALUES(?,?,?,?,?,?, 'published')").bind(name,body.display_name_consent?name:'',body.display_name_consent?1:0,rating,feedback,ipHash).run();
  return json({ok:true,message:'Your review is now live on HBWellness.'},201);
 }catch(e){return json({error:'Could not submit your review. Please try again later.'},500)}
}
