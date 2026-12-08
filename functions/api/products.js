import {json} from '../_lib.js';
export async function onRequestGet({request,env}) {
  try {
    const asset = await env.ASSETS.fetch(new URL('/content/products.json', request.url));
    if (!asset.ok) return json({error:'The product catalogue is not available yet.'},503);
    const data = await asset.json();
    const category = new URL(request.url).searchParams.get('category');
    const products = (Array.isArray(data.products)?data.products:[])
      .filter(p => p && p.active !== false && p.slug && p.name)
      .filter(p => !category || p.category === category)
      .map(p => ({
        id: String(p.slug), slug: String(p.slug), name: String(p.name),
        category: String(p.category || 'General'),
        description: String(p.description || ''), short_description: String(p.short_description || ''),
        gallery_images: (Array.isArray(p.gallery_images)?p.gallery_images:[]).filter(Boolean).map(x=>new URL(x, new URL(request.url).origin).href),
        price: Number(p.price || 0), image_url: p.image ? new URL(p.image, new URL(request.url).origin).href : '',
        stock_quantity: Math.max(0, Number(p.stock_quantity || 0)), featured: !!p.featured
      }))
      .sort((a,b) => Number(b.featured)-Number(a.featured) || a.name.localeCompare(b.name));
    return json({products},200,{'cache-control':'public, max-age=60'});
  } catch {
    return json({error:'Could not read the Decap product catalogue.'},503);
  }
}