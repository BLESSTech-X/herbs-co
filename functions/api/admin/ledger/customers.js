import {json,isAdmin} from '../../../_lib.js';
export async function onRequestGet({request,env}) {
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'D1 database binding DB is unavailable.'},503);
 try{
  const r=await env.DB.prepare(`SELECT c.id,c.full_name,c.phone,c.email,c.created_at,COUNT(s.id) sale_count,COALESCE(SUM(s.total_cents),0) sales_cents,COALESCE(SUM((SELECT SUM(p.amount_cents) FROM ledger_payments p WHERE p.sale_id=s.id)),0) paid_cents FROM ledger_customers c LEFT JOIN ledger_sales s ON s.customer_id=c.id GROUP BY c.id ORDER BY c.full_name COLLATE NOCASE`).all();
  return json({customers:r.results||[]});
 }catch(e){return json({error:'Could not load ledger customers: '+String(e?.message||e)},500)}
}
