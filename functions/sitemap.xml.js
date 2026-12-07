export async function onRequestGet({request,env}) {
  const origin=new URL(request.url).origin;
  let products=[];
  try { const r=await env.ASSETS.fetch(new URL('/content/products.json',request.url)); if(r.ok){const d=await r.json();products=(Array.isArray(d.products)?d.products:[]).filter(p=>p&&p.active!==false&&p.slug)} } catch {}
  const urls=[origin+'/',origin+'/privacy.html',origin+'/track-order.html',...products.map(p=>origin+'/product/'+encodeURIComponent(p.slug))];
  const xml='<?xml version="1.0" encoding="UTF-8"?>'+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</loc></url>').join('')+'</urlset>';
  return new Response(xml,{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public, max-age=3600'}});
}