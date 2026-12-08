import {json,isAdmin} from '../../_lib.js';
export async function onRequestGet({request,env}){
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'Review database is not connected.'},503);
 const status=new URL(request.url).searchParams.get('status');
 const where=['pending','published','rejected'].includes(status)?'WHERE status=?':'';
 const stmt=where?env.DB.prepare('SELECT id,customer_name,display_name,display_name_consent,rating,feedback,status,owner_response,created_at FROM customer_reviews '+where+' ORDER BY created_at DESC LIMIT 300').bind(status):env.DB.prepare('SELECT id,customer_name,display_name,display_name_consent,rating,feedback,status,owner_response,created_at FROM customer_reviews ORDER BY created_at DESC LIMIT 300');
 const r=await stmt.all();return json({reviews:r.results||[]});
}
export async function onRequestPatch({request,env}){
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'Review database is not connected.'},503);
 let b;try{b=await request.json()}catch{return json({error:'Invalid request.'},400)}
 const id=Number(b.id),status=String(b.status||''),response=String(b.owner_response||'').trim().slice(0,1000);
 if(!Number.isInteger(id)||id<1||!['pending','published','rejected'].includes(status))return json({error:'Choose a valid review and status.'},400);
 const r=await env.DB.prepare("UPDATE customer_reviews SET status=?,owner_response=?,moderated_at=datetime('now') WHERE id=?").bind(status,response,id).run();
 if(!r.meta?.changes)return json({error:'Review not found.'},404);
 return json({ok:true});
}

export async function onRequestDelete({request,env}){
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'Review database is not connected.'},503);
 let b;try{b=await request.json()}catch{return json({error:'Invalid request.'},400)}
 const id=Number(b.id);
 if(!Number.isInteger(id)||id<1)return json({error:'Choose a valid review.'},400);
 const r=await env.DB.prepare('DELETE FROM customer_reviews WHERE id=?').bind(id).run();
 if(!r.meta?.changes)return json({error:'Review not found.'},404);
 return json({ok:true});
}
