import {json,clean} from '../_lib.js';
export async function onRequestPost({request,env}) {
  if(!env.DB) return json({error:'Order storage is not connected yet. Please contact HBWellness on WhatsApp.'},503);
  let body; try { body=await request.json(); } catch { return json({error:'Invalid order details.'},400); }
  const c=body.customer||{},name=clean(c.name,120),phone=clean(c.phone,40),email=clean(c.email,180).toLowerCase(),location=clean(c.location,180),notes=clean(body.notes,1000),items=Array.isArray(body.items)?body.items:[];
  if(!name||!phone||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||!location||!items.length||items.length>30) return json({error:'Please provide your name, valid phone number, email, delivery location and at least one product.'},400);
  let catalogue;
  try { const r=await env.ASSETS.fetch(new URL('/content/products.json',request.url)); if(!r.ok) throw Error(); catalogue=await r.json(); }
  catch { return json({error:'The product catalogue is temporarily unavailable.'},503); }
  const bySlug=new Map((Array.isArray(catalogue.products)?catalogue.products:[]).filter(p=>p&&p.active!==false).map(p=>[String(p.slug),p]));
  const chosen=[];
  for(const item of items) {
    const slug=clean(item.product_id,140),p=bySlug.get(slug),qty=Math.min(99,Math.max(1,Math.floor(Number(item.quantity)||0)));
    if(!p) return json({error:'A selected product is no longer available.'},409);
    if(Number(p.stock_quantity||0)<qty) return json({error:p.name+' does not have enough stock. Please contact us to confirm availability.'},409);
    const price=Number(p.price);
    if(!Number.isFinite(price)||price<0) return json({error:'A product has an invalid price. Please contact HBWellness.'},503);
    chosen.push({slug,name:String(p.name),price,quantity:qty,lineTotal:price*qty});
  }
  const subtotal=chosen.reduce((s,p)=>s+p.lineTotal,0),orderNo='HBW-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomUUID().slice(0,4).toUpperCase();
  try {
    const customer=await env.DB.prepare("INSERT INTO customers(full_name,phone,email,location) VALUES(?,?,?,?) ON CONFLICT(phone) DO UPDATE SET full_name=excluded.full_name,email=excluded.email,location=excluded.location,updated_at=datetime('now') RETURNING id").bind(name,phone,email,location).first();
    const order=await env.DB.prepare('INSERT INTO orders(order_number,customer_id,subtotal,delivery_location,delivery_notes) VALUES(?,?,?,?,?) RETURNING id').bind(orderNo,customer.id,subtotal,location,notes).first();
    for(const p of chosen) await env.DB.prepare('INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity,line_total) VALUES(?,NULL,?,?,?,?)').bind(order.id,p.name,p.price,p.quantity,p.lineTotal).run();
    const origin=new URL(request.url).origin,lines=['Hello HBWellness! I would like to confirm this order.','','Order: '+orderNo,'Customer: '+name,'Phone: '+phone,'Email: '+email,'Delivery location: '+location,'',...chosen.map(p=>p.name+' × '+p.quantity+' — ZMW '+p.lineTotal.toFixed(2)+'\\n'+origin+'/product/'+encodeURIComponent(p.slug)),'','Subtotal: ZMW '+subtotal.toFixed(2),'Delivery: Please confirm with me','','Please let me know the next steps.'];
    return json({ok:true,orderNumber:orderNo,whatsappUrl:'https://wa.me/260971764384?text='+encodeURIComponent(lines.join('\\n'))});
  } catch { return json({error:'We could not save the order. Please try again.'},500); }
}