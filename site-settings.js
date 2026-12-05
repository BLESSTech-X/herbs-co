(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const set=(selector,value)=>{const el=document.querySelector(selector);if(el&&value)el.textContent=value};
const image=(path,alt,cls='')=>path?'<img class="'+cls+'" src="'+esc(path)+'" alt="'+esc(alt)+'" loading="lazy">':'';
async function load(){
 try{
  const [sr,gr,fr]=await Promise.all([fetch('/content/site-settings.json'),fetch('/content/gallery.json'),fetch('/content/faqs.json')]);
  const s=sr.ok?await sr.json():{},g=gr.ok?await gr.json():{},f=fr.ok?await fr.json():{};
  const c=s.contact||{},h=s.hero||{},a=s.about||{},o=s.owner||{},d=s.delivery||{},cta=s.call_to_action||{},foot=s.footer||{},ann=s.announcement||{},social=s.social||{};
  if(s.meta_title)document.title=s.meta_title;
  const meta=document.querySelector('meta[name="description"]');if(meta&&s.meta_description)meta.content=s.meta_description;
  const bar=document.querySelector('.announcement');if(bar){bar.hidden=ann.enabled===false;bar.innerHTML=esc(ann.message||'')+(ann.secondary?'<span>'+esc(ann.secondary)+'</span>':'')}
  document.querySelectorAll('.brand').forEach(b=>{const mark=b.querySelector('.brand-mark'),name=b.querySelector('span:last-child');if(mark&&s.logo)mark.innerHTML=image(s.logo,s.business_name||'Logo');if(name){const small=name.querySelector('small');name.childNodes[0].textContent=(s.business_name||'HBWellness');if(small)small.textContent=s.tagline||'WELLNESS & LIFESTYLE'}});
  set('.hero-copy .eyebrow',h.eyebrow);const heroTitle=document.querySelector('.hero-copy h1');if(heroTitle&&h.heading)heroTitle.innerHTML=esc(h.heading)+(h.highlight?'<br><em>'+esc(h.highlight)+'</em>':'');
  set('.hero-copy>p:not(.eyebrow)',h.description);
  const hero=document.querySelector('.hero');if(hero&&h.background_image)hero.style.backgroundImage='linear-gradient(90deg,rgba(248,246,240,.96),rgba(248,246,240,.72)),url("'+h.background_image.replace(/["\\]/g,'')+'")';
  const art=document.querySelector('.hero-art');if(art&&h.feature_image){art.innerHTML=image(h.feature_image,'HBWellness featured image','hero-feature-image');art.style.background='transparent'}
  const heroButton=document.querySelector('.hero-actions .button');if(heroButton){heroButton.textContent=h.button_text||'Explore the store';heroButton.href=h.button_link||'#shop'}
  set('#why .eyebrow',a.eyebrow);const aboutTitle=document.querySelector('#why h2');if(aboutTitle&&a.heading)aboutTitle.textContent=a.heading;set('#why div:last-child>p:last-child',a.description);
  if(a.image){const editorial=document.querySelector('.editorial');if(editorial){let im=editorial.querySelector('.about-photo');if(!im){im=document.createElement('div');im.className='about-photo';editorial.prepend(im)}im.innerHTML=image(a.image,'About HBWellness')}}
  const deliveryTitle=document.querySelector('.steps-section h2');if(deliveryTitle&&d.heading)deliveryTitle.textContent=d.heading;set('.steps-section .section-heading>p:not(.eyebrow)',d.description);const steps=document.querySelector('.steps-grid');if(steps&&(d.areas||d.policy)){const note=document.createElement('p');note.className='delivery-note';note.textContent=[d.areas?'Delivery areas: '+d.areas:'',d.policy||''].filter(Boolean).join(' · ');steps.after(note)}
  set('.last-call h2',cta.heading||'We’re one message away.');set('.last-call .eyebrow',cta.eyebrow||'NEED A HAND?');set('.last-call>div>p:last-child',cta.description||'Questions about a product, delivery or your order? Talk to HBWellness.');
  const wa=(c.whatsapp||'260971764384').replace(/\D/g,'');const waLink='https://wa.me/'+wa;
  const contact=document.querySelector('#contact-wa');if(contact){contact.href=waLink+'?text='+encodeURIComponent('Hello '+(s.business_name||'HBWellness')+', I have a question.');contact.textContent=cta.button_text||'Chat with us on WhatsApp ↗'}
  const lastCall=document.querySelector('.last-call>div');if(lastCall){let details=lastCall.querySelector('.contact-details');if(!details){details=document.createElement('p');details.className='contact-details';lastCall.append(details)}details.textContent=[c.phone_display,c.email,c.location,c.hours].filter(Boolean).join(' · ')}
  const footer=document.querySelector('footer');if(footer){set('footer p',foot.message);const copy=footer.querySelector(':scope > small');if(copy&&foot.copyright_name)copy.innerHTML='© '+new Date().getFullYear()+' '+esc(foot.copyright_name)+'. All rights reserved.';let links=footer.querySelector('.social-links');if(!links){links=document.createElement('div');links.className='social-links';footer.append(links)}links.innerHTML=[['Facebook',social.facebook],['Instagram',social.instagram],['TikTok',social.tiktok]].filter(x=>x[1]).map(x=>'<a href="'+esc(x[1])+'" target="_blank" rel="noopener">'+x[0]+'</a>').join(' · ')}
  if(o.photo||o.bio||o.name||o.welcome){const section=document.createElement('section');section.className='owner-section';section.innerHTML='<div class="owner-photo">'+image(o.photo,o.name||'HBWellness owner')+'</div><div><p class="eyebrow">A PERSONAL WELCOME</p><h2>'+esc(o.name||'Meet the owner')+'</h2><strong>'+esc(o.role||'HBWellness')+'</strong><p>'+esc(o.bio||'')+'</p><blockquote>'+esc(o.welcome||'')+'</blockquote></div>';document.querySelector('.editorial').after(section)}
  const images=(g.images||[]).filter(x=>x.show_on_homepage!==false&&x.image);if(images.length){const sec=document.createElement('section');sec.className='gallery-section';sec.innerHTML='<div class="section-heading"><div><p class="eyebrow">A CLOSER LOOK</p><h2>HBWellness moments.</h2></div></div><div class="gallery-grid">'+images.map(x=>'<figure>'+image(x.image,x.alt||x.title)+'<figcaption>'+esc(x.caption||x.title||'')+'</figcaption></figure>').join('')+'</div>';document.querySelector('.steps-section').before(sec)}
  const faqs=(f.faqs||[]).filter(x=>x.active!==false);if(faqs.length){const sec=document.createElement('section');sec.className='faq-section';sec.innerHTML='<p class="eyebrow">HERE TO HELP</p><h2>Frequently asked questions</h2>'+faqs.map(x=>'<details><summary>'+esc(x.question)+'</summary><p>'+esc(x.answer)+'</p></details>').join('');document.querySelector('.last-call').before(sec)}
 }catch(e){console.warn('Website settings could not be loaded',e)}
}
document.addEventListener('DOMContentLoaded',load);
})();