import {json,isAdmin,clean} from '../../../_lib.js';
export async function onRequestGet({request,env}) {
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'D1 database binding DB is unavailable.'},503);
 const u=new URL(request.url),from=clean(u.searchParams.get('from'),10),to=clean(u.searchParams.get('to'),10),customerId=clean(u.searchParams.get('customer'),80);
 if((from&&!/^\d{4}-\d{2}-\d{2}$/.test(from))||(to&&!/^\d{4}-\d{2}-\d{2}$/.test(to)))return json({error:'Invalid report date range.'},400);
 try{
  let sql=`SELECT s.id,s.sale_number,s.product_name,s.quantity,s.unit_price_cents,s.total_cents,s.sale_date,s.notes,c.id customer_id,c.full_name,c.phone,c.email,COALESCE((SELECT SUM(p.amount_cents) FROM ledger_payments p WHERE p.sale_id=s.id),0) paid_cents FROM ledger_sales s JOIN ledger_customers c ON c.id=s.customer_id WHERE 1=1`,args=[];
  if(from){sql+=' AND s.sale_date>=?';args.push(from)}if(to){sql+=' AND s.sale_date<=?';args.push(to)}if(customerId){sql+=' AND c.id=?';args.push(customerId)}
  sql+=' ORDER BY s.sale_date,s.created_at';
  const statement=env.DB.prepare(sql);const sales=args.length?await statement.bind(...args).all():await statement.all();
  const ids=(sales.results||[]).map(x=>x.id);
  let payments=[];
  if(ids.length){const marks=ids.map(()=>'?').join(',');const p=await env.DB.prepare(`SELECT p.id,p.sale_id,p.amount_cents,p.payment_method,p.payment_date,p.reference,p.notes FROM ledger_payments p WHERE p.sale_id IN (${marks}) ORDER BY p.payment_date,p.created_at`).bind(...ids).all();payments=p.results||[]}
  return json({sales:sales.results||[],payments,from,to});
 }catch(e){return json({error:'Could not generate report: '+String(e?.message||e)},500)}
}
