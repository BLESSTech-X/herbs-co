import {json,isAdmin} from '../../_lib.js';
export async function onRequestGet({request,env}){
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'Order database is not connected.'},503);
 const r=await env.DB.prepare("SELECT o.id,o.order_number,o.subtotal,o.delivery_fee,o.delivery_location,o.delivery_notes,o.status,o.payment_method,o.payment_reference,o.payment_status,o.delivery_status,o.tracking_reference,o.created_at,c.full_name,c.phone,c.email,(SELECT group_concat(oi.product_name||' x '||oi.quantity, ', ') FROM order_items oi WHERE oi.order_id=o.id) AS items FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 300").all();
 return json({orders:r.results||[]});
}