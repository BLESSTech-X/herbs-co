import {json,clean} from '../_lib.js';
const digits=value=>String(value||'').replace(/\D/g,'');
export async function onRequestPost({request,env}) {
 if(!env.DB)return json({error:'Order tracking is temporarily unavailable.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Enter your order number and phone number.'},400)}
 const orderNumber=clean(body.orderNumber,60).toUpperCase(),phone=digits(body.phone);
 if(!orderNumber||phone.length<7)return json({error:'Enter your order number and the phone number used at checkout.'},400);
 try{
  const order=await env.DB.prepare("SELECT o.id,o.order_number,o.subtotal,o.delivery_fee,o.delivery_location,o.status,o.payment_method,o.payment_status,o.delivery_status,o.tracking_reference,o.created_at,c.phone,(SELECT group_concat(oi.product_name||' x '||oi.quantity, ', ') FROM order_items oi WHERE oi.order_id=o.id) AS items FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.order_number=?").bind(orderNumber).first();
  if(!order||digits(order.phone)!==phone)return json({error:'We could not find an order matching those details. Check them and try again.'},404);
  return json({order:{orderNumber:order.order_number,items:order.items||'',subtotal:Number(order.subtotal||0),deliveryFee:order.delivery_fee===null?null:Number(order.delivery_fee),total:order.delivery_fee===null?null:Number(order.subtotal||0)+Number(order.delivery_fee||0),location:order.delivery_location,status:order.status,paymentMethod:order.payment_method,paymentStatus:order.payment_status,deliveryStatus:order.delivery_status,trackingReference:order.tracking_reference,createdAt:order.created_at}});
 }catch{return json({error:'Could not retrieve your order right now.'},500)}
}