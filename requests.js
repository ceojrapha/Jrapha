/* 17 Dec (Cedric): "Request your size" on pieces that are out of stock or still being counted,
   and a "next season's sizes" poll. Sends to the J. Rapha size requests Google Sheet once
   JR_REQUEST_URL is set; until then it opens an email to the shop instead. */
window.JR_REQUEST_URL = window.JR_REQUEST_URL || "";
(function(){
 var SHOP='ceo.jrapha@gmail.com';
 var ALL=['0–3m','3–6m','6–9m','9–12m','6–12m','12–18m','18–24m','2–3y','3–4y','4–5y','5–6y','6–7y','8–10y'];
 var css='.jr-rq{margin:14px 0 4px;padding:14px;border:1px solid #d9cfc0;background:#fbf9f5;font:14px/1.45 Jost,sans-serif;color:#30291F}'+
  '.jr-rq b{font-weight:500}.jr-rq p{margin:0 0 10px}.jr-rq .row{display:flex;gap:8px;flex-wrap:wrap}'+
  '.jr-rq select,.jr-rq input{min-height:44px;font:16px Jost,sans-serif;padding:0 10px;border:1px solid #b9ab97;background:#fff;color:#30291F;flex:1 1 140px;min-width:0}'+
  '.jr-rq button,.jr-poll button.go{min-height:44px;padding:0 18px;border:0;background:#30291F;color:#FBF9F5;font:12px Jost,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}'+
  '.jr-rq .ok{color:#4F6B45;font-weight:500}.jr-rq-link{background:none;border:0;padding:6px 0;color:#8A7458;text-decoration:underline;font:13px Jost,sans-serif;cursor:pointer}'+
  '.jr-pill{position:fixed;left:16px;bottom:16px;z-index:50;min-height:44px;padding:0 16px;border:1px solid #30291F;background:#FBF9F5;color:#30291F;font:12px Jost,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 18px rgba(48,41,31,.15)}'+
  '.jr-poll{border:0;padding:0;max-width:min(440px,92vw);background:#FBF9F5;color:#30291F;font:15px/1.5 Jost,sans-serif}'+
  '.jr-poll form{padding:22px}.jr-poll h3{font:500 24px "Cormorant Garamond",Georgia,serif;margin:0 0 6px}.jr-poll .chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 14px}'+
  '.jr-poll label.c{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid #b9ab97;cursor:pointer}.jr-poll label.c:has(input:checked){background:#30291F;color:#FBF9F5}'+
  '.jr-poll input[type=email]{width:100%;min-height:44px;font:16px Jost,sans-serif;padding:0 10px;border:1px solid #b9ab97;margin:6px 0 14px;box-sizing:border-box}'+
  '.jr-poll .x{float:right;background:none;border:0;font-size:22px;cursor:pointer;color:#30291F;min-width:44px;min-height:44px}';
 var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
 function send(data,done){
  data.when=new Date().toLocaleString('en-GB');
  if(window.JR_REQUEST_URL){
   fetch(window.JR_REQUEST_URL,{method:'POST',mode:'no-cors',body:new URLSearchParams(data)}).then(function(){done(true)},function(){done(false)});
  }else{
   var body=Object.keys(data).map(function(k){return k+': '+data[k]}).join('\n');
   location.href='mailto:'+SHOP+'?subject='+encodeURIComponent('J. Rapha '+(data.type==='poll'?'sizes for next season':'size request: '+data.piece))+'&body='+encodeURIComponent(body);
   done(true);
  }
 }
 function box(p,open){
  var sizes=ALL.map(function(z){return '<option>'+z+'</option>'}).join('');
  var w=document.createElement('div');w.className='jr-rq';w.id='jrRq';
  w.innerHTML='<p><b>Want '+esc(p.name)+' in your size?</b> Tell us the size and we\'ll email you first when it\'s ready. Every piece is handmade, so your request helps us decide what to make next.</p>'+
   '<form class="row"><select required aria-label="Size wanted"><option value="">Size wanted</option>'+sizes+'</select>'+
   '<input type="email" required placeholder="Your email" aria-label="Your email" autocomplete="email"><button>Request my size</button></form>';
  if(!open){var a=document.createElement('button');a.type='button';a.className='jr-rq-link';a.textContent='Size not here? Request it';a.onclick=function(){a.replaceWith(w)};return a}
  return w;
 }
 function hook(el){
  var f=el.querySelector?el.querySelector('form'):null;if(!f)return;
  f.addEventListener('submit',function(e){e.preventDefault();var s=f.querySelector('select').value,m=f.querySelector('input').value;
   var btn=f.querySelector('button');btn.disabled=true;
   send({type:'size',piece:cur.name+(cur.fab&&/sleeve/i.test(cur.fab)?' ('+cur.fab+')':''),size:s,email:m},function(){f.outerHTML='<p class="ok">Thank you. We\'ve noted '+esc(s)+' for you and will email '+esc(m)+' when it\'s ready.</p>'})});
 }
 try{
  var p0=open;window.open=function(id){p0(id);try{
   var old=document.getElementById('jrRq');if(old)old.remove();var oldL=document.querySelector('.jr-rq-link');if(oldL)oldL.remove();
   var d=document.getElementById('dSizes'),p=cur,need=p.soon||soldOut(p);
   var el=box(p,need);d.parentNode.insertBefore(el,d.nextSibling);
   if(need)hook(el);else el.addEventListener('click',function(){setTimeout(function(){var b=document.getElementById('jrRq');if(b){hook(b);var s=b.querySelector('select');s&&s.focus()}},0)});
  }catch(e){}};
 }catch(e){}
 /* next season's sizes poll */
 var done=false;try{done=localStorage.getItem('jr-poll')==='1'}catch(e){}
 if(done)return;
 var pill=document.createElement('button');pill.className='jr-pill';pill.type='button';pill.textContent='Help choose next season\u2019s sizes';
 var dl=document.createElement('dialog');dl.className='jr-poll';
 var ages=['0–3m','3–6m','6–12m','12–18m','18–24m','2–3y','3–4y','4–5y','5–6y','6–7y','8–10y'];
 dl.innerHTML='<form><button type="button" class="x" aria-label="Close">\u00d7</button><h3>Next season, made for your little one</h3>'+
  '<p>Every J. Rapha piece is handmade in small numbers. Tell us the sizes you\u2019ll need and we\u2019ll make more of them.</p>'+
  '<b>Sizes you\u2019ll need</b><div class="chips">'+ages.map(function(a){return '<label class="c"><input type="checkbox" value="'+a+'">'+a+'</label>'}).join('')+'</div>'+
  '<b>Shopping for</b><div class="chips">'+['Girls','Boys','Both'].map(function(a){return '<label class="c"><input type="radio" name="g" value="'+a+'">'+a+'</label>'}).join('')+'</div>'+
  '<b>Email</b> <span style="color:#6F6756">(optional, to hear first when they\u2019re ready)</span><input type="email" autocomplete="email">'+
  '<button class="go">Send</button><p class="msg" style="margin:10px 0 0"></p></form>';
 document.body.appendChild(pill);document.body.appendChild(dl);
 pill.onclick=function(){try{dl.showModal()}catch(e){}};
 dl.querySelector('.x').onclick=function(){dl.close()};
 dl.querySelector('form').addEventListener('submit',function(e){e.preventDefault();
  var sz=[].slice.call(dl.querySelectorAll('input[type=checkbox]:checked')).map(function(i){return i.value});
  var g=dl.querySelector('input[name=g]:checked');var m=dl.querySelector('input[type=email]').value;
  if(!sz.length){dl.querySelector('.msg').textContent='Pick at least one size.';return}
  send({type:'poll',piece:'',size:sz.join(', '),email:m,group:g?g.value:''},function(){
   try{localStorage.setItem('jr-poll','1')}catch(e){}
   dl.querySelector('form').innerHTML='<h3>Thank you</h3><p>We\u2019ll make more in '+esc(sz.join(', '))+'.</p><button type="button" class="go">Close</button>';
   dl.querySelector('.go').onclick=function(){dl.close()};pill.remove();});
 });
})();
