(()=>{'use strict';
const nav=document.querySelector('.section-tracker');
if(!nav)return;
const links=nav.querySelector('.tracker-links');
const position=nav.querySelector('.tracker-position');
const labels={home:'Home',shop:'Shop','why':'Our experience',delivery:'How it works',contact:'Contact',gallery:'Gallery',owner:'A personal welcome',faq:'FAQs'};
const order=['home','shop','why','owner','gallery','delivery','faq','contact'];
const core=['home','shop','why','delivery','contact'];
let active='home';
function refresh(){
 const dynamic=[...document.querySelectorAll('.gallery-section,.owner-section,.faq-section')];
 dynamic.forEach(section=>{
  let id=section.id;
  if(!id){id=section.classList.contains('gallery-section')?'gallery':section.classList.contains('owner-section')?'owner':'faq';section.id=id}
  if(!links.querySelector('[data-section-link="'+id+'"]')){
   const a=document.createElement('a');a.href='#'+id;a.dataset.sectionLink=id;a.textContent=labels[id];a.style.cssText='display:inline-flex;align-items:center;min-height:54px;color:#59665f;font:700 11px Arial,sans-serif;text-decoration:none;white-space:nowrap;flex:0 0 auto';links.append(a)
  }
 });
 order.forEach(id=>{const link=links.querySelector('[data-section-link="'+id+'"]');if(link)links.append(link)});
 const present=order.filter(id=>document.getElementById(id));
 const currentIndex=Math.max(0,present.indexOf(active));
 position.textContent=String(currentIndex+1).padStart(2,'0')+' / '+String(present.length).padStart(2,'0');
}
function setActive(id){
 active=id;
 links.querySelectorAll('a').forEach(a=>{
  if(a.dataset.sectionLink===id)a.setAttribute('aria-current','location');
  else a.removeAttribute('aria-current');
 });
 refresh();
}
links.addEventListener('click',e=>{
 const a=e.target.closest('a[data-section-link]');
 if(!a)return;
 setActive(a.dataset.sectionLink);
});
const observer=new IntersectionObserver(entries=>{
 const visible=entries.filter(x=>x.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio);
 if(visible[0])setActive(visible[0].target.id);
},{rootMargin:'-22% 0px -58% 0px',threshold:[0,.15,.35,.6]});
function observeSections(){
 order.forEach(id=>{const el=document.getElementById(id);if(el&&!el.dataset.trackerObserved){el.dataset.trackerObserved='true';observer.observe(el)}});
}
new MutationObserver(()=>{refresh();observeSections()}).observe(document.querySelector('main'),{childList:true,subtree:true});
refresh();observeSections();
})();