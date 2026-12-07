import {json,isAdmin} from '../../_lib.js';
export async function onRequestGet({request,env}){
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'The order database is not connected. Add the D1 binding named DB in Cloudflare Pages.'},503);
 try{
  const [orders,customers,revenue,pending,recent,unpaid,delivered]=await Promise.all([
   env.DB.prepare('SELECT COUNT(*) AS total FROM orders').first(),
   env.DB.prepare('SELECT COUNT(*) AS total FROM customers').first(),
   env.DB.prepare("SELECT COALESCE(SUM(subtotal+COALESCE(delivery_fee,0)),0) AS total FROM orders WHERE status!='cancelled' AND payment_status='paid'").first(),
   env.DB.prepare("SELECT COUNT(*) AS total FROM orders WHERE status IN ('pending','confirmed','processing')").first(),
   env.DB.prepare("SELECT o.id,o.order_number,o.subtotal,o.delivery_fee,o.status,o.payment_status,o.created_at,c.full_name,c.phone,(SELECT group_concat(oi.product_name||' x '||oi.quantity, ', ') FROM order_items oi WHERE oi.order_id=o.id) AS items FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 8").all(),
   env.DB.prepare("SELECT COUNT(*) AS total FROM orders WHERE payment_status IN ('unpaid','pending_verification') AND status!='cancelled'").first(),
   env.DB.prepare("SELECT COUNT(*) AS total FROM orders WHERE delivery_status='delivered'").first()
  ]);
  return json({metrics:{orders:Number(orders?.total||0),customers:Number(customers?.total||0),revenue:Number(revenue?.total||0),pending:Number(pending?.total||0),unpaid:Number(unpaid?.total||0),delivered:Number(delivered?.total||0)},recent:recent.results||[]});
 }catch(e){return json({error:'Could not load command centre overview: '+String(e?.message||e)},500)}
}