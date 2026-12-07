import {json,isAdmin,clean} from '../../../_lib.js';
const cents=v=>{const n=Number(v);return Number.isFinite(n)&&n>0&&n<=100000000?Math.round((n+Number.EPSILON)*100):null};
export async function onRequestPost({request,env}) {
 if(!await isAdmin(request,env))return json({error:'Sign in required.'},401);
 if(!env.DB)return json({error:'D1 database binding DB is unavailable.'},503);
 let b;try{b=await request.json()}catch{return json({error:'Invalid request body.'},400)}
 const saleId=clean(b.saleId,80),amount=cents(b.amount),date=clean(b.paymentDate,10)||new Date().toISOString().slice(0,10),method=clean(b.paymentMethod,40)||'Cash';
 if(!saleId||amount===null||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return json({error:'Enter a valid payment amount and date.'},400);
 try{
  const sale=await env.DB.prepare('SELECT total_cents FROM ledger_sales WHERE id=?').bind(saleId).first();
  if(!sale)return json({error:'Sale not found.'},404);
  const paid=await env.DB.prepare('SELECT COALESCE(SUM(amount_cents),0) AS amount FROM ledger_payments WHERE sale_id=?').bind(saleId).first();
  const balance=Number(sale.total_cents)-Number(paid?.amount||0);
  if(amount>balance)return json({error:'Payment exceeds the outstanding balance of ZMW '+(balance/100).toFixed(2)+'.'},400);
  const inserted=await env.DB.prepare('INSERT INTO ledger_payments(id,sale_id,amount_cents,payment_method,payment_date,reference,notes) SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM ledger_sales s WHERE s.id=? AND (SELECT COALESCE(SUM(amount_cents),0) FROM ledger_payments WHERE sale_id=s.id)+? <= s.total_cents)').bind(crypto.randomUUID(),saleId,amount,method,date,clean(b.reference,100),clean(b.notes,500),saleId,amount).run();
  if(!Number(inserted.meta?.changes||0))return json({error:'The balance changed before this payment was saved. Refresh and try again.'},409);
  return json({ok:true,paidCents:Number(paid?.amount||0)+amount,outstandingCents:balance-amount});
 }catch(e){return json({error:'Could not record payment: '+String(e?.message||e)},500)}
}
