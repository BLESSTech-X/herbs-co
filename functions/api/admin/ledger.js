import {json,isAdmin,clean} from '../../_lib.js';
const moneyCents=v=>{const n=Number(v);if(!Number.isFinite(n)||n<0||n>100000000)return null;return Math.round((n+Number.EPSILON)*100)};
const today=()=>new Date().toISOString().slice(0,10);
const makeId=()=>crypto.randomUUID();
const saleNumber=()=> 'HB-'+new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14)+'-'+crypto.randomUUID().slice(0,4).toUpperCase();
async function guard(request,env){if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);if(!env.DB)return json({error:'D1 database binding DB is unavailable.'},503);return null}
async function totals(env){
 const row=await env.DB.prepare(`SELECT COUNT(*) sales_count,COALESCE(SUM(s.total_cents),0) sales_cents,COALESCE(SUM((SELECT SUM(p.amount_cents) FROM ledger_payments p WHERE p.sale_id=s.id)),0) paid_cents,COUNT(DISTINCT s.customer_id) customer_count FROM ledger_sales s`).first();
 return {salesCount:Number(row?.sales_count||0),salesCents:Number(row?.sales_cents||0),paidCents:Number(row?.paid_cents||0),outstandingCents:Number(row?.sales_cents||0)-Number(row?.paid_cents||0),customerCount:Number(row?.customer_count||0)};
}
export async function onRequestGet({request,env}) {
 const denied=await guard(request,env);if(denied)return denied;
 try {
  const [summary,recent]=await Promise.all([totals(env),env.DB.prepare(`SELECT s.id,s.sale_number,s.product_name,s.quantity,s.unit_price_cents,s.total_cents,s.sale_date,s.customer_id,c.full_name,c.phone,COALESCE((SELECT SUM(p.amount_cents) FROM ledger_payments p WHERE p.sale_id=s.id),0) paid_cents FROM ledger_sales s JOIN ledger_customers c ON c.id=s.customer_id ORDER BY s.sale_date DESC,s.created_at DESC LIMIT 100`).all()]);
  return json({summary,recent:recent.results||[]});
 } catch(e){return json({error:'Could not load ledger: '+String(e?.message||e)},500)}
}
export async function onRequestPost({request,env}) {
 const denied=await guard(request,env);if(denied)return denied;
 let b;try{b=await request.json()}catch{return json({error:'Invalid request body.'},400)}
 const fullName=clean(b.customerName,120),product=clean(b.productName,160),phone=clean(b.phone,40),email=clean(b.email,160),notes=clean(b.notes,1000),quantity=Number(b.quantity),unit=moneyCents(b.unitPrice),paid=moneyCents(b.amountPaid??0),date=clean(b.saleDate,10)||today();
 if(!fullName||!product||!Number.isInteger(quantity)||quantity<1||quantity>100000||unit===null||paid===null||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return json({error:'Enter a customer, product, valid price, quantity and date. Amount paid may be zero.'},400);
 const total=unit*quantity;if(!Number.isSafeInteger(total)||paid>total)return json({error:'Amount paid cannot exceed the sale total.'},400);
 const saleId=makeId(),saleNo=saleNumber();
 try{
  let customer=phone?await env.DB.prepare('SELECT id FROM ledger_customers WHERE phone=? ORDER BY created_at LIMIT 1').bind(phone).first():null;
  const customerId=customer?.id||makeId();
  const statements=[];
  if(customer)statements.push(env.DB.prepare(`UPDATE ledger_customers SET full_name=?,email=?,updated_at=datetime('now') WHERE id=?`).bind(fullName,email,customerId));
  else statements.push(env.DB.prepare(`INSERT INTO ledger_customers(id,full_name,phone,email) VALUES(?,?,?,?)`).bind(customerId,fullName,phone,email));
  statements.push(env.DB.prepare(`INSERT INTO ledger_sales(id,sale_number,customer_id,product_name,unit_price_cents,quantity,total_cents,sale_date,notes) VALUES(?,?,?,?,?,?,?,?,?)`).bind(saleId,saleNo,customerId,product,unit,quantity,total,date,notes));
  if(paid>0)statements.push(env.DB.prepare(`INSERT INTO ledger_payments(id,sale_id,amount_cents,payment_method,payment_date,notes) VALUES(?,?,?,?,?,?)`).bind(makeId(),saleId,paid,clean(b.paymentMethod,40)||'Cash',date,'Initial payment'));
  await env.DB.batch(statements);
  return json({ok:true,saleId,saleNumber:saleNo,totalCents:total,paidCents:paid,outstandingCents:total-paid},201);
 }catch(e){return json({error:'Could not save sale: '+String(e?.message||e)},500)}
}
