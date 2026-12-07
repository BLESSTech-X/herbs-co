import {json,isAdmin} from '../../../_lib.js';
export async function onRequestPatch({request,env,params}) {
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'Order database is not connected.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Invalid update.'},400)}
 const id=Number(params.id);if(!Number.isInteger(id)||id<=0)return json({error:'Invalid order.'},400);
 const sets=[],values=[];
 if(body.status!==undefined){const a=['pending','confirmed','processing','completed','cancelled'];if(!a.includes(body.status))return json({error:'Invalid order status.'},400);sets.push('status=?');values.push(body.status)}
 if(body.payment_status!==undefined){const a=['unpaid','pending_verification','paid','refunded'];if(!a.includes(body.payment_status))return json({error:'Invalid payment status.'},400);sets.push('payment_status=?');values.push(body.payment_status);if(body.payment_status==='paid')sets.push("payment_confirmed_at=datetime('now')");else if(body.payment_status!=='paid')sets.push('payment_confirmed_at=NULL')}
 if(body.delivery_status!==undefined){const a=['not_scheduled','awaiting_dispatch','dispatched','delivered','failed'];if(!a.includes(body.delivery_status))return json({error:'Invalid delivery status.'},400);sets.push('delivery_status=?');values.push(body.delivery_status)}
 if(body.delivery_fee!==undefined){if(body.delivery_fee===null||body.delivery_fee===''){sets.push('delivery_fee=NULL')}else{const fee=Number(body.delivery_fee);if(!Number.isFinite(fee)||fee<0||fee>100000)return json({error:'Enter a valid delivery charge.'},400);sets.push('delivery_fee=?');values.push(Math.round(fee*100)/100)}}
 if(body.tracking_reference!==undefined){sets.push('tracking_reference=?');values.push(String(body.tracking_reference||'').trim().slice(0,120))}
 if(!sets.length)return json({error:'No valid changes supplied.'},400);
 sets.push("updated_at=datetime('now')");values.push(id);
 const result=await env.DB.prepare('UPDATE orders SET '+sets.join(',')+' WHERE id=?').bind(...values).run();
 if(!result.meta?.changes)return json({error:'Order not found.'},404);
 return json({ok:true});
}