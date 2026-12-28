/* Links, days and rules live in settings.js. The order form is made for Netlify Forms. */

let tt;const toast=s=>{const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)};
const store={get(k){try{return JSON.parse(localStorage.getItem('bm-'+k))}catch{return null}},set(k,v){try{localStorage.setItem('bm-'+k,JSON.stringify(v))}catch{}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const D=id=>$('#'+id),openD=id=>{$$('dialog[open]').forEach(d=>d.close());D(id).showModal();ON[id]?.()},closeD=()=>$$('dialog[open]').forEach(d=>d.close());
let again='';const ON={basket:()=>drawBasket(),shop:()=>{again='';SHOP.open()},prog:()=>booth(),studio:()=>step(1)};
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-open]');if(!b)return;if(b.matches('.x,.cl')){const d=b.closest('dialog');d.close();if(d.id==='basket'&&again){const t=again;again='';closeD();D('shop').showModal();SHOP.open(t);return}}if(b.dataset.open){if(b.dataset.open!=='shop'||entered||!b.closest('#hero'))openD(b.dataset.open);else openD('shop')}if(b.dataset.go!=null){closeD();goRoom(+b.dataset.go)}});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));

/* ---------- buttons: a soft light follows the hand ---------- */
document.addEventListener('pointermove',e=>{const b=e.target.closest?.('.btn,.x,.bk');if(b){const r=b.getBoundingClientRect();b.style.setProperty('--gx',(e.clientX-r.left)/r.width*100+'%');b.style.setProperty('--gy',(e.clientY-r.top)/r.height*100+'%')}},{passive:true});

/* ---------- entrance: the gate is open, everybody walks in on foot ---------- */
let entered=false;const hero=$('#hero'),pad=$('#pad'),hint=$('#hint');if(!HOUSE.can)document.body.classList.add('still');
const away=()=>{if(hero.gone)return;hero.gone=true;hero.style.opacity=0;setTimeout(()=>{hero.hidden=true;lift()},500);lift()};
$('#enter').onclick=()=>{away();if(!HOUSE.ready||HOUSE.flat){flat();return}goRoom(0)};
// the circle to walk with, as arrows or as a joystick. The joystick goes faster when you lean it further
HOUSE.pad??={f:0,t:0};const ring=$('.ring',pad),lean=(x,y)=>{const d=Math.hypot(x,y);if(by==='arrows'){const g=v=>d>.25&&Math.abs(v)/d>.5?Math.sign(v):0;ring.dataset.f=HOUSE.pad.f=-g(y);ring.dataset.t=HOUSE.pad.t=g(x);ring.classList.toggle('on',held!=null);return}const k=d>1?1/d:1;x*=k;y*=k;ring.style.setProperty('--kx',x*30+'px');ring.style.setProperty('--ky',y*30+'px');const soft=v=>Math.abs(v)<.2?0:Math.sign(v)*(Math.abs(v)-.2)/.8;if(HOUSE.pad){HOUSE.pad.f=-soft(y);HOUSE.pad.t=soft(x)}ring.classList.toggle('on',held!=null)};
let by='arrows',held=null,since=0;const aim=e=>{const r=ring.getBoundingClientRect(),q=r.width/2*.62;lean((e.clientX-r.left-r.width/2)/q,(e.clientY-r.top-r.height/2)/q)};
ring.addEventListener('pointerdown',e=>{if(held!=null)return;held=e.pointerId;since=performance.now();ring.setPointerCapture(held);aim(e)});
ring.addEventListener('pointermove',e=>{if(e.pointerId===held)aim(e)});
const letGo=e=>{if(e.pointerId!==held)return;held=null;setTimeout(()=>{if(held==null)lean(0,0)},Math.max(0,240-performance.now()+since))};for(const v of['pointerup','pointercancel','lostpointercapture'])ring.addEventListener(v,letGo);
ring.addEventListener('contextmenu',e=>e.preventDefault());
const by_=(v,mine)=>{lean(0,0);by=v;ring.classList.toggle('joy',v==='joy');$$('#sw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.by===v));lean(0,0);$('span',hint).textContent=mine?`Use the ${v==='joy'?'joystick':'arrows'}, or`:'Choose arrows or joystick, or';lift()};
$('#sw').onclick=e=>{const v=e.target.closest('button')?.dataset.by;if(v){by_(v,true);store.set('move',v)}};
// one line at the very beginning of a visit. It goes after the first own steps, or by itself, and does not come back
const once=k=>{try{if(k)sessionStorage.mqhint=1;return sessionStorage.mqhint}catch{}};let hintAt=0,calm_=0,own_=0;
const tell=v=>{hint.classList.toggle('off',!v);if(v){hintAt=performance.now();once(1)}else hintAt=-1;lift()};
// it never covers the words or the buttons: when they need the corner, it moves up
function lift(){const s=$('#stage').getBoundingClientRect(),h_=!hint.classList.contains('off'),w=Math.max(ring.offsetWidth,h_?hint.offsetWidth:0)+30,o=[!hero.gone&&!hero.hidden&&hero,!bar.classList.contains('off')&&bar].filter(Boolean).map(e=>[e,e.offsetLeft+(e===bar?e.offsetWidth/2:e.offsetWidth),e.offsetHeight,parseFloat(getComputedStyle(e).bottom)||0]).filter(q=>q[1]>s.width-w-14);pad.style.bottom=o.length?Math.max(...o.map(q=>q[2]+q[3]))+14+(h_?hint.offsetHeight+14:0)+'px':'';TUNE.lift(s)}
new ResizeObserver(()=>lift()).observe($('#stage'));

/* ---------- rooms ---------- */
const bar=$('#bar');function setBar(t,p,bs,quiet){bar.classList.toggle('quiet',!!quiet);if(!t){bar.classList.add('off');lift();return}away();bar.children[0].children[0].textContent=t;bar.children[0].children[1].textContent=p||'';const q=bar.children[1];q.innerHTML='';(bs||[]).forEach(([l,f],i)=>{const b=document.createElement('button');b.className='btn'+(i?'':' gold');b.textContent=l;b.onclick=f;q.append(b)});bar.classList.remove('off');lift()}
// people see where they are. In a room there are only its buttons, and in the foyer and outside nothing at all
const ROOMBAR=[()=>setBar(),
 ()=>setBar(hallName('p','The art room'),'Our posters, on real walls. The empty gold frame at the far end is yours.',[['Make my posts',()=>openD('studio')],...hallBtn('p',1),['Walk to my frame',toFrame]],true),
 ()=>setBar('The cinema','Reels and videos on the big screen. Tickets are on the house.',[['Choose a movie',()=>openD('prog')]],true),
 ()=>setBar(hallName('t','The showroom'),'Website styles, all alive on the walls. Press the one you like.',[['Try the first one',()=>pickSite(HOUSE.halls.t*HOUSE.fit('t'))],...hallBtn('t',3)],true),
 ()=>setBar()];
const goRoom=r=>{const f=()=>HOUSE.ready?HOUSE.go(r):flat(r);away();if(!entered)f();else{if(HOUSE.play)stopFilm();if(HOUSE.ready&&HOUSE.room===r&&!HOUSE.sitting()){HOUSE.go(r);ROOMBAR[r]()}else f()}};
const toFrame=()=>{HOUSE.walk(1,HOUSE.tall()?-32:-33.4,-4,-PI/2,.1);setBar('This frame is empty','Put your project here.',[['Put mine in it',()=>{closeD();again='';D('shop').showModal();SHOP.open('posts')}]])};
// without 3D, the same rooms open as pages
const flat=r=>{setBar('Welcome in','Your browser cannot show the 3D house, but everything inside is open.',[['Posters',()=>showPoster(0)],['Make my posts',()=>openD('studio')],['Websites',()=>openSite(0)],['Shop',()=>openD('shop')]]);if(r===1)openD('studio');if(r===3)openSite(0);if(r===2)openD('shop')};
HOUSE.onroom=(r,soon)=>{if(r===3)walls();else SITES.forEach(s=>s.tv?.pause());if(!entered)return;$$('.rooms [data-go]').forEach(b=>+b.dataset.go===r?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));if(!soon&&!HOUSE.play)ROOMBAR[r]()};
const tip=$('#tip');HOUSE.onhover=(h,x,y)=>{HOUSE.peek=h?.k==='door'&&h.to?h.to:0;const say=h&&h.t&&!HOUSE.sipping?.()&&h.k!=='door'&&h.k!=='gate';tip.style.opacity=say?1:0;if(say){tip.textContent=h.t;tip.style.transform=`translate(${Math.min(x+16,innerWidth-tip.offsetWidth-10)}px,${y+18}px)`}};
// more pictures than frames: the room goes on in the next hall, behind the curtain
const hallName=(k,t)=>{const n=HOUSE.count(k);return n>1?`${t}, hall ${HOUSE.halls[k]+1} of ${n}`:t},hallBtn=(k,r)=>HOUSE.count(k)>1?[['Next hall',()=>hall(k,r,(HOUSE.halls[k]+1)%HOUSE.count(k))]]:[];
let moving=false;async function hall(k,r,n,then){if(moving)return;moving=true;const d=$('#drape');tvOff();setBar();d.classList.add('on');await new Promise(q=>setTimeout(q,calm?0:850));SITES.forEach(s=>s.tv?.pause());await Promise.race([HOUSE.hang(k,n),new Promise(q=>setTimeout(q,9000))]);HOUSE.jump(r);await new Promise(q=>setTimeout(q,calm?0:250));d.classList.remove('on');moving=false;if(k==='t')walls();then?then():ROOMBAR[r]()}
const pickSite=(i,slot)=>{if(slot==null){const n=Math.floor(i/HOUSE.fit('t'));if(n!==HOUSE.halls.t)return hall('t',3,n,()=>pickSite(i));slot=HOUSE.slot('t',i)}
  const s=SITES[i],p=[[-4.6,-13.2,-PI/2],[-4.6,-18.6,-PI/2],[-3.9,-24.2,0],[3.9,-24.2,0],[4.6,-18.6,PI/2],[4.6,-13.2,PI/2]][slot];HOUSE.walk(3,p[0],p[1],p[2],.2);setBar(s.n,s.l,[['Open it',()=>openSite(i)],['Next style',()=>pickSite((i+1)%SITES.length)]])};
HOUSE.onpick=h=>{if(!h)return;if(h.k==='gate'){goRoom(h.room?0:4);return}if(h.k==='door')goRoom(h.to);
  else if(h.k==='poster'){const n=HOUSE.at('p',h.i),a=ART[n];{const b=HOUSE.tall()?1:0;HOUSE.walk(1,h.at[0]-Math.sin(h.yaw)*b,h.at[2]+Math.cos(h.yaw)*b,h.yaw,.12)};setBar(a.t,a.l,[['Make mine like this',()=>openD('studio')],['See it big',()=>showPoster(n)]])}
  else if(h.k==='yours')toFrame();else if(h.k==='shop')openD('shop');else if(h.k==='logo')goRoom(4);
  else if(h.k==='tower'){tip.style.opacity=0;HOUSE.walk(0,0,2.12,0,-.02,()=>{const cheers=()=>toast('Cheers. This one is on us.');if(!HOUSE.sip?.(w=>{if(w==='cheers')cheers();else TUNE.clink(w==='take')}))cheers()})}
  else if(h.k==='guest'){toast(h.say);if(h.shop)setTimeout(()=>openD('shop'),900)}
  else if(h.k==='site')pickSite(HOUSE.at('t',h.i),h.i);
  else if(h.k==='film'){const n=HOUSE.at('f',h.i);toggleFilm(n);const f=FILMS[n];setBar(f.t,queue.includes(n)?'It is on tonight\'s programme.':'Taken off tonight\'s programme.',[['To the ticket booth',()=>openD('prog')]])}
  else if(h.k==='seat'){if(HOUSE.play)return;seatId=h.id;HOUSE.sit(h.id);setBar('Seat '+h.id,'Good choice. What are we watching?',[['Choose a movie',()=>openD('prog')],['Stand up',()=>{HOUSE.stand();ROOMBAR[2]()}]])}};

/* ---------- posters ---------- */
let pi=0;const showPoster=i=>{pi=mod(i,ART.length);const a=ART[pi],im=$('#box img');im.src=a.src;im.alt=`${a.t} poster. ${a.l}`;if(!D('box').open)openD('box')};
$$('#box .a').forEach(b=>b.onclick=()=>showPoster(pi+ +b.dataset.s));D('box').addEventListener('keydown',e=>{if(e.key==='ArrowRight')showPoster(pi+1);if(e.key==='ArrowLeft')showPoster(pi-1)});$('#bmine').onclick=()=>openD('studio');

/* ---------- posts: photos, vibe, note, basket ---------- */
const sample=new Image();sample.src='art/sample.jpg';let photos=[],count=9,vibe=0,big_=0,st=1;
const shots=()=>photos.length?photos:[sample];
const brand=()=>{BR={n:$('#pname').value.trim()||(photos.length?'Your name':'Midnight'),l:$('#pline').value.trim()||(photos.length?'':'No explanation.')}};
function step(n){st=n;brand();[1,2,3].forEach(i=>$('#st'+i).hidden=i!==n);$('#steps').innerHTML=['Your product','Your vibe','Your posts'].map((s,i)=>i+1===n?`<b>${s}</b>`:`<span>${s}</span>`).join('');D('studio').scrollTop=0;if(n===1)thumbs();if(n===2)drawVibes();if(n===3)drawMine()}
$$('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step));
function thumbs(){$$('#nums button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===count));$('#phs').textContent=photos.length?`${photos.length} of ${count} added. They stay on your device until you send your order.`:`One is enough, or up to ${count}. They stay on your device until you send your order.`;$('#ph').innerHTML=photos.map(p=>`<i style="background-image:url(${p.src})"></i>`).join('')}
$('#nums').onclick=e=>{const b=e.target.closest('button');if(b){count=+b.dataset.n;photos=photos.slice(0,count);thumbs()}};
const read=f=>new Promise(r=>{if(!f.type.startsWith('image/'))return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>{toast('One photo did not open. Try a JPG or PNG.');r(null)};i.src=URL.createObjectURL(f)});
async function take(fs){const l=(await Promise.all([...fs].slice(0,9).map(read))).filter(Boolean);if(!l.length)return;photos=[...photos,...l].slice(-count);pic=photos[0];thumbs();if(st>1)step(st)}
$('#file').onchange=e=>{take(e.target.files);e.target.value=''};const dz=$('#drop');for(const v of['dragover','dragleave','drop'])dz.addEventListener(v,e=>{e.preventDefault();dz.classList.toggle('over',v==='dragover');if(v==='drop')take(e.dataTransfer.files)});
function feed(cv_,v,w){const cw=w/3,ch=cw*1.25,r=count/3;cv_.width=w;cv_.height=ch*r;const c=cv_.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,w,ch*r);for(let i=0;i<count;i++)post(c,VIBES[v],i,shots(),(i%3)*cw+(i%3?1.5:0),Math.floor(i/3)*ch+(i>2?1.5:0),cw-1.5,ch-1.5)}
const hd=()=>`<span class="hd"><span class="av" style="background-image:url(${shots()[0].src})"></span><span>${esc(nm().toLowerCase().replace(/\s+/g,'.'))}<small>${count} posts</small></span></span>`;
function drawVibes(){$('#vibes').innerHTML=VIBES.map((v,i)=>`<button data-v="${i}"><span class="phone">${hd()}<canvas></canvas></span><h3>${v.n}</h3><p>${v.l}</p></button>`).join('');$$('#vibes canvas').forEach((c,i)=>setTimeout(()=>feed(c,i,540),i*25))}
$('#vibes').onclick=e=>{const b=e.target.closest('button');if(b){vibe=+b.dataset.v;big_=0;step(3)}};
const bigc=$('#big'),bx=bigc.getContext('2d'),bn_=mk(864,1080),bo=mk(864,1080),bcut=cutGlass(864,1080,[520,470],0,9);let bt=0;
function hang(anim){if(anim&&!calm){bo.getContext('2d').drawImage(bigc,0,0);bt=performance.now()}post(bn_.getContext('2d'),VIBES[vibe],big_,shots(),0,0,864,1080);bx.setTransform(1,0,0,1,0,0);if(!bt)bx.drawImage(bn_,0,0);HOUSE.setYours?.(bn_)}
function drawMine(){const v=VIBES[vibe];$('#vt').textContent=v.n+' suits you';$('#st3 .hd').outerHTML=hd();feed($('#feed'),vibe,720);hang();$('#padd').textContent=`Add these ${count} posts`}
$('#feed').onclick=e=>{const r=e.target.getBoundingClientRect(),c=Math.floor((e.clientX-r.left)/r.width*3),w=Math.floor((e.clientY-r.top)/r.height*count/3);const i=clamp(w*3+c,0,count-1);if(i!==big_){big_=i;hang(true)}};
const small_=c=>{const s=mk(148,184);s.getContext('2d').drawImage(c,0,0,148,184);return s.toDataURL('image/jpeg',.8)};
$('#padd').onclick=async()=>{const id=uid();if(photos.length)await keep(id,photos);put({k:'posts'+count,id,ph:photos.length,t:`${count} posts`,d:`${VIBES[vibe].n} vibe`+($('#pname').value.trim()?` for ${nm()}`:''),q:$('#pnote').value.trim(),im:small_(bn_)});$('#pnote').value='';if(HOUSE.ready&&entered){toFrame();setBar('Look, it is hanging','Your post is in the gold frame. We will design the real set for you.',[['Open my basket',()=>openD('basket')],['Keep shopping',()=>ROOMBAR[1]()]])}};

/* ---------- prices, set backstage ---------- */
const KINDS=['posts3','posts6','posts9','reel5','reel10','reel15','name','website','all'];SET.price={};SET.cur='€';
function tariff(s){if(!s)return;SET.cur=s.cur||'€';for(const k of KINDS){if(s.p?.[k]!=null&&s.p[k]!=='')SET.price[k]=+s.p[k];if(s.w?.[k])SET.whop[k]=s.w[k];if(s.d?.[k])SET.ready[k]=String(s.d[k])}if(s.note)SET.note=s.note;if(s.changes!=null&&s.changes!=='')SET.changes=+s.changes;if(s.refund)SET.refund=s.refund;for(const p of['posts','reel','site'])for(const k of['t','l','g','m'])if(s.tx?.[p]?.[k])SET.text[p][k]=s.tx[p][k];if(Array.isArray(s.off))SET.off=s.off}
const cash=n=>{const t=Number.isInteger(n)?String(n):n.toFixed(2);return SET.cur==='лв'?t+' лв':SET.cur+t},price=k=>SET.price[k]!=null?cash(SET.price[k]):'';
const total=l=>{const p=l.map(b=>SET.price[kind(b)]);return p.length&&p.every(x=>x!=null)?cash(Math.round(p.reduce((a,b)=>a+b,0)*100)/100):''};
/* ---------- basket ---------- */
let basket=store.get('basket');if(!Array.isArray(basket))basket=[];
const uid=()=>Math.random().toString(36).slice(2,10);
// the estimate in her own words; a bare number still reads well
const est=(k,short)=>{const v=String(SET.ready[k]||'5 to 7 working days').trim(),t=/^\d+$/.test(v)?`about ${v} working ${v==='1'?'day':'days'}`:v;return short?t.replace(/^about /,'').replace(' working',''):t};
const kind=b=>b.k||(/^(\d) posts/.test(b.t)?'posts'+b.t[0]:/(\d+) second/.test(b.t)?'reel'+b.t.match(/(\d+) second/)[1]:/Website/.test(b.t)?'website':/All/.test(b.t)?'all':'name');
// photos wait in the visitor's own browser until the order is sent
const dbs=()=>new Promise((r,j)=>{const q=indexedDB.open('marque',1);q.onupgradeneeded=()=>q.result.createObjectStore('ph');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}),mem={};
const dbx=async(m,f)=>{const d=await dbs();return new Promise((r,j)=>{const q=f(d.transaction('ph',m).objectStore('ph'));q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})};
const shrink=(im,s,q)=>new Promise(r=>{const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=Math.min(1,s/Math.max(w,h)),c=mk(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);c.toBlob(r,'image/jpeg',q)});
const keep=async(id,ims,add)=>{const l=(await Promise.all(ims.map(i=>shrink(i,2000,.88)))).filter(Boolean),o=add?await kept(id):[];mem[id]=[...o,...l];try{await dbx('readwrite',s=>s.put(mem[id],id))}catch{}},kept=async id=>{if(mem[id])return mem[id];try{return mem[id]=await dbx('readonly',s=>s.get(id))||[]}catch{return[]}},lose=async id=>{delete mem[id];try{await dbx('readwrite',s=>s.delete(id))}catch{}};
const keepFiles=async(id,l)=>{const o=[...await kept(id),...l];mem[id]=o;try{await dbx('readwrite',s=>s.put(o,id))}catch{}};
const allFiles=async()=>{const o=[];for(const b of basket)if(b.id)for(const p of await kept(b.id))o.push(p);return[...o,...await kept('order')]},allPhotos=async()=>(await allFiles()).filter(b=>!isV(b));
const badge=()=>$('#bn').textContent=basket.length;
function put(it){basket.push(it);store.set('basket',basket);badge();if($('#shop').open){for(const d of['view','own'])if(D(d).open)D(d).close();SHOP.added(kind(it));return}closeD();openD('basket')}
let shown_=[];const count_=l=>{const v=l.filter(isV).length,n=l.length-v;return[n&&`${n} ${n===1?'photo':'photos'}`,v&&`${v} ${v===1?'video':'videos'}`].filter(Boolean).join(' and ')};
async function phCount(){const l=await allFiles();$('#opt').textContent=l.length?'Add more photos or videos':'Add photos or videos';$('#ops').textContent=l.length?`${count_(l)} ${l.length===1?'goes':'go'} with your order.`:'Your product, your logo, anything we should see. You can also send them later.';shown_.forEach(u=>URL.revokeObjectURL(u));shown_=l.slice(0,9).map(b=>URL.createObjectURL(b));$('#opv').innerHTML=shown_.map((u,i)=>isV(l[i])?`<i><video src="${u}#t=0.1" muted playsinline preload="metadata"></video></i>`:`<i style="background-image:url(${u})"></i>`).join('');
  for(const[i,b]of basket.entries()){const n=b.id&&count_(await kept(b.id)),e=$(`#items [data-x="${i}"]`);if(e&&n)e.textContent=n}}
const dress=(b,i)=>{const[a,q]=b.d.split(/\.? ?Your idea: /),w=b.q||q;return(a?`<p>${esc(a)}</p>`:'')+(w&&!b.ask?`<p class="q">${esc(w)}</p>`:`<textarea data-q="${i}" rows="2" maxlength="800" aria-label="Your idea for ${esc(b.t)}" placeholder="Tell us your idea in a few words">${esc(b.q||'')}</textarea><p class="need" role="alert"></p>`)+`<div class="ex">${(b.ln||[]).map(l=>`<span>${esc(l)}</span>`).join('')}<span data-x="${i}"></span></div>`};
function drawBasket(){const m=basket.length,pays=basket.filter(b=>link(kind(b))).length;$('#bthx').hidden=true;$('#bnow').hidden=false;$('#omsgbox').hidden=true;$('#order').hidden=!m;$('#blead').textContent=m?'Tell us where to write and we take it from here.':'';
  $('#items').innerHTML=m?basket.map((b,i)=>`<li><img src="${esc(b.im)}" alt=""><div><b>${esc(b.t)}</b>${dress(b,i)}<em>Estimate: ${esc(est(kind(b)))}</em></div><div class="pr"><span>${price(kind(b))}</span><button data-i="${i}" aria-label="Remove ${esc(b.t)}">Remove</button></div></li>`).join(''):'<li class="none"><b>Nothing in here yet.</b><p>The walls are full of ideas.</p><button class="btn full" data-open="shop">Open the shop</button></li>';
  $('#btot').innerHTML=(total(basket)?`<b>${total(basket)}</b>`:'')+`<span>${!pays?'Nothing to pay now. We write to you first.':pays===m?'You pay by card on the next page. Depending on your country, the total can include tax.':'Some of it you pay on the next page. For the rest we write to you.'}</span>`;
  $('#know').innerHTML=`<p><b>Estimates.</b> ${esc(SET.note)}</p><p><b>Changes.</b> ${SET.changes===1?'1 round is':SET.changes+' rounds are'} included.</p><p><b>Refunds.</b> ${esc(SET.refund)}</p><p><b>Your details.</b> We use your name, email, links and files only to make your order. <a href="/terms" target="_blank">Terms and privacy</a></p><p><b>Questions?</b> Write to <a href="mailto:hello@marque.gallery">hello@marque.gallery</a></p>`;phCount()}
$('#items').onclick=e=>{const b=e.target.closest('[data-i]');if(b){const[x]=basket.splice(+b.dataset.i,1);if(x?.id)lose(x.id);store.set('basket',basket);badge();drawBasket()}};badge();
// something that came here without words, from the cinema for example, asks for them right here
$('#items').oninput=e=>{const t=e.target;if(t.dataset.q===undefined)return;const b=basket[+t.dataset.q];b.q=t.value;b.ask=1;store.set('basket',basket);t.classList.remove('miss');t.nextElementSibling.textContent=''};
const wordless=()=>{const t=$$('#items [data-q]').find(t=>!t.value.trim());if(!t)return false;t.classList.remove('miss');void t.offsetWidth;t.classList.add('miss');t.nextElementSibling.textContent='Write us a few words about this one.';t.focus();return true};
$('#oyes').addEventListener('invalid',e=>{e.preventDefault();const f=e.target,l=f.closest('label');$('#oneed').textContent='Please tick this box, then we can take your order.';if($('#order :invalid')===f){l.scrollIntoView({block:'center'});f.focus({preventScroll:true})}l.classList.remove('miss');void l.offsetWidth;l.classList.add('miss')});$('#oyes').onchange=()=>{$('#oneed').textContent='';$('.yes').classList.remove('miss')};
$('#ofile').onchange=async e=>{const fs=[...e.target.files];e.target.value='';$('#ops').textContent='Packing them';const l=await gather(fs,18);if(l.length)await keepFiles('order',l);phCount()};
const listText=()=>basket.map((b,i)=>`${i+1}. ${b.t}: ${b.d}${b.q?`\n   Their idea: ${b.q}`:''}${(b.ln||[]).map(l=>`\n   Link: ${l}`).join('')}\n   (${[price(kind(b)),'estimate '+est(kind(b))].filter(Boolean).join(', ')})`).join('\n')+(total(basket)?`\nTogether: ${total(basket)}`:'');
// one message to Netlify can hold 8 MB, so photos are packed to fit
async function pack(l){const load=b=>new Promise(r=>{const i=new Image();i.onload=()=>{URL.revokeObjectURL(i.src);r(i)};i.onerror=()=>r(null);i.src=URL.createObjectURL(b)});for(const[s,q]of[[0,0],[1600,.84],[1300,.8],[1000,.74],[800,.68]]){if(s)l=(await Promise.all(l.map(async b=>{const i=await load(b);return i?shrink(i,s,q):null}))).filter(Boolean);if(l.reduce((a,b)=>a+b.size,0)<6.6e6)return l}return l}
const ticketNo=()=>{const d=new Date(),a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(4));return`MQ-${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${[...r].map(v=>a[v%a.length]).join('')}`};
// the whole request goes to Backstage in small pieces, so videos fit too
async function deliver(no,l,say){const P=4.2e6,J=async(way,b,raw)=>{for(let i=0;;i++){let r;try{r=await fetch('/api/ask/'+way,{method:'POST',headers:raw?{'content-type':'application/octet-stream'}:{'content-type':'application/json'},body:raw?b:JSON.stringify(b)});if(r.ok)return await r.json()}catch{}if(i>2||(r&&r.status<500&&r.status!==429))throw Error('stop');await new Promise(q=>setTimeout(q,1200*(i+1)))}};
  try{const{id,sig}=await J('start',{}),files=[],all=l.reduce((a,b)=>a+b.size,0);let done=0;for(const[n,b]of l.slice(0,60).entries()){const k=Math.max(1,Math.ceil(b.size/P));for(let i=0;i<k;i++){if(all>2e6)say(`Sending ${Math.round(done/all*100)}%`);await J(`file?id=${id}&sig=${sig}&n=${n}&i=${i}`,b.slice(i*P,(i+1)*P),true);done+=Math.min(P,b.size-i*P)}files.push({type:b.type.split(';')[0],k,size:b.size})}
    let c=0;const it=[];for(const b of basket){const m=b.id?(await kept(b.id)).length:0;it.push({k:kind(b),t:b.t,d:b.d,q:b.q||'',ln:b.ln||[],p:price(kind(b)),f:Array.from({length:m},(_,i)=>c+i)});c+=m}
    const r=await J('done',{id,sig,no,name:$('#oname').value,email:$('#omail').value,note:$('#omsg').value,total:total(basket),yes:$('#oyes').checked,it,files});return r}catch{return false}}
$('#order').onsubmit=async e=>{e.preventDefault();const f=e.target,box=$('#omsgbox'),btn=$('#osend');if(btn.disabled||wordless())return;if(window.CLOSED&&await CLOSED())return;const no=ticketNo();$('#obasket').value=listText();$('#otick').value=no;$('#osub').value=`New MARQUE order ${no}`;btn.disabled=true;btn.textContent='Packing your order';
  const all=await allPhotos(),ph=await pack(all.slice(0,18)),form=w=>{const d=new FormData(f);for(let i=1;i<19;i++)d.delete('photo'+i);if(w)ph.forEach((b,i)=>d.append('photo'+(i+1),b,`${no}-${i+1}.jpg`));return d};
  const demo=/claude/.test(location.hostname),send=async w=>{try{return(await fetch('/',{method:'POST',body:form(w)})).ok}catch{return false}};btn.textContent='Sending';let ok=false,got=ph.length;
  const every=await allFiles();let safe=false;if(!demo){safe=await deliver(no,every,p=>btn.textContent=p);const v=every.filter(isV).length;$('#obasket').value+=safe?`\n\nEverything is in Backstage, under Requests${every.length?`: ${count_(every)}`:''}.`:v?`\n\nThe ${v===1?'video':'videos'} did not arrive. Please ask for ${v===1?'it':'them'} by email.`:'';btn.textContent='Sending';ok=await send(true);if(!ok&&ph.length){got=0;ok=await send(false)}ok=ok||safe;if(safe)got=every.length}btn.disabled=false;btn.textContent='Send my order';
  if(ok||demo){const t={no,n:$('#oname').value.trim(),e:$('#omail').value.trim(),ph:got,demo,mail:!!safe.mail,pay:safe.pay||'',at:Date.now(),it:basket.map(b=>({t:b.t,k:kind(b)}))};store.set('last',t);if(!demo){for(const b of basket)if(b.id)lose(b.id);lose('order');basket=[];store.set('basket',basket);badge();f.reset()}if(safe.pay){btn.disabled=true;btn.textContent='Opening the payment';location.assign(safe.pay);return}thanks(t);return}
  box.hidden=false;box.innerHTML='<p>The message did not go through. Copy your order and send it to hello@marque.gallery or to us on Instagram.</p>';const t=`Hi MARQUE! I am ${$('#oname').value} (${$('#omail').value}). Order ${no}.\n${listText()}\n${$('#omsg').value}`,b=document.createElement('button'),a=document.createElement('a');b.className='btn full';b.type='button';b.textContent='Copy my order';b.onclick=()=>navigator.clipboard?.writeText(t).then(()=>toast('Copied.'),()=>toast('Copying is blocked here.'));a.className='btn';a.href='https://ig.me/m/by_marque_';a.target='_blank';a.rel='noopener';a.textContent='Open Instagram';const w=document.createElement('div');w.className='row';w.append(b,a);box.append(w);box.scrollIntoView({block:'nearest'})};

/* ---------- thank you: right there in the basket, with the payment when there is one ---------- */
const link=k=>{const u=SET.whop[k]||'';return/^https:\/\//.test(u)?u:''};
function thanks(t,paid){const b=$('#bthx'),n=t.n?', '+esc(t.n):'',pay=t.it.filter(x=>link(x.k)).length;$('#bnow').hidden=true;b.hidden=false;
  b.innerHTML=`<div class="seal"></div><h2>${paid?'Welcome back':'Thank you'}${n}.</h2><p class="big">${t.demo?'This is a preview, so nothing was sent. On the live site the order goes to our email.':paid?'Whop emails you the receipt. As soon as we see your payment, we begin.':t.mail?`Your order is with us. We just sent an email to ${esc(t.e)}. If you do not see it in a minute, look in your spam folder.`:`Your order is with us. We write to ${esc(t.e||'you')} soon${t.ph?'':', and you can answer with your photos'}.`}</p>`+(t.it.length&&!(paid&&t.it.length<2)?`<ul>${t.it.map(x=>`<li><div><b>${esc(x.t)}</b><span>Estimate: ${esc(est(x.k))}</span></div>${link(x.k)?`<a class="btn full" href="${esc(link(x.k))}" target="_blank" rel="noopener">Pay ${price(x.k)}</a>`:''}</li>`).join('')}</ul>`:'')+(pay&&!paid?'<p class="big" style="font-size:14px;margin-top:14px">Please pay with the same email, so we know it is you.</p>':'')+`<div class="foot"><button class="btn cl">Keep looking</button>${t.no?`<span>Your order: ${esc(t.no)}</span>`:''}</div>`;$('.silk').scrollTop=0;b.focus()}
if(/^#(thank-you|cloakroom)$/.test(location.hash))setTimeout(()=>{openD('basket');thanks(store.get('last')||{it:[]},true)},400);

/* ---------- cinema ---------- */
/* ---------- 3, 2, 1: the strip of old film before every movie ---------- */
const LEADS={
  silver:{bg:['#d9d6cf','#8f8c86'],ink:'#15130f',sweep:'#1512101f',hot:'#fffdf4',font:'400 $ Anton',size:400,dy:150},
  sepia:{bg:['#e9c48a','#8a5423'],ink:'#2a1206',sweep:'#3c17062e',hot:'#fff0cd',font:'400 $ Limelight',size:400,dy:140},
  burgundy:{bg:['#cb2a4e','#58091f'],ink:'#fff1e2',sweep:'#1a02085c',hot:'#ffd9c4',font:'400 $ Limelight',size:400,dy:140},
  gold:{bg:['#2b1c10','#070403'],ink:'#f0c47c',sweep:'#d9933a30',hot:'#ffe9bd',font:'400 $ Limelight',size:400,dy:140,sun:true}};
let NOIS=null;function leader(c,t,style='silver'){
  const S=LEADS[style]||LEADS.silver,W=1280,H=720,PI_=Math.PI,f=Math.floor(t*18),rnd=k=>{const s=Math.sin(k*127.1+f*311.7)*43758.5453;return s-Math.floor(s)},slow=(k,n)=>{const s=Math.sin(k*91.7+Math.floor(f/n)*217.3)*24634.6345;return s-Math.floor(s)};
  if(!NOIS){NOIS=mk(512,512);const x=NOIS.getContext('2d'),d=x.createImageData(512,512);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0)}
  const n=Math.max(1,3-Math.floor(t)),p=t-Math.floor(t),jx=(rnd(1)-.5)*5+(slow(5,9)>.86?(rnd(2)-.5)*22:0),jy=(rnd(3)-.5)*6+(slow(6,7)>.9?(rnd(4)-.5)*46:0);
  c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#050303';c.fillRect(0,0,W,H);c.translate(W/2+jx,H/2+jy);c.rotate((rnd(7)-.5)*.004);c.scale(1.03,1.03);
  const g=c.createRadialGradient(0,-20,60,0,0,760);g.addColorStop(0,S.bg[0]);g.addColorStop(1,S.bg[1]);c.fillStyle=g;c.fillRect(-W/2-30,-H/2-40,W+60,H+80);
  // the hand goes round once for every number
  c.fillStyle=S.sweep;c.beginPath();c.moveTo(0,0);c.arc(0,0,900,-PI_/2,-PI_/2+p*2*PI_);c.closePath();c.fill();
  c.strokeStyle=c.fillStyle=S.ink;if(S.sun){c.globalAlpha=.55;c.lineWidth=2.5;for(let i=0;i<72;i++){const a=i/72*2*PI_,l=i%2?372:344;c.beginPath();c.moveTo(Math.cos(a)*318,Math.sin(a)*318);c.lineTo(Math.cos(a)*l,Math.sin(a)*l);c.stroke()}c.globalAlpha=1}
  c.lineWidth=3;c.globalAlpha=.8;c.beginPath();c.moveTo(-W,0);c.lineTo(W,0);c.moveTo(0,-H);c.lineTo(0,H);c.stroke();c.globalAlpha=1;for(const[r,w]of[[300,7],[262,3.5]]){c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
  c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(p*2*PI_)*900,-Math.cos(p*2*PI_)*900);c.stroke();
  // the number, with a soft edge like an old print
  c.textAlign='center';c.font=S.font.replace('$',S.size+'px');c.lineJoin='round';c.strokeStyle=S.bg[0];c.lineWidth=26;c.globalAlpha=S.sun||style==='burgundy'?.0:.5;c.strokeText(n,0,S.dy);c.globalAlpha=.25;c.fillText(n,5+rnd(8)*3,S.dy+2);c.globalAlpha=1;c.fillText(n,0,S.dy);c.restore();
  // age: grain, scratches, dust, a hair, spots, flicker, burnt edges
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.34;const ox=-rnd(11)*250,oy=-rnd(12)*250;c.imageSmoothingEnabled=true;for(let x=ox;x<W;x+=1024)for(let y=oy;y<H;y+=1024)c.drawImage(NOIS,x,y,1024,1024);c.restore();c.save();
  const lite=S.hot,dark='#0a0504';for(let i=0;i<5;i++){if(slow(20+i,6+i*2)<.42)continue;const x=slow(30+i,14+i*5)*W+(rnd(40+i)-.5)*7;c.globalAlpha=.16+rnd(50+i)*.5;c.strokeStyle=i%3?lite:dark;c.lineWidth=.7+slow(60+i,8)*1.9;c.beginPath();const a=rnd(70+i)<.6?0:rnd(71+i)*H*.6;c.moveTo(x,a);c.lineTo(x+(rnd(80+i)-.5)*5,a+H*(.4+rnd(81+i)*.7));c.stroke()}
  for(let i=0;i<26;i++){if(rnd(100+i)<.45)continue;c.globalAlpha=.3+rnd(140+i)*.6;c.fillStyle=i%4?dark:lite;c.beginPath();c.ellipse(rnd(180+i)*W,rnd(220+i)*H,1+rnd(260+i)*rnd(261+i)*8,1+rnd(300+i)*3.4,rnd(340+i)*3,0,7);c.fill()}
  if(slow(400,5)>.45){c.globalAlpha=.75;c.strokeStyle=dark;c.lineWidth=2.1;const x=slow(401,5)*W,y=slow(402,5)*H;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+60,y-40,x+20+slow(403,5)*90,y+70,x+110*(slow(404,5)-.3),y+90);c.stroke()}
  if(rnd(500)>.93){c.globalAlpha=.55;const x=rnd(501)*W,y=rnd(502)*H,q=c.createRadialGradient(x,y,0,x,y,120+rnd(503)*140);q.addColorStop(0,lite);q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,W,H)}
  c.globalAlpha=1;const fl=(rnd(600)-.5)*.26+(slow(601,3)-.5)*.12;c.fillStyle=fl>0?`rgba(255,246,225,${fl*.6})`:`rgba(0,0,0,${-fl})`;c.fillRect(0,0,W,H);
  const v=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,W*.62);v.addColorStop(0,'#0000');v.addColorStop(1,'#000000c4');c.fillStyle=v;c.fillRect(0,0,W,H);
  // it starts and ends with a jump of the strip: one bright frame between the numbers
  const e=p*18;if(e<1.1){c.fillStyle=lite;c.globalAlpha=t<.06?.0:.42;c.fillRect(0,0,W,H)}if(t<.35){c.globalAlpha=1-t/.35;c.fillStyle='#000';c.fillRect(0,0,W,H)}if(t>2.86){c.globalAlpha=Math.min(1,(t-2.86)/.1);c.fillStyle='#000';c.fillRect(0,0,W,H)}
  // the round corners of the gate
  c.globalAlpha=1;c.fillStyle='#000';c.beginPath();c.rect(-2,-2,W+4,H+4);const r=30;c.moveTo(r,8);c.arcTo(8,8,8,H-8,r);c.arcTo(8,H-8,W-8,H-8,r);c.arcTo(W-8,H-8,W-8,8,r);c.arcTo(W-8,8,8,8,r);c.closePath();c.fill('evenodd');c.restore()}

let lead=0;const reelS=new Audio();reelS.preload='none';reelS.src='sound/reel.mp3?2';
let showing=0,queue=[0],seatId='',now=0,playI=0;const vid=document.createElement('video');vid.playsInline=true;const fcv=mk(1280,720),fcx=fcv.getContext('2d');
const hangBill=()=>$('#bill').innerHTML=FILMS.map((f,i)=>`<button data-i="${i}" aria-label="${esc(f.t)}"><img src="${f.src}" alt=""></button>`).join('');hangBill();
// a reel that was added backstage arrives in pieces and is put together here
const reel=f=>f.url||(f.url=Promise.all(Array.from({length:f.parts},(_,i)=>fetch(`/media/${f.id}/v${i}`).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}))).then(p=>URL.createObjectURL(new Blob(p,{type:f.type}))).catch(e=>{f.url=null;throw e}));
const thread=i=>{const f=FILMS[queue[i]];if(f?.parts)reel(f).catch(()=>{})};
function toggleFilm(i){const n=queue.indexOf(i);n>=0?queue.splice(n,1):queue.push(i);FILMS.forEach((_,k)=>HOUSE.numberFilm?.(k,queue.indexOf(k)+1));booth()}
function booth(){$$('#bill button').forEach((b,i)=>{const n=queue.indexOf(i);b.setAttribute('aria-pressed',n>=0);$('i',b)?.remove();if(n>=0)b.insertAdjacentHTML('beforeend',`<i>${n+1}</i>`)});$('#tf').textContent=queue.map(i=>FILMS[i].t).join(', ')||'Choose a movie';$('#tg').textContent='For '+($('#guest').value.trim()||'our guest');$('#ts').textContent=seatId||'C5';$('#pickseat b').textContent=seatId||'C5';const t=$('#tear');t.disabled=!queue.length;t.textContent=queue.length?'Tear my ticket':'Choose a movie first';$('#ticket').classList.remove('torn')}
/* the plan of the seats, like at a real box office */
let want='';const sitting=()=>new Set((HOUSE.crowd||[]).filter(g=>g.r===2&&g.sit).map(g=>HOUSE.seats.reduce((a,s)=>Math.hypot(s.x-g.x,s.z-g.z)<Math.hypot(a.x-g.x,a.z-g.z)?s:a).id));
const ROWS={A:'right in front of the screen',B:'close to the screen',C:'the best view, in the middle',D:'a little further back',E:'the last row, for the quiet ones'};
function seatPlan(){const t=sitting();if(t.has(want))want='C5';$('#rows').innerHTML='ABCDE'.split('').map(r=>`<div class="rw"><span>${r}</span>${Array.from({length:10},(_,i)=>{const id=r+(i+1),x=t.has(id);return`<button type="button" class="se" data-seat="${id}" ${x?'disabled aria-label="'+id+', taken"':`aria-label="Seat ${id}" aria-pressed="${id===want}"`}><i></i><b>${i+1}</b></button>`}).join('')}<span>${r}</span></div>`).join('');$('#seatsay').textContent=`Seat ${want}, ${ROWS[want[0]]}${/[1-2]$|10$|9$/.test(want)?', at the side':/[56]$/.test(want)?', next to the aisle':''}.`;$('#takeseat').textContent=`Take seat ${want}`}
$('#pickseat').onclick=()=>{want=seatId||'C5';seatPlan();D('plan').showModal();$(`[data-seat=${want}]`)?.focus()};
$('#rows').onclick=e=>{const b=e.target.closest('[data-seat]');if(!b||b.disabled)return;want=b.dataset.seat;seatPlan();$(`[data-seat=${want}]`).focus()};
$('#rows').onkeydown=e=>{const m={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key],b=document.activeElement?.dataset?.seat;if(!m||!b)return;e.preventDefault();let r='ABCDE'.indexOf(b[0]),n=+b.slice(1);for(let k=0;k<10;k++){r+=m[0];n+=m[1];const q=$(`[data-seat=${'ABCDE'[r]}${n}]`);if(!q)return;if(!q.disabled)return q.focus()}};
$('#takeseat').onclick=()=>{seatId=want;D('plan').close();booth();$('#pickseat').focus()};
$('#bill').onclick=e=>{const b=e.target.closest('button');if(b)toggleFilm(+b.dataset.i)};$('#guest').oninput=booth;
$('#tear').onclick=()=>{TUNE.hush();reelS.load();thread(0);$('#ticket').classList.add('torn');$('#tear').disabled=true;seatId=seatId||'C5';setTimeout(()=>{closeD();if(!HOUSE.ready)return;setBar('Quiet please','Finding seat '+seatId+'.');HOUSE.sit(seatId,()=>startFilm(0))},calm?0:850)};
// the film waits until the curtains are out of the way, so the first words are not hidden
const drawn=()=>new Promise(q=>{let n=0;const f=()=>!HOUSE.play||HOUSE.curtain?.()>.94||++n>70?q():setTimeout(f,60);f()});
function startFilm(i){if(i>=queue.length)return endFilm();playI=i;const f=FILMS[queue[i]];HOUSE.play=1;vid.pause();lead=0;reelS.pause();const no=++showing,here=()=>HOUSE.play&&no===showing;
  // three, two, one with the sound of the projector, and then the film
  const count=begin=>{if(!here())return;lead=performance.now();try{reelS.currentTime=0;reelS.volume=.9;reelS.play().catch(()=>{})}catch{}setTimeout(()=>{if(!here())return;lead=0;begin()},3000)};now=Infinity;
  if(f.video||f.parts){vid.removeAttribute('src');vid.load();HOUSE.screen(null);Promise.all([f.parts?reel(f):f.video,i?0:drawn()]).then(([u])=>{if(!here())return;vid.src=u;count(()=>vid.play().catch(()=>{if(!here())return;vid.muted=true;vid.play().catch(()=>{});filmBar([['Sound on',()=>{vid.muted=false;filmBar()}]])}));thread(i+1)}).catch(()=>{if(here()){toast('This reel did not load.');startFilm(i+1)}})}else{HOUSE.screen(null);(i?Promise.resolve():drawn()).then(()=>count(()=>now=performance.now()-3000))}
  const filmBar=(x=[])=>setBar(f.t,queue.length>1?`Movie ${i+1} of ${queue.length}`:f.l,[[i+1<queue.length?'Next movie':'End the movie',()=>startFilm(i+1)],['I want one like this',()=>{const t=f.t;stopFilm();reelBar(false,t)}],...x]);filmBar()}
vid.onended=()=>startFilm(playI+1);vid.onerror=()=>{if(HOUSE.play&&vid.getAttribute('src')){toast('This reel cannot play in this browser.');startFilm(playI+1)}};
function stopFilm(){HOUSE.play=0;lead=0;vid.pause();reelS.pause();HOUSE.sl=[0,0,0]}
function endFilm(){const t=FILMS[queue[queue.length-1]]?.t;stopFilm();reelBar(false,t)}
function reelBar(shop,like){const add=s=>put({k:'reel'+s,t:`A ${s} second reel`,d:like?`In the mood of ${like}`:'With motion and 3D',im:like?(FILMS.find(a=>a.t===like)||ART.find(a=>a.t===like)||{src:'art/velvet.jpg'}).src:'art/velvet.jpg'});closeD();if(shop&&!entered){add(10);return}setBar('Your turn on the big screen',like?`A reel in the mood of ${like}. How long?`:'A reel for your product. How long?',[['5 seconds',()=>add(5)],['10 seconds',()=>add(10)],['15 seconds',()=>add(15)]])}

/* ---------- make it yours: a warm word and a place for their idea, on every page of the shop ---------- */
const blank=()=>({x:'',l:[''],f:[]}),MINE={posts:blank(),reel:blank(),site:blank()},VMAX=80e6;
const links_=m=>m.l.map(l=>`<input type="text" inputmode="url" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="A link, if you like" placeholder="Your Instagram or website" value="${esc(l)}">`).join('');
const files_=m=>m.f.map((f,i)=>`<button type="button" data-f="${i}" aria-label="Take off this ${f.v?'video':'photo'}" ${f.v?'':`style="background-image:url(${f.u})"`}>${f.v?`<video src="${f.u}#t=0.1" muted playsinline preload="metadata"></video>`:''}</button>`).join('');
const mine=(p,like)=>{const m=MINE[p];return`<div class="mine" data-m="${p}"><h3>${like?`You like ${esc(like)}?`:'Your own idea?'} <em>Make it yours.</em></h3><p class="mw">${esc(SET.text[p].m)}</p><textarea maxlength="800" rows="2" aria-label="Your idea" placeholder="Tell us your idea in a few words">${esc(m.x)}</textarea><p class="need" role="alert"></p><div class="opt_"><div class="lk">${links_(m)}</div><div class="more"><button type="button" data-lk ${m.l.length>2?'hidden':''}>Add another link</button><label>Add photos or videos<input type="file" accept="image/*,video/mp4,video/quicktime,video/webm" multiple></label></div><div class="got_">${files_(m)}</div></div></div>`};
// the same idea can stand on a page and in a window: always work with the one people see
const mineEl=p=>$$(`.mine[data-m="${p}"]`).filter(e=>e.offsetParent).at(-1);
const mineOf=e=>{const el=e.target.closest?.('.mine[data-m]');return el&&[el,MINE[el.dataset.m]]};
document.addEventListener('input',e=>{const q=mineOf(e);if(!q)return;const[el,m]=q;if(e.target.matches('textarea')){m.x=e.target.value;el.classList.remove('miss');$('.need',el).textContent=''}else if(e.target.closest('.lk'))m.l=$$('.lk input',el).map(i=>i.value)});
document.addEventListener('click',e=>{const q=mineOf(e);if(!q)return;const[el,m]=q,b=e.target.closest('button');if(!b)return;if('lk'in b.dataset){if(m.l.length<3)m.l.push('');$('.lk',el).innerHTML=links_(m);b.hidden=m.l.length>2;$('.lk input:last-child',el).focus()}else if(b.dataset.f){const[f]=m.f.splice(+b.dataset.f,1);URL.revokeObjectURL(f.u);$('.got_',el).innerHTML=files_(m)}});
// photos are made smaller, videos stay as they are
const isV=b=>/^video\//.test(b.type);
async function gather(fs,n){const o=[];for(const f of fs){if(o.length>=n){toast('That is all we can take here. Send us the rest by email.');break}if(isV(f)){if(f.size>VMAX)toast('This video is too big. Up to 80 MB each.');else o.push(f)}else{const i=await read(f);if(i){const b=await shrink(i,2000,.88);if(b)o.push(b)}}}return o}
document.addEventListener('change',async e=>{const q=mineOf(e);if(!q||e.target.type!=='file')return;const[el,m]=q,l=[...e.target.files];e.target.value='';for(const b of await gather(l,12-m.f.length)){if(isV(b)&&m.f.filter(f=>f.v).length>2){toast('Three videos are the most we can take here.');continue}m.f.push({b,u:URL.createObjectURL(b),v:isV(b)})}const n=$('.got_',mineEl(el.dataset.m)||el);if(n)n.innerHTML=files_(m)});
// only the words are a must
const wish=async(p,id)=>{const m=MINE[p],x=m.x.trim().replace(/[ \t]+/g,' '),el=mineEl(p);if(!x){if(el){el.classList.remove('miss');void el.offsetWidth;el.classList.add('miss');$('.need',el).textContent='Write us a few words first. The rest is up to you.';$('textarea',el).focus()}return null}
  const f=m.f.map(f=>f.b),l=m.l.map(v=>v.trim()).filter(Boolean);m.f.forEach(f=>URL.revokeObjectURL(f.u));MINE[p]=blank();return{q:x,ln:l,files:f}};

/* ---------- websites ---------- */
let si=0,mx=.5,my=.5,vx=.5,vy=.5;const vcx=$('#vc').getContext('2d');
// website videos run on replay on the walls: a small silent loop on the wall, the full video when you step inside
const sv=$('#sv');let tvNo=0;function tvOff(){tvNo++;sv.pause()}
const fresh=(f,small)=>{const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='auto';return v};
const loopURL=f=>f.lurl||(f.lurl=(f.loop&&v_can(f.loop)?fetch(`/media/${f.id}/${f.lp||'loop'}`).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>URL.createObjectURL(new Blob([b],{type:f.loop}))):Promise.reject()).catch(()=>reel(f)).catch(e=>{f.lurl=null;throw e}));
const v_can=t=>!!document.createElement('video').canPlayType(t);
const walls=()=>{if(calm||!HOUSE.ready)return;for(let s=0;s<6;s++){const f=SITES[HOUSE.at('t',s)];if(f?.parts&&!f.tv){f.tv=fresh();loopURL(f).then(u=>{f.tv.src=u;f.tv.load()}).catch(()=>{f.tv=null})}}};
async function tvOn(i){tvOff();const no=tvNo,s=SITES[i];if(!s.parts)return;try{const u=await reel(s);if(no!==tvNo)return;if(sv.dataset.id!==s.id){sv.dataset.id=s.id;sv.poster=s.im.src;sv.src=u}sv.muted=true;if(!calm)await sv.play()}catch{}}
const siteItem=(x,at)=>{const own=x.page==='file';const im=new Image(),st=new Image();im.src=at(x,'wall.jpg');if(x.parts)st.src=at(x,'strip.jpg');return{id:x.id,parts:x.parts,type:x.type,loop:x.loop,lp:x.lp,n:x.t,l:x.l||(x.page?'Open it and look around.':'Open it and watch it move.'),im,own,nf:x.nf,still:!x.parts,live:own?`/media/${x.id}/w/${x.main}`:x.page==='link'?x.u:'',d(c,t){c.fillStyle='#0c0607';c.fillRect(0,0,1600,1000);
  if(st.naturalWidth){const u=calm?0:t/2.8,n=Math.floor(u)%6,f=clamp((u%1-.72)/.28),w=st.naturalWidth/2,h=st.naturalHeight/3,p=(q,al)=>{c.globalAlpha=al;c.drawImage(st,(q%2)*w,Math.floor(q/2)*h,w,h,0,0,1600,1000)};p(n,1);if(f)p((n+1)%6,f);c.globalAlpha=1}else if(im.naturalWidth)c.drawImage(im,0,0,1600,1000)}}};
// a website opens as itself when we have its page or its link, as a video when we have that, or as a drawing
const bars=()=>{$('#vadd').textContent=innerWidth<901&&!$('.vi').classList.contains('open')?'Make it yours':'Add to my basket';requestAnimationFrame(()=>D('view').style.setProperty('--vh',$('.vi').offsetHeight+'px'))};new ResizeObserver(()=>{if(D('view').open)bars()}).observe($('.vi'));
const sf=$('#sf');function openSite(i){si=i;const s=SITES[i],live=!!s.live&&!s.nf,v=!live&&!!s.parts;$('#vn').textContent=s.n;$('#vc').hidden=live||v;sv.hidden=!v;sf.hidden=!live;const o=$('#vout');o.hidden=!s.nf;if(s.nf)o.href=s.live;
  const u=live?s.live:'';if(sf.dataset.u!==u){sf.dataset.u=u;if(u){sf.setAttribute('sandbox','allow-scripts allow-popups allow-forms allow-pointer-lock'+(s.own?'':' allow-same-origin'));sf.src=u}else sf.removeAttribute('src')}
  const p=price('website');$('#vwhen').innerHTML=`${p?`<b>${p}</b>`:''}<span><em>Estimate: ${esc(est('website'))}</em><small>${SET.changes===1?'1 round':SET.changes+' rounds'} of changes included.</small></span>`;$('#vnote').textContent=SET.text.site.g;$('#vnext').hidden=SITES.length<2;$('#vmine').innerHTML=mine('site',s.n);
  if(!D('view').open){$$('dialog[open]').forEach(d=>d.id!=='shop'&&d.close());D('view').showModal()}D('view').classList.add('info');$('.vi').classList.remove('open');bars();if(v)tvOn(i);else tvOff()}
D('view').addEventListener('close',()=>{tvOff();sf.dataset.u='';sf.removeAttribute('src');sf.hidden=true;if($('#shop').open)SHOP.back()});
$('#vnext').onclick=()=>{let i=si;do i=(i+1)%SITES.length;while(SITES[i].out&&i!==si);openSite(i)};
const cut=(c,w,h)=>{const s=mk(148,184),k=Math.max(148/w,184/h);s.getContext('2d').drawImage(c,(148-w*k)/2,(184-h*k)/2,w*k,h*k);return s.toDataURL('image/jpeg',.82)};
D('view').addEventListener('pointermove',e=>{const r=$('#vc').getBoundingClientRect(),k=Math.min(r.width/1600,r.height/1000);mx=clamp((e.clientX-r.left-(r.width-1600*k)/2)/(1600*k));my=clamp((e.clientY-r.top-(r.height-1000*k)/2)/(1000*k))});
$('#vadd').onclick=async()=>{const s=SITES[si],pic_=s.parts||s.still||s.live;if(innerWidth<901&&!$('.vi').classList.contains('open')){$('.vi').classList.add('open');bars();$('.vi textarea').focus();return}const w=await wish('site');if(!w)return;const id=uid();if(w.files.length)await keepFiles(id,w.files);put({k:'website',id,q:w.q,ln:w.ln,t:'Website design',d:`Like ${s.n}. One index.html file, no backend`,im:pic_?(s.im?.naturalWidth?cut(s.im,s.im.naturalWidth,s.im.naturalHeight):'art/velvet.jpg'):cut($('#vc'),1600,1000)})};

/* ---------- the pianist: his music begins with the visitor's first click (browsers allow no sound before that) ----------
   The piano stands in the foyer and the sound goes from there. Near it you hear the strings, far away the hall,
   behind the closed front door and in the cinema only what comes through a wall: the low notes. */
const TUNE=(()=>{const b=$('#tune'),L=60,P=60;let on=true,c=null,N=null,hushed=0,t0=0,seen=null,busy=false,door=null,was=0,mix=null;
  const him=()=>HOUSE.crowd?.find(q=>q.px),phase=()=>mod((HOUSE.T||0)+(him()?.o||0),P),all=$$('#tune,.tune2'),show=v=>{all.forEach(q=>q.setAttribute('aria-pressed',v));on=v};show(on);
  // the echo of a marble hall, made here: first the walls, then a long soft tail
  function hall(){const n=Math.round(c.sampleRate*2.3),B=c.createBuffer(2,n,c.sampleRate);let z=11;const r=()=>(z=z*16807%2147483647)/1073741823.5-1;for(let k=0;k<2;k++){const d=B.getChannelData(k);let y=0;for(let i=0;i<n;i++){const t=i/c.sampleRate,a=.55*Math.exp(-t*7)+.04;y+=(r()-y)*Math.min(.9,a+.08);d[i]=y*Math.exp(-t*2.7)*Math.min(1,t/.012)}for(const[t,g]of[[.017,.7],[.029,.5],[.041,.42],[.058,.3]])d[Math.round((t+k*.004)*c.sampleRate)]+=g*(k?-1:1)*.35}return B}
  function build(buf){const G=v=>{const g=c.createGain();g.gain.value=v;return g},F=(t,f,q)=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;return x};
    N={s:c.createBufferSource(),a:F('lowpass',420,.54),b:F('lowpass',420,1.3),bass:F('peaking',165,.9),dry:G(0),wet:G(0),hall:c.createConvolver(),pan:c.createStereoPanner?c.createStereoPanner():null,out:G(0),door:G(0)};N.hall.buffer=hall();N.s.buffer=buf;N.s.loop=true;const e=(buf.duration-L-1)/2;N.s.loopStart=.5+Math.max(0,e);N.s.loopEnd=N.s.loopStart+L;
    N.s.connect(N.a);N.a.connect(N.b);N.b.connect(N.bass);N.bass.connect(N.dry);N.bass.connect(N.wet);N.wet.connect(N.hall);N.hall.connect(N.out);if(N.pan){N.dry.connect(N.pan);N.pan.connect(N.out)}else N.dry.connect(N.out);N.out.connect(c.destination);N.door.connect(c.destination);N.s.start(0,N.s.loopStart)}
  async function start(){busy=true;try{if(!c){const A=window.AudioContext||window.webkitAudioContext;c=new A();c.resume();const get=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>c.decodeAudioData(d));const buf=await get('sound/piano.mp3?2');build(buf);t0=c.currentTime;const m=him();if(m)m.o-=phase();get('sound/door.mp3?1').then(d=>door=d).catch(()=>{})}await Promise.race([c.resume(),new Promise(r=>setTimeout(r,400))])}catch{c?.close?.();c=null;N=null;show(false);toast('The music did not load. Please try again.')}busy=false}
  all.forEach(q=>q.onclick=e=>{e.stopPropagation();show(!on);if(on&&!busy)start()});
  // on at every visit. Browsers allow sound only after the first touch, so everything is loaded before and starts right with it
  const first=()=>{if(!on||document.hidden)return;if(c&&c.state==='suspended')c.resume();else if(!c&&!busy)start()};for(const n of['pointerdown','click','pointerup','touchend','keydown'])document.addEventListener(n,first,true);
  const early=()=>HOUSE.ready||!HOUSE.can?on&&!c&&!busy&&start():setTimeout(early,300);setTimeout(early,300);
  document.addEventListener('visibilitychange',()=>{if(c)document.hidden?c.suspend():on&&c.resume()});
  // where the sound comes from, seen from the visitor: left -1, right 1
  const side=(x,z)=>{const C=HOUSE.cam,dx=x-C.x,dz=z-C.z,l=Math.hypot(dx,dz)||1;return(dx*Math.cos(C.a)+dz*Math.sin(C.a))/l*Math.min(1,l/2.5)};
  function hear(){if(!HOUSE.cam)return{v:.5,hz:16000,dry:.7,wet:.3,pan:0,bass:0};const r=HOUSE.room,C=HOUSE.cam,m=him(),shop=$('#shop').open;let v,hz,dry,wet,pan,bass;
    if(r===4){const n=clamp(1-(C.z-10.5)/25),o=HOUSE.door?.()??0,q=o*o*(3-2*o),h=330+330*n;hz=h*Math.pow(17000/h,q);v=.42+.36*n*n+q*n*.42;dry=.42+.4*q*n;wet=.95-.35*q;pan=side(0,9.6)*.75;bass=7*(1-q)}
    else if(r===2){hz=390;v=.95;dry=.35;wet=.8;pan=side(7.2,-4)*.8;bass=7}
    else if(r===0){const d=m?Math.hypot(C.x-m.x,C.z-m.z):6,k=clamp((d-1.2)/12);hz=19000-7000*k;v=.92-.30*k;dry=.98-.50*k;wet=.16+.42*k;pan=m?side(m.x,m.z)*.7:0;bass=0}
    else{const D=r===1?[-7.2,-4]:[0,-9.2],k=clamp(Math.hypot(C.x-D[0],C.z-D[1])/26);hz=2700-900*k;v=1.02-.12*k;dry=.62-.14*k;wet=.42+.12*k;pan=side(...D)*.55;bass=2.5}
    if(shop){v*=.62;pan=0}return{v,hz,dry,wet,pan,bass}}
  return{hush(){hushed=performance.now()+15000},get mix(){return mix},lift(s){const o=!bar.classList.contains('off')&&bar.offsetLeft-bar.offsetWidth/2<70;b.style.bottom=o?bar.offsetHeight+(parseFloat(getComputedStyle(bar).bottom)||0)+14+'px':''},
    clink(up){if(!on)return;const a=new Audio('sound/clink.mp3?1');a.volume=up?.5:.35;a.play().catch(()=>{})},
    knock(i){if(!N||!door||!on||HOUSE.play||HOUSE.room&&HOUSE.room!==4)return;const s=c.createBufferSource(),d=Math.abs(HOUSE.cam.z-9.6);s.buffer=door;s.connect(N.door);N.door.gain.value=.75*clamp(1.15-d/13);s.start(0,i?2.5:0,i?1.6:2.3)},
    step(){const v=!HOUSE.play;if(v!==seen){seen=v;b.classList.toggle('off',!v)}b.classList.toggle('front',!hero.gone);const o=HOUSE.door?.()??0;if(o>.015&&was<=.015)this.knock(0);if(o<.05&&was>=.05)this.knock(1);was=o;
      const quiet=!on||HOUSE.play||$('#shop').open||!!again||HOUSE.room===2&&performance.now()<hushed;mix=hear();if(quiet)mix.v=0;if(!N||busy)return;const t=c.currentTime,to=(p,x,k)=>p.setTargetAtTime(x,t,k);
      to(N.out.gain,mix.v,quiet?.5:.32);to(N.a.frequency,mix.hz,.2);to(N.b.frequency,mix.hz,.2);to(N.bass.gain,mix.bass,.25);to(N.dry.gain,mix.dry,.25);to(N.wet.gain,mix.wet,.25);if(N.pan)to(N.pan.pan,mix.pan,.16);
      const m=him();if(m&&on&&c.state==='running'){let e=mod(t-(c.outputLatency||0)-t0-phase()+P/2,P)-P/2;m.o+=e*.04}}}})();
setInterval(()=>TUNE.step(),400);
/* ---------- on foot: the first steps take the words away, and later the instructions ---------- */
let was=null,far=0,film=null;function onFoot(){const c=HOUSE.cam;TUNE.step();if(was){const d=Math.hypot(c.x-was[0],c.z-was[1]);if(d<5)far+=d;if(far>1.2&&!hero.gone)away();if(hero.gone&&!hintAt&&HOUSE.ready){if(once())hintAt=-1;else tell(true)}if(hintAt>0){if(d<.0005&&++calm_===20)hintAt=performance.now();if((calm_>20||HOUSE.pad?.f)&&d<5)own_+=d;if(own_>3||performance.now()-hintAt>(calm_<20?4e4:16e3))tell(false)}}was=[c.x,c.z];if(film!==!!HOUSE.play){film=!!HOUSE.play;pad.classList.toggle('off',film)}}

by_(store.get('move')==='joy'?'joy':'arrows',!!store.get('move'));
/* ---------- clock ---------- */
pic.src='art/sample.jpg';let lt=0,ft=0;HOUSE.paused=()=>!!$('dialog[open]');
(function loop(t){const dt=Math.min(.05,(t-lt)/1000||.016);lt=t;requestAnimationFrame(loop);const d=$$('dialog[open]').at(-1);
  if(HOUSE.lost)lost();else if(HOUSE.ready&&!document.hidden&&(!d||d.id==='basket'||d.id==='menu')){HOUSE.frame(dt,t/1000);onFoot()}
  if(HOUSE.play&&t-ft>33){ft=t;const f=FILMS[queue[playI]];if(lead){leader(fcx,Math.max(0,t-lead)/1000,SET.count);HOUSE.screen(fcv,1280,720)}else if(now===Infinity&&!(f.video||f.parts));else if(f.video||f.parts){if(vid.readyState>1)HOUSE.screen(vid,vid.videoWidth,vid.videoHeight)}else{const s=(t-now)/1000;if(s>21.6)startFilm(playI+1);else{trailer(fcx,f,Math.max(0,s));HOUSE.screen(fcv,1280,720)}}}
  if(d?.id==='view'&&!$('#vc').hidden){vx+=(mx-vx)*.1;vy+=(my-vy)*.1;vcx.setTransform(1,0,0,1,0,0);vcx.globalAlpha=1;SITES[si].d(vcx,calm?1:t/1000,vx,vy)}
  if(bt&&d?.id==='studio'){const s=(performance.now()-bt)/1100;bx.setTransform(1,0,0,1,0,0);bx.globalAlpha=1;bx.drawImage(bn_,0,0);if(s<1)breakGlass(bx,1,bo,bcut,Math.max(.002,s),'#ffd5dc');else{bt=0;bx.setTransform(1,0,0,1,0,0);bx.globalAlpha=1;bx.drawImage(bn_,0,0)}}
})(0);
if(document.fonts)Promise.all(['100px Anton','700 50px Montserrat','500 50px "Bodoni Moda"','italic 500 50px "Bodoni Moda"','60px Limelight'].map(f=>document.fonts.load(f))).then(()=>HOUSE.signs?.()).catch(()=>{});
const hot=window.claude?.hot;hot?.snapshot?.(()=>({n:$('#pname').value,l:$('#pline').value,g:$('#guest').value,c:count,v:vibe}));hot?.ready?.(d=>{if(!d)return;$('#pname').value=d.n||'';$('#pline').value=d.l||'';$('#guest').value=d.g||'';if([3,6,9].includes(d.c))count=d.c;if(VIBES[d.v])vibe=d.v});

/* ---------- start ---------- */
const STORE={posts:[],reels:[]};
// What was added backstage hangs first, then ours. Anything hidden there stays away. Without the server, the house keeps its own pictures.
async function arrange(){try{if(/claude/.test(location.hostname))return;const c=new AbortController(),w=setTimeout(()=>c.abort(),4000),r=await fetch('/api/house',{signal:c.signal});if(!r.ok)return;const d=await r.json();clearTimeout(w);const hide=new Set(d.hide||[]),at=(x,f)=>`/media/${x.id}/${f}`,up=new Map((d.items||[]).map(x=>['u:'+x.id,x]));
  const set=(k,L,name,make)=>{const own=new Map(L.map(p=>[k+':'+name(p),p])),out=hung(k,[...own.keys()],d).filter(q=>!hide.has(q)).map(q=>own.get(q)||make(up.get(q)));const no=new Set(d.noshop||[]),ks=hung(k,[...own.keys()],d).filter(q=>!hide.has(q));out.forEach((o,i)=>o.out=no.has(ks[i]));if(out.length)L.splice(0,L.length,...out)};
  set('poster',ART,p=>p.t,x=>({src:at(x,'full.jpg'),wall:at(x,'wall.jpg'),t:x.t,l:x.l,s:''}));set('film',FILMS,p=>p.t,x=>{const im=new Image();im.src=at(x,x.cv||'wall.jpg');return{id:x.id,parts:x.parts,type:x.type,loop:x.loop,lp:x.lp,t:x.t,l:x.l,src:im.src,im}});set('site',SITES,p=>p.n,x=>siteItem(x,at));
  // what was uploaded only for the shop: no titles, just the place in the row
  const only=k=>hung(k,[],d).map(q=>up.get(q));STORE.posts=only('spost').map((x,i)=>({src:at(x,'full.jpg'),wall:at(x,'wall.jpg'),t:'Picture '+(i+1),id:x.id}));STORE.reels=only('sreel').map((x,i)=>({id:x.id,parts:x.parts,type:x.type,loop:x.loop,lp:x.lp,t:'Reel '+(i+1),l:'',src:at(x,'wall.jpg')}));
  tariff(d.shop);queue=[0];hangBill()}catch{}}
// coming back from the payment page: a clean house again, and the way to the payment stays open
function cameBack(){const t=store.get('last');closeD();const o=$('#osend');o.disabled=false;o.textContent='Send my order';if(!basket.length){$('#bthx').hidden=true;$('#bnow').hidden=false}if(t?.pay&&Date.now()-t.at<864e5){const f=()=>setBar('Your order is with us','Only the payment is missing, then we begin.',[['Open the payment',()=>location.assign(t.pay)],['Later',()=>entered&&HOUSE.room!==4?ROOMBAR[HOUSE.room]():setBar()]]);f()}}
addEventListener('pageshow',e=>{if(e.persisted)cameBack()});
const ready=()=>{if(/\/pay(\?|$)/.test(document.referrer)||performance.getEntriesByType?.('navigation')[0]?.type==='back_forward')cameBack()};
// a device that ran out of picture memory gets a fresh start, at most twice, and then the pages without 3D
function lost(){if($('dialog[open]'))return;HOUSE.lost=false;let n=0;try{n=+sessionStorage.lost||0;sessionStorage.lost=n+1}catch{n=9}if(n<2)location.reload();else{HOUSE.flat=true;HOUSE.ready=false;document.body.classList.add('still');pad.classList.add('off')}}
const ld=$('#load');if(HOUSE.load){HOUSE.onload=k=>{ld.style.setProperty('--k',k);ld.lastElementChild.textContent=Math.round(k*100)+'%'};arrange().then(()=>HOUSE.load()).then(()=>{FILMS.forEach((_,i)=>HOUSE.numberFilm(i,queue.indexOf(i)+1));ld.classList.add('done');HOUSE.live=entered=true;pad.classList.remove('off');lift();ready();setTimeout(()=>HOUSE.settled=true,9000);setTimeout(()=>HOUSE.invite().catch(e=>console.error(e)).finally(()=>HOUSE.settled=true),1200);setTimeout(()=>ld.remove(),900)}).catch(e=>{console.error(e);HOUSE.flat=true;ld.remove()})}else{HOUSE.flat=true;ld.remove();/* without 3D the shop still needs what was saved backstage */arrange().then(()=>{if($('#shop').open)SHOP.show(SHOP.tab)});ready()}
