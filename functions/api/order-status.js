import {json,clean} from '../_lib.js';
const digits=value=>String(value||'').replace(/\\D/g,'');
export async function onRequestPost({request,env}) {
 if(!env.DB)return json({error:'Order tracking is temporarily unavailable. Please contact HBWellness.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Enter the phone number you used when placing your order.'},400)}
 const phone=digits(body.phone);
 if(phone.length<7||phone.length>15)return json({error:'Enter a valid phone number, including the country code if applicable.'},400);
 try{
  const result=await env.DB.prepare("SELECT o.order_number,o.status,o.payment_status,o.delivery_status,o.created_at,(SELECT group_concat(oi.product_name||' × '||oi.quantity, ', ') FROM order_items oi WHERE oi.order_id=o.id) AS items,c.phone FROM orders o JOIN customers c ON c.id=o.customer_id WHERE replace(replace(replace(replace(replace(replace(c.phone,'+',''),' ',''),'-',''),'(',''),')',''),'.','')=? ORDER BY o.created_at DESC LIMIT 20").bind(phone).all();
  const orders=(result.results||[]).map(o=>({orderNumber:o.order_number,items:o.items||'Order details unavailable',status:o.status||'pending',paymentStatus:o.payment_status||'unpaid',deliveryStatus:o.delivery_status||'not_scheduled',createdAt:o.created_at}));
  if(!orders.length)return json({error:'We could not find any orders for that phone number. Check the number you used at checkout, including the country code.'},404);
  return json({orders});
 }catch{return json({error:'Could not retrieve your orders right now. Please try again shortly.'},500)}
}