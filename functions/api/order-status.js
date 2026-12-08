import {json} from '../_lib.js';
const digits=value=>String(value||'').replace(/[^0-9]/g,'');
const localPhone=value=>{
 let d=digits(value);
 if(d.startsWith('00260'))d=d.slice(5);
 else if(d.startsWith('260'))d=d.slice(3);
 else if(d.startsWith('0'))d=d.slice(1);
 if(d.length>9)d=d.slice(-9);
 return d;
};
const sqlPhone="replace(replace(replace(replace(replace(replace(replace(replace(c.phone,'+',''),' ',''),'-',''),'(',''),')',''),'.',''),'/',''),char(9),'')";
export async function onRequestPost({request,env}) {
 if(!env.DB)return json({error:'Order tracking is temporarily unavailable. Please contact HBWellness.'},503);
 let body;try{body=await request.json()}catch{return json({error:'Enter the phone number you used when placing your order.'},400)}
 const phone=localPhone(body.phone);
 if(phone.length<7||phone.length>9)return json({error:'Enter at least the last 7 digits of the phone number used at checkout.'},400);
 try{
  let catalogue={products:[]};
  try{const asset=await env.ASSETS.fetch(new URL('/content/products.json',request.url));if(asset.ok)catalogue=await asset.json()}catch{}
  const normalizeName=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const imageByName=new Map((Array.isArray(catalogue.products)?catalogue.products:[]).filter(p=>p&&p.name).map(p=>[normalizeName(p.name),(p.image||p.gallery_images?.[0])?new URL(p.image||p.gallery_images[0],new URL(request.url).origin).href:'']));
  const result=await env.DB.prepare(`SELECT o.id,o.order_number,o.status,o.payment_status,o.delivery_status,o.created_at,c.phone FROM orders o JOIN customers c ON c.id=o.customer_id WHERE substr(${sqlPhone},-length(?))=? ORDER BY o.created_at DESC LIMIT 20`).bind(phone,phone).all();
  const orders=[];
  for(const o of result.results||[]){
   const itemResult=await env.DB.prepare('SELECT product_name,quantity FROM order_items WHERE order_id=? ORDER BY id').bind(o.id).all();
   const items=(itemResult.results||[]).map(item=>({name:item.product_name||'Product',quantity:Number(item.quantity)||1,image:imageByName.get(normalizeName(item.product_name))||''}));
   orders.push({orderNumber:o.order_number,items,status:o.status||'pending',paymentStatus:o.payment_status||'unpaid',deliveryStatus:o.delivery_status||'not_scheduled',createdAt:o.created_at});
  }
  if(!orders.length)return json({error:'We could not find orders matching those phone digits. Check the last 7–9 digits of the number used at checkout.'},404);
  return json({orders});
 }catch{return json({error:'Could not retrieve your orders right now. Please try again shortly.'},500)}
}