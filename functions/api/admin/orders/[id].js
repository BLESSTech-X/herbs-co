import {json,isAdmin} from '../../../_lib.js';
export async function onRequestPatch({request,env,params}) {
  if(!await isAdmin(request,env)) return json({error:'Sign in required.'},401);
  if(!env.DB) return json({error:'Order database is not connected.'},503);
  let body; try { body=await request.json(); } catch { return json({error:'Invalid status.'},400); }
  const allowed=['pending','confirmed','processing','completed','cancelled'];
  if(!allowed.includes(body.status)) return json({error:'Invalid order status.'},400);
  const result=await env.DB.prepare("UPDATE orders SET status=?,updated_at=datetime('now') WHERE id=?").bind(body.status,Number(params.id)).run();
  if(!result.meta?.changes) return json({error:'Order not found.'},404);
  return json({ok:true});
}