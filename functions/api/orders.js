import {json,clean} from '../_lib.js';
export async function onRequestPost({request,env}) {
  if(!env.DB) return json({error:'Order storage is not connected yet. Please contact HBWellness on WhatsApp.'},503);
  let body; try { body=await request.json(); } catch { return json({error:'Invalid order details.'},400); }
  const c=body.customer||{},name=clean(c.name,120),phone=clean(c.phone,40),email=clean(c.email,180).toLowerCase(),location=clean(c.location,180),notes=clean(body.notes,1000),items=Array.isArray(body.items)?body.items:[];
  const methods=['Airtel Money','MTN MoMo','Bank Transfer'],paymentMethod=methods.includes(body.paymentMethod)?body.paymentMethod:'Airtel Money',paymentReference=clean(body.paymentReference,100);
  if(!name||!phone||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!location||!items.length||items.length>30) return json({error:'Please provide your name, valid phone number, email, delivery location and at least one product.'},400);
  let catalogue,settings={};
  try { const r=await env.ASSETS.fetch(new URL('/content/products.json',request.url)); if(!r.ok) throw Error(); catalogue=await r.json();const sr=await env.ASSETS.fetch(new URL('/content/site-settings.json',request.url));if(sr.ok)settings=await sr.json(); }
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
  const subtotal=chosen.reduce((s,p)=>s+p.lineTotal,0),delivery= settings.delivery||{},standardFee=Math.max(0,Number(delivery.default_fee)||0),freeThreshold=Math.max(0,Number(delivery.free_delivery_threshold)||0),deliveryConfigured=standardFee>0||freeThreshold>0,deliveryFee=deliveryConfigured?(freeThreshold>0&&subtotal>=freeThreshold?0:standardFee):null,orderNo='HBW-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomUUID().slice(0,4).toUpperCase();
  try {
    const customer=await env.DB.prepare("INSERT INTO customers(full_name,phone,email,location) VALUES(?,?,?,?) ON CONFLICT(phone) DO UPDATE SET full_name=excluded.full_name,email=excluded.email,location=excluded.location,updated_at=datetime('now') RETURNING id").bind(name,phone,email,location).first();
    const order=await env.DB.prepare("INSERT INTO orders(order_number,customer_id,subtotal,delivery_location,delivery_notes,payment_method,payment_reference,payment_status,delivery_fee) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id").bind(orderNo,customer.id,subtotal,location,notes,paymentMethod,paymentReference,paymentReference?'pending_verification':'unpaid',deliveryFee).first();
    for(const p of chosen) await env.DB.prepare('INSERT INTO order_items(order_id,product_id,product_name,unit_price,quantity,line_total) VALUES(?,NULL,?,?,?,?)').bind(order.id,p.name,p.price,p.quantity,p.lineTotal).run();
    const origin=new URL(request.url).origin,wa=String(settings.contact?.whatsapp||'260971764384').replace(/\D/g,''),payment=settings.payments||{},account=paymentMethod==='Airtel Money'?payment.airtel_money:paymentMethod==='MTN MoMo'?payment.mtn_momo:payment.bank_transfer,payLines=[];
    if(paymentMethod==='Airtel Money'||paymentMethod==='MTN MoMo'){if(account?.number)payLines.push('Number: '+account.number);if(account?.account_name)payLines.push('Account name: '+account.account_name)}else{if(account?.bank_name)payLines.push('Bank: '+account.bank_name);if(account?.account_name)payLines.push('Account name: '+account.account_name);if(account?.account_number)payLines.push('Account number: '+account.account_number);if(account?.branch)payLines.push('Branch: '+account.branch)}
    const lines=['Hello HBWellness! I have placed an order and would like to confirm it.','','Order: '+orderNo,'Customer: '+name,'Phone: '+phone,'Email: '+email,'Delivery location: '+location,'Payment method: '+paymentMethod,'Payment reference: '+(paymentReference||'Not supplied'),'',...chosen.map(p=>p.name+' × '+p.quantity+' — ZMW '+p.lineTotal.toFixed(2)+'\n'+origin+'/product/'+encodeURIComponent(p.slug)),'','Subtotal: ZMW '+subtotal.toFixed(2),'Delivery charge: '+(deliveryFee===null?'To be confirmed before payment':deliveryFee===0?'Free':'ZMW '+deliveryFee.toFixed(2)),deliveryFee===null?'Estimated total: ZMW '+subtotal.toFixed(2)+' plus delivery to be confirmed':'Estimated total: ZMW '+(subtotal+deliveryFee).toFixed(2),'Track your order: '+origin+'/track-order.html',...(payLines.length?['','Payment details:',...payLines]:[]),'',payment.instructions||'Please wait for HBWellness to confirm your order and delivery charge before making payment.'];
    return json({ok:true,orderNumber:orderNo,whatsappUrl:'https://wa.me/'+wa+'?text='+encodeURIComponent(lines.join('\n'))});
  } catch(e) { return json({error:'We could not save the order. Please try again.'},500); }
}