import {json} from '../_lib.js';
const digits=value=>String(value||'').replace(/\D/g,'');
const phoneVariants=value=>{const d=digits(value);if(d.length<7||d.length>15)return [];const local=d.startsWith('260')?d.slice(3):d.startsWith('0')?d.slice(1):d;const values=new Set([d]);if(local.length===9){values.add(local);values.add('0'+local);values.add('260'+local);values.add('00260'+local)}return [...values]};
export async function onRequestPost({request,env}) {
 if(!env.DB)return json({error:'Order tracking is temporarily unavailable. Please contact HBWellness.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Enter the phone number you used when placing your order.'},400)}
 const phones=phoneVariants(body.phone);
 if(!phones.length)return json({error:'Enter a valid phone number, including the country code if applicable.'},400);
 try{
  let catalogue={products:[]};
  try{const asset=await env.ASSETS.fetch(new URL('/content/products.json',request.url));if(asset.ok)catalogue=await asset.json()}catch{}
  const normalizeName=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const imageByName=new Map((Array.isArray(catalogue.products)?catalogue.products:[]).filter(p=>p&&p.name).map(p=>[normalizeName(p.name),(p.image||p.gallery_images?.[0])?new URL(p.image||p.gallery_images[0],new URL(request.url).origin).href:'']));
  const phoneExpr="replace(replace(replace(replace(replace(replace(replace(replace(c.phone,'+',''),' ',''),'-',''),'(',''),')',''),'.',''),'/',''),'\\\\','')";
  const placeholders=phones.map(()=>'?').join(',');
  const result=await env.DB.prepare(`SELECT o.id,o.order_number,o.status,o.payment_status,o.delivery_status,o.created_at,c.phone FROM orders o JOIN customers c ON c.id=o.customer_id WHERE ${phoneExpr} IN (${placeholders}) ORDER BY o.created_at DESC LIMIT 20`).bind(...phones).all();
  const orders=[];
  for(const o of result.results||[]){
   const itemResult=await env.DB.prepare('SELECT product_name,quantity FROM order_items WHERE order_id=? ORDER BY id').bind(o.id).all();
   const items=(itemResult.results||[]).map(item=>({name:item.product_name||'Product',quantity:Number(item.quantity)||1,image:imageByName.get(normalizeName(item.product_name))||''}));
   orders.push({orderNumber:o.order_number,items,status:o.status||'pending',paymentStatus:o.payment_status||'unpaid',deliveryStatus:o.delivery_status||'not_scheduled',createdAt:o.created_at});
  }
  if(!orders.length)return json({error:'We could not find any orders for that phone number. Check the number you used at checkout, including the country code.'},404);
  return json({orders});
 }catch{return json({error:'Could not retrieve your orders right now. Please try again shortly.'},500)}
}