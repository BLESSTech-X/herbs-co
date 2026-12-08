import {json,isAdmin} from '../../_lib.js';

const FILES = {
  products: 'content/products.json',
  settings: 'content/site-settings.json',
  gallery: 'content/gallery.json',
  faqs: 'content/faqs.json',
  testimonials: 'content/testimonials.json'
};
const API = 'https://api.github.com/repos/BLESSTech-X/herbs-co/contents/';
function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function decodeBase64(value) {
  const binary = atob(value.replace(/\n/g, ''));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
async function github(path, token, init = {}) {
  const response = await fetch(API + path, {
    ...init,
    headers: {
      Authorization: 'Bearer ' + token,
      'User-Agent': 'HBWellness-Command-Centre',
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(init.headers || {})
    }
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch {}
  if (!response.ok) {
    const detail = data.message || (raw ? raw.slice(0,180).replace(/\s+/g,' ') : 'No response body');
    throw new Error('GitHub returned HTTP ' + response.status + ': ' + detail);
  }
  if (!data || typeof data !== 'object') throw new Error('GitHub returned an unexpected response.');
  return data;
}
export async function onRequestGet({request,env}) {
  if (!await isAdmin(request,env)) return json({error:'Sign in required.'},401);
  if (!env.GITHUB_CONTENT_TOKEN) return json({error:'Content editing is not connected yet. Add the GITHUB_CONTENT_TOKEN secret in Cloudflare Pages settings.'},503);
  const key = new URL(request.url).searchParams.get('file');
  const path = FILES[key];
  if (!path) return json({error:'Unknown content file.'},400);
  try {
    const file = await github(path + '?ref=main', env.GITHUB_CONTENT_TOKEN);
    return json({file:key, content:JSON.parse(decodeBase64(file.content)), sha:file.sha});
  } catch (error) {
    return json({error:'Could not load ' + key + ': ' + String(error.message || error)},502);
  }
}
export async function onRequestPut({request,env}) {
  if (!await isAdmin(request,env)) return json({error:'Sign in required.'},401);
  if (!env.GITHUB_CONTENT_TOKEN) return json({error:'Content editing is not connected yet. Add the GITHUB_CONTENT_TOKEN secret in Cloudflare Pages settings.'},503);
  let body;
  try { body = await request.json(); } catch { return json({error:'Invalid JSON request.'},400); }
  const path = FILES[body?.file];
  if (!path || !body.content || typeof body.content !== 'object' || Array.isArray(body.content) || !/^[a-f0-9]{40}$/i.test(String(body.sha || ''))) return json({error:'Invalid content payload. Reload the file and try again.'},400);
  const raw = JSON.stringify(body.content,null,2) + '\n';
  if (raw.length > 500000) return json({error:'This content file is too large to save.'},413);
  try {
    const parsed = JSON.parse(raw);
    if (body.file === 'products' && !Array.isArray(parsed.products)) return json({error:'Product catalogue must contain a products list.'},400);
    if (body.file === 'settings' && typeof parsed.business_name !== 'string') return json({error:'Business settings are incomplete.'},400);
    if (body.file === 'gallery' && !Array.isArray(parsed.images)) return json({error:'Gallery must contain an images list.'},400);
    if (body.file === 'faqs' && !Array.isArray(parsed.faqs)) return json({error:'FAQs must contain a questions list.'},400);
    if (body.file === 'testimonials' && !Array.isArray(parsed.testimonials)) return json({error:'Testimonials must contain a testimonials list.'},400);
    const saved = await github(path,env.GITHUB_CONTENT_TOKEN,{
      method:'PUT',
      body:JSON.stringify({
        message:'Update ' + body.file + ' from HBWellness Command Centre',
        content:encodeBase64(raw),
        sha:body.sha,
        branch:'main'
      })
    });
    return json({ok:true,commit:saved.commit?.sha || null,sha:saved.content?.sha || null});
  } catch (error) {
    const message = String(error.message || error);
    return json({error:message.includes('does not match') ? 'The content changed elsewhere. Reload it and try again.' : 'Could not save content: ' + message},502);
  }
}

export async function onRequestPost({request,env}) {
  if (!await isAdmin(request,env)) return json({error:'Sign in required.'},401);
  if (!env.GITHUB_CONTENT_TOKEN) return json({error:'Image uploads are not connected yet. Add the GITHUB_CONTENT_TOKEN secret in Cloudflare Pages settings.'},503);
  let body;
  try { body = await request.json(); } catch { return json({error:'Invalid upload request.'},400); }
  const allowed = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'};
  const ext = allowed[body?.mime];
  if (!ext || typeof body.base64 !== 'string' || body.base64.length > 7000000) return json({error:'Choose a JPG, PNG, WebP or GIF image smaller than 5 MB.'},400);
  const cleanName = String(body.filename || 'image').replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'').slice(0,50) || 'image';
  const path = 'uploads/' + crypto.randomUUID() + '-' + cleanName + '.' + ext;
  try {
    const saved = await github(path,env.GITHUB_CONTENT_TOKEN,{
      method:'PUT',
      body:JSON.stringify({message:'Upload image from HBWellness Command Centre',content:body.base64,branch:'main'})
    });
    return json({ok:true,path:'/' + path,url:saved.content?.download_url || null});
  } catch (error) {
    return json({error:'Could not upload image: ' + String(error.message || error)},502);
  }
}
