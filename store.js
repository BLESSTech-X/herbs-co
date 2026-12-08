(()=>{'use strict';
const $=id=>document.getElementById(id),money=n=>'ZMW '+Number(n||0).toFixed(2),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let products=[],cart=(()=>{try{const saved=JSON.parse(localStorage.getItem('hbw_cart')||'[]');return Array.isArray(saved)?saved.filter(x=>x&&typeof x==='object'):[]}catch{return[]}})(),activeCategory='',storeSettings={};
const fallbackWhatsApp='260971764384';
function save(){localStorage.setItem('hbw_cart',JSON.stringify(cart));renderCart()}
function categories(){let cats=[...new Set(products.map(p=>p.category).filter(Boolean))];$('category-filter').innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join('');$('category-chips').innerHTML=['All',...cats].map(c=>'<button class="chip '+((c==='All'&&!activeCategory)||c===activeCategory?'active':'')+'" data-category="'+esc(c==='All'?'':c)+'">'+esc(c)+'</button>').join('')}
function card(p){let img=p.image_url?'<img loading="lazy" src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'">':'<div class="placeholder">HB</div>',link=location.origin+'/product/'+encodeURIComponent(p.slug);return '<article class="product-card"><a class="product-photo" href="/product/'+encodeURIComponent(p.slug)+'">'+img+'</a><div class="product-info"><span class="product-category">'+esc(p.category||'HBWellness')+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.short_description||p.description||'Discover more about this product.')+'</p><div class="product-bottom"><strong class="price">'+money(p.price)+'</strong><button class="add-button" data-order="'+esc(p.id)+'" '+(Number(p.stock_quantity)<=0?'disabled':'')+'>'+(Number(p.stock_quantity)<=0?'Out of stock':'Order now')+'</button></div><div class="product-share" aria-label="Share product"><span class="share-label">Share</span><a class="share-facebook" href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(link)+'" target="_blank" rel="noopener" aria-label="Share '+esc(p.name)+' on Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.49 0-1.952.93-1.952 1.886v2.265h3.32l-.531 3.49h-2.789V24C19.612 23.094 24 18.1 24 12.073z"/></svg><span>Facebook</span></a><a class="share-whatsapp" href="https://wa.me/?text='+encodeURIComponent(p.name+' — '+(p.description||p.short_description||'')+' '+link)+'" target="_blank" rel="noopener" aria-label="Share '+esc(p.name)+' on WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.07 0C5.5 0 .15 5.34.15 11.92c0 2.1.55 4.15 1.6 5.96L.05 24l6.27-1.64a11.9 11.9 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.48-8.43zM12.08 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.86 9.86 0 0 1-1.52-5.27c0-5.46 4.45-9.9 9.91-9.9a9.82 9.82 0 0 1 7.01 2.91 9.85 9.85 0 0 1 2.9 7c0 5.47-4.45 9.91-9.92 9.91zm5.44-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.38-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.22 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35z"/></svg><span>WhatsApp</span></a><button type="button" class="share-copy" data-copy-product="'+esc(p.slug)+'">Copy link</button></div></div></article>'}
function render(){let q=$('search').value.trim().toLowerCase(),cat=$('category-filter').value,list=products.filter(p=>(!cat||p.category===cat)&&(!activeCategory||p.category===activeCategory)&&(!q||(p.name+' '+p.description+' '+p.category).toLowerCase().includes(q)));$('product-grid').innerHTML=list.length?list.map(card).join(''):'<div class="empty-products"><strong>Our collection is being prepared.</strong><p>Message us for product availability.</p><a class="button primary" href="https://wa.me/'+(storeSettings.contact?.whatsapp||fallbackWhatsApp)+'">Ask about products</a></div>'}
function renderCart(){renderCheckoutSummary();let count=cart.reduce((n,x)=>n+x.quantity,0),total=cart.reduce((n,x)=>n+x.price*x.quantity,0);$('cart-count').textContent=count;$('drawer-count').textContent='('+count+')';$('cart-total').textContent=money(total);$('cart-items').innerHTML=cart.length?cart.map(x=>'<div class="cart-line"><img src="'+esc(x.image_url||'')+'" alt=""><div><strong>'+esc(x.name)+'</strong><small>'+money(x.price)+'</small><div class="qty"><button data-qty="'+esc(x.id)+'" data-delta="-1">−</button><span>'+x.quantity+'</span><button data-qty="'+esc(x.id)+'" data-delta="1">+</button></div></div><strong>'+money(x.price*x.quantity)+'</strong></div>').join(''):'<p class="empty">Your bag is waiting for something lovely.</p>'}
function openCart(){$('cart-drawer').classList.add('open');$('drawer-backdrop').classList.add('open')}
function closeCart(){$('cart-drawer').classList.remove('open');$('drawer-backdrop').classList.remove('open')}
function add(id){let p=products.find(x=>String(x.id)===String(id));if(!p)return;let item=cart.find(x=>String(x.id)===String(id));if(item)item.quantity++;else cart.push({id:p.id,name:p.name,slug:p.slug,price:Number(p.price),image_url:p.image_url||'',quantity:1});save();openCart()}
function deliveryEstimate(subtotal){const d=storeSettings.delivery||{},fee=Math.max(0,Number(d.default_fee)||0),threshold=Math.max(0,Number(d.free_delivery_threshold)||0);return threshold>0&&subtotal>=threshold?0:fee}
function renderCheckoutSummary(){const host=$('checkout-summary');if(!host)return;const subtotal=cart.reduce((n,x)=>n+x.price*x.quantity,0),fee=deliveryEstimate(subtotal),configured=Number(storeSettings.delivery?.default_fee)>0;host.innerHTML='<div><span>Products subtotal</span><strong>'+money(subtotal)+'</strong></div><div><span>Delivery</span><strong>'+(configured?money(fee):'To be confirmed')+'</strong></div><div class="checkout-grand-total"><span>'+(configured?'Estimated total':'Estimated total before delivery')+'</span><strong>'+money(subtotal+fee)+'</strong></div>'}
function paymentOptions(){const p=storeSettings.payments||{},options=[['Airtel Money',p.airtel_money],['MTN MoMo',p.mtn_momo],['Bank Transfer',p.bank_transfer]].filter(([,v])=>v?.enabled!==false);return options.length?options:[['Airtel Money',{}],['MTN MoMo',{}],['Bank Transfer',{}]]}
function renderPaymentInstructions(){const method=$('payment-method')?.value,p=storeSettings.payments||{};let item=method==='Airtel Money'?p.airtel_money:method==='MTN MoMo'?p.mtn_momo:p.bank_transfer;let lines=[];if(method==='Airtel Money'||method==='MTN MoMo'){if(item?.number)lines.push('<strong>Number:</strong> '+esc(item.number));if(item?.account_name)lines.push('<strong>Account name:</strong> '+esc(item.account_name))}else{if(item?.bank_name)lines.push('<strong>Bank:</strong> '+esc(item.bank_name));if(item?.account_name)lines.push('<strong>Account name:</strong> '+esc(item.account_name));if(item?.account_number)lines.push('<strong>Account number:</strong> '+esc(item.account_number));if(item?.branch)lines.push('<strong>Branch:</strong> '+esc(item.branch))}
$('payment-instructions').innerHTML='<strong>'+esc(method||'Payment')+'</strong><div>'+(lines.length?lines.join('<br>'):'HBWellness will share the correct payment details with you on WhatsApp after confirming your order and delivery charge.')+'</div><small>'+esc(p.instructions||'Please wait for order confirmation before making payment.')+'</small>'}
function configurePayment(){renderCheckoutSummary();const select=$('payment-method');if(!select)return;const selected=select.value;select.innerHTML=paymentOptions().map(([name])=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join('');if(paymentOptions().some(([name])=>name===selected))select.value=selected;select.onchange=renderPaymentInstructions;renderPaymentInstructions()}
async function submit(e){e.preventDefault();const form=e.currentTarget;if(!form||!cart.length)return;let f=new FormData(form),payload={customer:{name:String(f.get('name')||'').trim(),phone:String(f.get('phone')||'').trim(),email:String(f.get('email')||'').trim(),location:String(f.get('location')||'').trim()},notes:String(f.get('notes')||'').trim(),paymentMethod:String(f.get('paymentMethod')||'Airtel Money'),paymentReference:String(f.get('paymentReference')||'').trim(),items:cart.map(x=>({product_id:x.slug||x.id,quantity:x.quantity}))},btn=$('place-order'),err=$('checkout-error');err.textContent='';btn.disabled=true;btn.textContent='Saving your order…';try{let r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not save order.');cart=[];save();form.reset();configurePayment();$('checkout-modal').classList.remove('open');if(d.whatsappUrl){window.location.assign(d.whatsappUrl)}else{alert('Your order '+d.orderNumber+' was saved. Please contact HBWellness on WhatsApp to confirm payment and delivery.')}}catch(x){err.textContent=x.message;btn.disabled=false;btn.textContent='Save order & view payment instructions'}}
async function init(){ $('year').textContent=new Date().getFullYear();try{const s=await fetch('/content/site-settings.json');if(s.ok)storeSettings=await s.json()}catch{}const menu=$('menu-toggle'),headerNav=$('header-nav');if(menu&&headerNav){const closeMenu=()=>{headerNav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')};menu.onclick=()=>{const opening=!headerNav.classList.contains('open');headerNav.classList.toggle('open',opening);menu.setAttribute('aria-expanded',String(opening));menu.setAttribute('aria-label',opening?'Close menu':'Open menu')};headerNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});window.addEventListener('resize',()=>{if(window.innerWidth>900)closeMenu()})}
const wa=(storeSettings.contact?.whatsapp||fallbackWhatsApp).replace(/\D/g,'');$('contact-wa').href='https://wa.me/'+wa+'?text='+encodeURIComponent('Hello HBWellness, I have a question about your products.');$('cart-open').onclick=openCart;$('cart-close').onclick=closeCart;$('drawer-backdrop').onclick=closeCart;$('checkout-open').onclick=()=>{if(!cart.length)return;closeCart();configurePayment();$('checkout-modal').classList.add('open')};$('checkout-close').onclick=()=>$('checkout-modal').classList.remove('open');$('checkout-modal').onclick=e=>{if(e.target.id==='checkout-modal')e.currentTarget.classList.remove('open')};$('checkout-form').onsubmit=submit;$('search').oninput=render;$('category-filter').onchange=()=>{activeCategory='';render();document.querySelectorAll('.chip').forEach(b=>b.classList.toggle('active',!b.dataset.category))};$('category-chips').onclick=e=>{let b=e.target.closest('[data-category]');if(!b)return;activeCategory=b.dataset.category;$('category-filter').value='';categories();render()};$('product-grid').onclick=e=>{let b=e.target.closest('[data-order]');if(b){add(b.dataset.order);closeCart();configurePayment();$('checkout-modal').classList.add('open')}};$('cart-items').onclick=e=>{let b=e.target.closest('[data-qty]');if(!b)return;let x=cart.find(i=>String(i.id)===b.dataset.qty);if(x){x.quantity+=Number(b.dataset.delta);if(x.quantity<=0)cart=cart.filter(i=>i!==x);save()}};try{let r=await fetch('/api/products'),d=await r.json();products=d.products||[];categories();render();const wanted=new URLSearchParams(location.search).get('order');if(wanted){const match=products.find(p=>p.slug===wanted);if(match){cart=[{id:match.id,name:match.name,slug:match.slug,price:Number(match.price),image_url:match.image_url||'',quantity:1}];save();configurePayment();$('checkout-modal').classList.add('open')}}}catch(error){console.error('HBWellness product loading failed:',error);$('product-grid').innerHTML='<div class="empty-products"><strong>Products could not load right now.</strong><p>Please refresh the page or contact HBWellness for assistance.</p></div>'}renderCart()}
function renderExpandableList(host,rows,renderItem,emptyHtml,type){
  const buttonId=type==='testimonial'?'testimonial-see-more':'review-see-more';
  let toggle=document.getElementById(buttonId);
  if(!toggle){toggle=document.createElement('button');toggle.type='button';toggle.id=buttonId;toggle.className='hb-see-more';toggle.addEventListener('click',()=>{host.dataset.expanded=host.dataset.expanded!=='true'?'true':'false';draw()});host.insertAdjacentElement('afterend',toggle)}
  function draw(){
    const expanded=host.dataset.expanded==='true';
    host.innerHTML=rows.length?rows.slice(0,expanded?rows.length:3).map(renderItem).join(''):emptyHtml;
    toggle.hidden=rows.length<=3;
    toggle.textContent=expanded?'Show less':'See more';
    toggle.setAttribute('aria-expanded',String(expanded));
  }
  host.dataset.expanded='false';
  draw();
}
async function loadStoriesAndReviews(){
  const storyHost=$('testimonial-list');
  if(storyHost){
    try{
      const response=await fetch('/content/testimonials.json');
      if(!response.ok)throw new Error('Testimonials request returned '+response.status);
      const data=await response.json();
      const rows=(data.testimonials||[]).filter(item=>item&&item.active!==false).map((item,index)=>({...item,_originalIndex:index,_sortDate:Date.parse(item.created_at||item.published_at||item.updated_at||item.date||'')||0})).sort((a,b)=>b._sortDate-a._sortDate||b._originalIndex-a._originalIndex);
      renderExpandableList(storyHost,rows,t=>'<article class="hb-testimonial"><p class="eyebrow">'+esc(t.timeframe||'CUSTOMER STORY')+'</p><h3>'+esc(t.title||'Customer experience')+'</h3><p>'+esc(t.story||'')+'</p><strong>'+esc(t.customer_name||'HBWellness customer')+'</strong><div class="hb-before-after">'+(t.before_image?'<figure><button class="hb-testimonial-image-button" type="button" data-testimonial-image="'+esc(t.before_image)+'" data-image-alt="Before photo"><img loading="lazy" src="'+esc(t.before_image)+'" alt="Before photo"><span class="hb-image-expand" aria-hidden="true">↗ View full image</span></button><figcaption>'+esc(t.before_caption||'Before')+'</figcaption></figure>':'')+(t.after_image?'<figure><button class="hb-testimonial-image-button" type="button" data-testimonial-image="'+esc(t.after_image)+'" data-image-alt="After photo"><img loading="lazy" src="'+esc(t.after_image)+'" alt="After photo"><span class="hb-image-expand" aria-hidden="true">↗ View full image</span></button><figcaption>'+esc(t.after_caption||'After')+'</figcaption></figure>':'')+'</div></article>','<p class="empty-products">Customer stories will appear here soon.</p>','testimonial');
    }catch(error){
      console.error('HBWellness testimonials loading failed:',error);
      storyHost.innerHTML='<p class="empty-products">Customer stories are temporarily unavailable. Please refresh shortly.</p>';
    }
  }
  const host=$('review-list');
  if(host){
    try{
      const response=await fetch('/api/reviews');
      if(!response.ok)throw new Error('Reviews request returned '+response.status);
      const data=await response.json();
      const rows=(data.reviews||[]).map((item,index)=>({...item,_originalIndex:index,_sortDate:Date.parse(item.created_at||item.date||'')||0})).sort((a,b)=>b._sortDate-a._sortDate||b._originalIndex-a._originalIndex);
      $('review-summary').innerHTML='<strong>'+Number(data.average||0).toFixed(1)+'/5</strong><span>'+Number(data.count||0)+' customer reviews</span>';
      renderExpandableList(host,rows,v=>'<article class="hb-review"><div class="hb-review-stars">'+('★'.repeat(v.rating))+('☆'.repeat(5-v.rating))+'</div><p>'+esc(v.feedback)+'</p><strong>'+esc(v.display_name||'Customer')+'</strong><small>'+esc(v.created_at||'')+'</small></article>','<p class="empty-products">Be the first to share a review.</p>','review');
    }catch(error){
      console.error('HBWellness reviews loading failed:',error);
      $('review-summary').textContent='Reviews are temporarily unavailable.';
      host.innerHTML='<p class="empty-products">Reviews could not load right now. Please refresh shortly.</p>';
    }
  }
}
document.addEventListener('click',event=>{const trigger=event.target.closest('[data-testimonial-image]');if(!trigger)return;const dialog=document.getElementById('testimonial-image-lightbox');const image=document.getElementById('testimonial-image-full');const caption=document.getElementById('testimonial-image-caption');if(!dialog||!image)return;image.src=trigger.dataset.testimonialImage;image.alt=trigger.dataset.imageAlt||'Customer story photo';if(caption)caption.textContent=trigger.closest('figure')?.querySelector('figcaption')?.textContent||'';if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')});
document.addEventListener('DOMContentLoaded',()=>{const dialog=document.getElementById('testimonial-image-lightbox');const close=document.getElementById('testimonial-image-close');const image=document.getElementById('testimonial-image-full');if(close)close.addEventListener('click',()=>dialog?.close());if(dialog){dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});dialog.addEventListener('close',()=>{if(image)image.removeAttribute('src')})}});
document.addEventListener('DOMContentLoaded',()=>{
  init();
  loadStoriesAndReviews();
  const form=$('review-form');
  if(!form)return;
  const ratingPreview=$('review-rating-preview');
  const ratingInputs=[...form.querySelectorAll('input[name="rating"]')];
  const updateRatingPreview=()=>{
    const selected=Number(form.querySelector('input[name="rating"]:checked')?.value||0);
    ratingInputs.forEach(input=>input.closest('label')?.classList.toggle('is-selected',Number(input.value)<=selected));
    if(ratingPreview)ratingPreview.textContent=selected?selected+' out of 5 stars — '+('★'.repeat(selected))+('☆'.repeat(5-selected)):'Select a rating (1–5 stars)';
  };
  ratingInputs.forEach(input=>input.addEventListener('change',updateRatingPreview));
  form.addEventListener('reset',()=>requestAnimationFrame(updateRatingPreview));
  updateRatingPreview();
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const data=new FormData(form),button=form.querySelector('[type=submit]'),message=$('review-message');
    button.disabled=true;
    button.textContent='Submitting…';
    message.textContent='';
    try{
      const response=await fetch('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customer_name:data.get('customerName'),rating:Number(data.get('rating')),feedback:data.get('feedback'),display_name_consent:data.get('displayName')==='on'})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Could not submit review.');
      form.reset();
      message.textContent='Thank you. Your review has been received and is now live on HBWellness.';
      await loadStoriesAndReviews();
    }catch(error){
      message.textContent=error.message||'Could not submit review.';
    }finally{
      button.disabled=false;
      button.textContent='Submit review';
    }
  });
});
document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-copy-product]');
  if(!button)return;
  const link=location.origin+'/product/'+encodeURIComponent(button.dataset.copyProduct);
  try{
    await navigator.clipboard.writeText(link);
    button.textContent='Copied';
    setTimeout(()=>button.textContent='Copy',1400);
  }catch{
    prompt('Copy product link',link);
  }
});
})();