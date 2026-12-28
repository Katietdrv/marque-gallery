/* Backstage: add, name, move, hide and delete what hangs in the house. The password is checked on the server, never here. */
const PIECE=3.5e6,MAXV=80e6;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let list={items:[],hide:[],order:{},shop:null};
async function api(way,body,raw){
  const r=await fetch('/api/'+way,body===undefined?{}:{method:'POST',body:raw?body:JSON.stringify(body),headers:{'content-type':raw?'application/octet-stream':'application/json'}});
  let d={};try{d=await r.json()}catch{}
  if(r.status===401&&way!=='login'){door();throw Error('Please come in again.')}
  if(!r.ok){const e=Error(d.error||(r.status===429?'slow':'The server did not answer.'));e.status=r.status;throw e}
  return d;
}
const door=()=>{$('#in').hidden=true;$('#door').hidden=false;$('#pw').focus()};
async function come(){try{list=await api('backstage');$('#door').hidden=true;$('#in').hidden=false;draw();money();asks();where()}catch{door()}}
$('#door').onsubmit=async e=>{e.preventDefault();const s=$('#dsay');s.hidden=true;try{await api('login',{password:$('#pw').value});$('#pw').value='';come()}catch(x){s.hidden=false;s.textContent=x.message==='wrong'?'That is not the password.':x.message==='setup'?'No password is set yet. In Netlify, add an environment variable called ADMIN_PASSWORD with at least 12 characters, then upload the site again.':x.message==='slow'||x.status===429?'Too many tries. Wait a minute.':'The server did not answer. Backstage only works on the real site.'}};
$('#out').onclick=async()=>{await api('login',{out:true}).catch(()=>{});door()};

/* ---------- the walls ---------- */
const SPOT={poster:33,film:6,site:6},SEQ_F=[1,4,2,5,0,3];
// the website styles that came with the house are drawings: paint each one once
const still=s=>{const c=mk(1600,1000),x=c.getContext('2d');try{s.d(x,2,.5,.5)}catch{}const o=mk(480,300);o.getContext('2d').drawImage(c,0,0,480,300);return o.toDataURL('image/jpeg',.8)};
const ONLY={sreel:'reel',spost:'picture'};const BUILT={sreel:[],spost:[],poster:ART.map(a=>['poster:'+a.t,{t:a.t,src:a.src}]),film:FILMS.map(a=>['film:'+a.t,{t:a.t,src:a.src}]),site:SITES.map(s=>['site:'+s.n,{t:s.n,s}])};
const built=Object.fromEntries(Object.values(BUILT).flat());
pic.onload=()=>{for(const[,x]of BUILT.site)x.src=still(x.s);if(!$('#in').hidden)draw()};pic.src='art/sample.jpg';
const row=k=>hung(k,BUILT[k].map(x=>x[0]).filter(q=>!list.gone?.includes(q)),list),shown=k=>row(k).filter(q=>!list.hide.includes(q)),gone=k=>row(k).filter(q=>list.hide.includes(q));
function card(k,q,n,all){
  const id=q.startsWith('u:')?q.slice(2):'',x=id?list.items.find(x=>x.id===id):built[q],down=n<0,t=ONLY[k]?`${ONLY[k]} ${n+1}`:E(x.t);
  return`<article class="card${down?' off':''}" data-q="${E(q)}" data-id="${id}"><div class="im" ${down?'':'draggable="true"'} style="background-image:url(${id?`/media/${id}/${x.cv||'wall.jpg'}`:x.src||''})">${id?'<span class="tag">Yours</span>':''}${x.page?`<span class="tag l">${x.nf?'Opens in a new tab':'People can use it'}</span>`:''}${down?'':`<span class="no">${n+1}</span>`}</div>`+
  (ONLY[k]?'':id?`<input class="t" value="${t}" maxlength="40" aria-label="Title"><input class="l" value="${E(x.l)}" maxlength="90" placeholder="One short line" aria-label="One short line">`:`<p class="own">${t}</p>`)+
  `<div class="acts">${down?'':`<button class="btn" data-by="-1" aria-label="Move ${t} earlier" ${n?'':'disabled'}>←</button><button class="btn" data-by="1" aria-label="Move ${t} later" ${n<all-1?'':'disabled'}>→</button><button class="btn" data-by="0" ${n?'':'disabled'}>First</button>`}</div><div class="acts">${id&&x.parts?'<button class="btn" data-play>Play</button>':''}${id&&k==='site'?`<button class="btn" data-live>${x.page?'Change website':'Make it usable'}</button>`:''}${ONLY[k]?'<button class="btn g" data-del>Delete</button>':`<button class="btn g" data-hide="${down?0:1}">${down?'Bring back':'Take down'}</button>`}</div>${id&&k==='film'&&!down?`<div class="acts"><button class="btn g" data-cover>Title and cover</button></div>`:''}${down?'<div class="acts"><button class="btn g" data-del>Delete forever</button></div>':''}${down||k==='film'||ONLY[k]?'':`<label class="tick inshop"><input type="checkbox" data-shop ${list.noshop?.includes(q)?'':'checked'}>In the shop</label>`}</article>`;
}
function draw(){
  gate();
  for(const k of['poster','film','site']){
    const u=shown(k),o=gone(k),n=SPOT[k],halls=Math.ceil(u.length/n);
    $('#'+k).innerHTML=u.map((q,i)=>(k!=='film'&&halls>1&&i%n===0?`<p class="hallmark">Hall ${i/n+1}</p>`:'')+card(k,q,i,u.length)).join('')+(o.length?`<p class="hallmark">Taken down <span>${u.length?'Nobody sees these. ':''}Bring one back, or delete it forever.</span></p>`+o.map(q=>card(k,q,-1)).join(''):'');
    $('#n'+k).textContent=!u.length?'Everything is taken down, so the house shows its own set until you add one.':k==='film'?`${u.length} on the programme. The first ${Math.min(n,u.length)} also hang as posters in the cinema.`:`${u.length} up now. One hall has room for ${n}${halls>1?`, so there are ${halls} halls.`:`. When you add more, the next hall opens by itself.`}`;
  }
  for(const k in ONLY){const u=row(k);$('#'+k).innerHTML=u.map((q,i)=>card(k,q,i,u.length)).join('');$('#n'+k).textContent=k==='sreel'?(u.length?`${u.length} in the store. The Reels page shows only these${u.length>14?', and the first 14 run on the ribbon':''}.`:'Nothing here yet. Until you add the first one, the Reels page keeps showing the movies of the cinema.'):u.length?`${u.length} in the store. They come first on the Posts page.`:'Nothing here yet. The Posts page shows the pictures of the art room that have the mark In the shop.'}
  hangs();
}
// the walls of the cinema, seen from above: the frame, the place in the list. The first numbers hang where people look first
const WALLS=[[2,1,0],[5,4,3]];let pick_=null,hold_=null;
const pic_=q=>{const id=q.startsWith('u:')?q.slice(2):'',x=id?list.items.find(x=>x.id===id):built[q];return{t:x.t,src:id?`/media/${id}/${x.cv||'wall.jpg'}`:x.src||''}};
function hangs(){const u=shown('film');$('#hang').hidden=!u.length;if(!u.length)return;const fr=(q,n,again)=>{const p=pic_(q);return`<button type="button" class="fr_${pick_===q&&!again?' on':''}" ${again?'disabled':`draggable="true" data-w="${E(q)}" aria-pressed="${pick_===q}"`} aria-label="${E(p.t)}, number ${n+1}"><i style="background-image:url(${p.src})"></i><b>${again?'Again':E(p.t)}</b>${again?'':`<u>${n+1}</u>`}</button>`};
  $$('.side_').forEach((e,k)=>e.innerHTML=WALLS[k].map(s=>{const n=SEQ_F.indexOf(s);return fr(u[n%u.length],n%u.length,n>=u.length)}).join(''));$('#rest_').innerHTML=u.length>6?`<p>Not on the wall, but people can still watch them. Change one with a frame to hang it.</p>${u.slice(6).map((q,i)=>fr(q,i+6)).join('')}`:'';
  $('#hangs').textContent=u.length<2?'When you add a second movie, you can choose here which one hangs where.':'Drag a movie onto another frame, or press one and then the other. They change places.'}
const swap_=(a,b)=>{const u=shown('film'),o=gone('film'),i=u.indexOf(a),j=u.indexOf(b);pick_=null;if(i<0||j<0||i===j)return hangs();[u[i],u[j]]=[b,a];list.order={...list.order,film:[...u,...o]};draw();act('order',{k:'film',keys:[...u,...o]})};
{const h=$('#hang'),at=e=>e.target.closest?.('[data-w]');h.onclick=e=>{const b=at(e);if(!b)return;const q=b.dataset.w;if(pick_&&pick_!==q)swap_(pick_,q);else{pick_=pick_?null:q;hangs();$$('[data-w]',h).find(x=>x.dataset.w===q)?.focus()}};
  h.ondragstart=e=>{const b=at(e);if(!b)return;hold_=b.dataset.w;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',hold_);b.classList.add('held')};
  h.ondragover=e=>{if(!hold_)return;const b=at(e);$$('.fr_.to',h).forEach(x=>x!==b&&x.classList.remove('to'));if(b&&b.dataset.w!==hold_){e.preventDefault();b.classList.add('to')}};
  h.ondrop=e=>{const b=at(e);if(hold_&&b){e.preventDefault();const a=hold_;hold_=null;swap_(a,b.dataset.w)}};h.ondragend=()=>{hold_=null;hangs()}}
const act=async(way,b)=>{try{list=await api(way,b);draw()}catch(e){note(e.message)}};
// a new place: show it at once, then save it
const place=(k,q,to)=>{const u=shown(k),o=gone(k),i=u.indexOf(q);if(i<0||to<0||to>=u.length||to===i)return;u.splice(i,1);u.splice(to,0,q);list.order={...list.order,[k]:[...u,...o]};draw();act('order',{k,keys:[...u,...o]})};
document.addEventListener('click',e=>{const b=e.target.closest('.card button');if(!b)return;const c=b.closest('.card'),id=c.dataset.id,q=c.dataset.q,k=c.parentElement.id;
  if(b.dataset.by)return place(k,q,+b.dataset.by?shown(k).indexOf(q)+ +b.dataset.by:0);
  if(b.dataset.hide)return act('hide',{key:q,on:b.dataset.hide==='1'});
  if('play'in b.dataset)return play(c,b);
  if('live'in b.dataset){editing=id;$('#lurl').scrollIntoView({block:'center'});$('#lurl').focus({preventScroll:true});note(`Now paste the link or choose the file for ${c.querySelector('.t').value}.`,true);return}
  if('del'in b.dataset){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Sure? This is final';setTimeout(()=>{b.classList.remove('sure');b.textContent=ONLY[k]?'Delete':'Delete forever'},4000);return}b.disabled=true;id?act('delete',{id}):act('gone',{key:q})}
  if('cover'in b.dataset)askCover(id)});
document.addEventListener('change',e=>{const c=e.target.closest('.card');if(c&&'shop'in e.target.dataset)return act('show',{key:c.dataset.q,on:e.target.checked});if(c&&e.target.matches('input'))act('text',{id:c.dataset.id,t:$('.t',c).value,l:$('.l',c).value})});
let held=null;const clear=()=>$$('.card.to').forEach(c=>c.classList.remove('to'));
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(!c||!e.target.matches('.im'))return;held=c;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',c.dataset.q);c.classList.add('held')});
document.addEventListener('dragover',e=>{if(!held)return;const c=e.target.closest?.('.card:not(.off)');clear();if(c&&c!==held&&c.parentElement===held.parentElement){e.preventDefault();c.classList.add('to')}});
document.addEventListener('drop',e=>{if(!held)return;const c=e.target.closest?.('.card:not(.off)');if(c&&c.parentElement===held.parentElement){e.preventDefault();const k=c.parentElement.id;place(k,held.dataset.q,shown(k).indexOf(c.dataset.q))}});
document.addEventListener('dragend',()=>{held?.classList.remove('held');held=null;clear()});
async function play(c,b){const x=list.items.find(x=>x.id===c.dataset.id);b.disabled=true;try{const p=await Promise.all(Array.from({length:x.parts},(_,i)=>fetch(`/media/${x.id}/v${i}`).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}))),v=document.createElement('video');v.controls=v.playsInline=true;v.src=URL.createObjectURL(new Blob(p,{type:x.type}));$('.im',c).append(v);v.play().catch(()=>{});b.remove()}catch{note('This reel did not load.');b.disabled=false}}

/* ---------- the shop: prices, days and texts ---------- */
const PAGES=[['posts','Posts',[['posts3','3 posts'],['posts6','6 posts'],['posts9','9 posts']]],['reel','Reels',[['reel5','5 seconds'],['reel10','10 seconds'],['reel15','15 seconds']]],['site','Websites',[['website','One website']]]];
const TX=[['t','Title',30],['l','Line under the title',120],['m','Make it yours, the inviting line',400],['g','What people get',400]];
function money(){const s=list.shop||{};$('#cur').value=s.cur||'€';$('#chg').value=s.changes??'';$('#chg').placeholder=SET.changes;$('#ref').value=s.refund||'';$('#ref').placeholder=SET.refund;$('#est').value=s.note||'';$('#est').placeholder=SET.note;
  $('#tariff').innerHTML=PAGES.map(([p,n,K])=>`<div class="shopp" data-p="${p}"><h3>${n}<label class="tick"><input type="checkbox" name="on" ${s.off?.includes(p)?'':'checked'}>Show this page in the shop</label></h3><div class="txt">${TX.map(([k,l,m])=>`<label class="${m>200?'w':''}">${l}<input name="${k}" maxlength="${m}" placeholder="${E(SET.text[p][k])}" value="${E(s.tx?.[p]?.[k])}"></label>`).join('')}</div><div class="tariff">${K.map(([k,n])=>`<div data-k="${k}"><b>${n}</b><label>Price<input name="p" inputmode="decimal" maxlength="9" value="${E(s.p?.[k])}"></label><label>Estimate<input name="d" maxlength="40" placeholder="${SET.ready[k]}" value="${E(s.d?.[k])}"></label><label>Whop payment link<input name="w" inputmode="url" maxlength="300" placeholder="https://whop.com/checkout/..." value="${E(s.w?.[k])}"></label></div>`).join('')}</div></div>`).join('')}
$('#shopf').onsubmit=async e=>{e.preventDefault();const o={cur:$('#cur').value,changes:$('#chg').value,refund:$('#ref').value,note:$('#est').value,p:{},d:{},w:{},tx:{},off:[]};$$('#tariff [data-k]').forEach(r=>['p','d','w'].forEach(n=>o[n][r.dataset.k]=$(`[name=${n}]`,r).value.trim()));$$('.shopp').forEach(r=>{const p=r.dataset.p;o.tx[p]=Object.fromEntries(TX.map(([k])=>[k,$(`[name=${k}]`,r).value.trim()]));if(!$('[name=on]',r).checked)o.off.push(p)});const s=$('#ssay');s.hidden=false;s.textContent='Saving';try{if(o.off.length>2)throw Error('Keep at least one page in the shop.');list=await api('shop',o);money();s.textContent='Saved. The shop shows it in about half a minute.'}catch(x){s.textContent=x.message}};

/* ---------- adding ---------- */
const jobs=$('#jobs');
function job(n){const li=document.createElement('li');li.innerHTML='<span class="n"></span><span class="s"></span><i></i>';li.children[0].textContent=n;jobs.prepend(li);return{say(s,k){li.children[1].textContent=s;if(k!=null)li.children[2].style.setProperty('--k',k)},bad(s){li.children[1].textContent=s;li.children[1].className='s bad';li.children[2].remove();setTimeout(()=>li.remove(),20000)},done(s){li.children[1].textContent=s;setTimeout(()=>li.remove(),s==='Hanging'?5000:20000)}}}
const note=(s,ok)=>ok?job('Backstage').done(s):job('Backstage').bad(s);
const jpg=(c,q)=>new Promise((r,j)=>c.toBlob(b=>b?r(b):j(Error('This picture could not be saved.')),'image/jpeg',q));
const draw_=(src,w,h,W,H,cover)=>{const c=mk(W,H),x=c.getContext('2d'),k=cover?Math.max(W/w,H/h):Math.min(W/w,H/h);x.fillStyle='#0c0607';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';x.drawImage(src,(W-w*k)/2,(H-h*k)/2,w*k,h*k);return c};
const title=n=>{const t=n.replace(/\.[^.]+$/,'').replace(/[_\-]+/g,' ').replace(/\s+/g,' ').trim().slice(0,40);return/^(img|dsc|pxl|vid|mvi|image|video|photo|screenshot|whatsapp|copy of|\d)/i.test(t)||!t?'Untitled':t[0].toUpperCase()+t.slice(1)};
const picture=f=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(Error('This picture did not open. Save it as JPG and try again.'));i.src=URL.createObjectURL(f)});
// opens the video, so that we know it plays, and takes still frames from it: one, or six for the walls of the showroom
const frames=(f,at,paint)=>new Promise((r,j)=>{const v=document.createElement('video'),no=()=>{clearTimeout(t);j(Error('This video does not play in the browser. Export it as MP4 (H.264).'))},t=setTimeout(no,40000);v.muted=v.playsInline=true;v.preload='auto';v.onerror=no;
  v.onloadeddata=async()=>{if(!v.videoWidth)return no();if(!isFinite(v.duration)){v.currentTime=1e7;await new Promise(q=>{v.ontimeupdate=()=>{v.ontimeupdate=null;q()};setTimeout(q,3000)})}const d=isFinite(v.duration)?v.duration:3;for(const[i,p]of at.entries()){await new Promise(q=>{v.onseeked=q;v.currentTime=Math.min(d*p,Math.max(0,d-.05))+.001});paint(v,i,v.videoWidth,v.videoHeight)}clearTimeout(t);v.onerror=null;URL.revokeObjectURL(v.src);v.removeAttribute('src');r()};v.src=URL.createObjectURL(f);v.load()});
// a small silent loop for the walls and the shop, recorded here in the browser. If it does not work, the full video is used
const mimeOf=()=>['video/mp4;codecs=avc1.4D401F','video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported(t));
const loopOf=(f,W,H,rate,say)=>new Promise(done=>{const mt=mimeOf(),c=mk(W,H),x=c.getContext('2d');if(!mt||!c.captureStream)return done(null);const v=document.createElement('video'),end=r=>{clearTimeout(t);v.pause();URL.revokeObjectURL(v.src);v.removeAttribute('src');done(r)},t=setTimeout(()=>end(null),45000);v.muted=v.playsInline=true;v.src=URL.createObjectURL(f);v.onerror=()=>end(null);
  v.onloadeddata=async()=>{const L=Math.min(12,isFinite(v.duration)?v.duration:12),k=Math.min(W/v.videoWidth,H/v.videoHeight),w=v.videoWidth*k,h=v.videoHeight*k,dr=()=>{x.drawImage(v,(W-w)/2,(H-h)/2,w,h)};x.fillStyle='#0c0607';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';dr();const b=[],m=new MediaRecorder(c.captureStream(25),{mimeType:mt,videoBitsPerSecond:rate});m.ondataavailable=e=>e.data.size&&b.push(e.data);m.onstop=()=>{const o=new Blob(b,{type:mt.split(';')[0]});end(o.size>20000&&o.size<4.3e6?o:null)};m.onerror=()=>end(null);
    try{await v.play()}catch{return end(null)}m.start(500);const go=()=>{dr();say(Math.min(1,v.currentTime/L));if(v.ended||v.currentTime>=L-.06){m.state!=='inactive'&&m.stop();return}requestAnimationFrame(go)};go()};v.load()});
const has=(b,w)=>{const a=new Uint8Array(b),c=[...w].map(x=>x.charCodeAt(0));for(let i=0;i<a.length-4;i++)if(a[i]===c[0]&&a[i+1]===c[1]&&a[i+2]===c[2]&&a[i+3]===c[3])return true;return false};
const hevc=async f=>{for(const b of[f.slice(0,2e6),f.slice(Math.max(0,f.size-2e6))]){const a=await b.arrayBuffer();if(has(a,'hvc1')||has(a,'hev1'))return true}return false};
const send=async(way,b)=>{for(let i=0;;i++)try{return await api(way,b,true)}catch(e){if(i>1||(e.status&&e.status<500&&e.status!==429))throw e;await new Promise(r=>setTimeout(r,900*(i+1)))}};
// the progress stands right under the place where the file went in
const near=k=>$(`.drop[data-k="${k}"]`).after(jobs);
async function add(f,k,lv,one){
  near(k);const j=job(lv?.name||f.name);let id=lv?.id;
  try{
    const film=f.type.startsWith('video/')||/\.(mp4|mov|webm|m4v)$/i.test(f.name);const pic=k==='poster'||k==='spost';if(!lv&&(pic?film||!f.type.startsWith('image/'):!film))throw Error(pic?'Only pictures go here.':'Only videos go here.');
    if(film&&f.size>MAXV)throw Error('Too big. Keep videos under 80 MB.');
    j.say('Getting ready',.03);let files,old=false;
    if(film){old=await hevc(f);if(k==='film'){let c;await frames(f,[.25],(v,i,w,h)=>c=draw_(v,w,h,640,800,true));files=[['wall.jpg',await jpg(c,.86)]]}else if(k==='sreel'){let c;await frames(f,[.25],(v,i,w,h)=>c=draw_(v,w,h,720,1280,true));files=[['wall.jpg',await jpg(c,.86)]]}else{let c;const s=mk(1600,1500),x=s.getContext('2d');await frames(f,[.04,.2,.38,.56,.74,.92],(v,i,w,h)=>{const p=draw_(v,w,h,1600,1000,false);if(!i)c=p;x.imageSmoothingQuality='high';x.drawImage(p,(i%2)*800,Math.floor(i/2)*500,800,500)});files=[['wall.jpg',await jpg(c,.86)],['strip.jpg',await jpg(s,.82)]]}j.say('Making a loop',.05);const lp=lv?.filmed?f:await(k==='site'?loopOf(f,960,600,2.1e6,p=>j.say('Making a loop. Keep this window open',p)):loopOf(f,540,960,1.8e6,p=>j.say('Making a loop. Keep this window open',p)));if(lp){files.push(['loop',lp]);j.lt=lp.type.split(';')[0]}j.n=files.length;for(let i=0;i*PIECE<f.size;i++)files.push(['v'+i,f.slice(i*PIECE,(i+1)*PIECE)])}
    else if(lv){const m=await picture(f);files=[['wall.jpg',await jpg(draw_(m,m.naturalWidth,m.naturalHeight,1600,1000,true),.88)]];URL.revokeObjectURL(m.src)}
    else{const m=await picture(f),w=m.naturalWidth,h=m.naturalHeight,k=Math.min(1,1600/Math.max(w,h));files=[['wall.jpg',await jpg(draw_(m,w,h,640,800,true),.86)],['full.jpg',await jpg(draw_(m,w,h,Math.round(w*k),Math.round(h*k)),.88)]];URL.revokeObjectURL(m.src)}
    id=id||(await api('start',{})).id;const all=files.reduce((a,x)=>a+x[1].size,0);let done=0;
    for(const[n,b]of files){await send(`file/${id}/${n}`,b);done+=b.size;j.say(`Uploading ${Math.round(done/all*100)}%`,done/all)}
    list=await api('add',{id,k,t:lv?.name||ONLY[k]?'':title(f.name),l:'',...(lv?.at||{}),parts:film?files.length-j.n:0,type:/webm/.test(f.type)?'video/webm':'video/mp4',loop:j.lt||''});draw();if(k==='film'&&one)askCover(id);
    j.done(old?`${ONLY[k]?'In the store':'Hanging'}, but this is iPhone HEVC video. Some computers cannot play it. MP4 (H.264) is safer.`:ONLY[k]?'In the store':'Hanging');
  }catch(e){j.bad(e.message);if(id)api('delete',{id}).catch(()=>{})}
}
/* ---------- the cover of a reel, for the cinema wall ---------- */
let cvId='',cvPic=null;const cvDraw=async f=>{if(!f.type.startsWith('image/'))throw Error('Please choose a picture.');const m=await picture(f),c=draw_(m,m.naturalWidth,m.naturalHeight,800,1000,true);URL.revokeObjectURL(m.src);return jpg(c,.88)};
function askCover(id){const x=list.items.find(x=>x.id===id);if(!x||$('dialog[open]'))return;cvId=id;cvPic=null;$('#cvt').value=x.t;$('#cvp').style.backgroundImage=`url(/media/${id}/${x.cv||'wall.jpg'})`;$('#cvs').textContent=x.cv?'':'This picture is from the video. You can choose your own.';$('#cover').showModal();$('#cvt').select()}
$('#cvf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{cvPic=await cvDraw(f);$('#cvp').style.backgroundImage=`url(${URL.createObjectURL(cvPic)})`;$('#cvs').textContent='This is how it hangs on the wall. Press Save.'}catch(x){$('#cvs').textContent=x.message}};
$('#cvok').onclick=async()=>{const b=$('#cvok'),id=cvId,x=list.items.find(x=>x.id===id),t=$('#cvt').value.trim();b.disabled=true;$('#cvs').textContent='Saving';try{if(cvPic){const f='c'+Date.now().toString(36)+'.jpg';await send(`file/${id}/${f}`,cvPic);list=await api('cover',{id,f})}if(t&&t!==x?.t)list=await api('text',{id,t,l:x?.l||''});draw();$('#cover').close();near('film');note('Saved. The cinema shows it in about half a minute.',true)}catch(x){$('#cvs').textContent=x.message}b.disabled=false};
$('#cvt').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#cvok').click()}};
$('#cvno').onclick=()=>$('#cover').close();
/* ---------- a website people can use: its link, its index.html, or a zip with everything ---------- */
let editing='',lv=null;const EXT=/\.(html?|m?js|css|json|svg|png|jpe?g|webp|avif|gif|ico|mp4|webm|mov|mp3|wav|woff2?|ttf|otf|glb|gltf|wasm|txt|hdr|bin)$/i;
async function unzip(f){const b=new Uint8Array(await f.arrayBuffer()),v=new DataView(b.buffer);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('This zip did not open.');let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true),o=[];
  for(let i=0;i<n&&v.getUint32(p,true)===0x02014b50;i++){const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),h=v.getUint32(p+42,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+nl));p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);if(/\/$|__MACOSX|(^|\/)\./.test(name))continue;const s=h+30+v.getUint16(h+26,true)+v.getUint16(h+28,true),d=b.subarray(s,s+cs);if(m!==0&&m!==8)throw Error('This zip did not open. Make a normal zip and try again.');o.push([name,m?new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):d])}return o}
const PM=4.2e6;
async function useFile(f){const j=job(f.name);try{
  let l=/\.zip$/i.test(f.name)?await unzip(f):/\.html?$/i.test(f.name)?[['index.html',new Uint8Array(await f.arrayBuffer())]]:null;if(!l)throw Error('Choose an index.html or a .zip.');
  const pages=l.filter(x=>/\.html?$/i.test(x[0])).sort((a,b)=>a[0].split('/').length-b[0].split('/').length||(/index\.html?$/i.test(b[0])-/index\.html?$/i.test(a[0])));if(!pages.length)throw Error('There is no index.html inside.');
  const root=pages[0][0].split('/').slice(0,-1).join('/'),cut=root?root+'/':'';l=l.filter(x=>x[0].startsWith(cut)&&EXT.test(x[0])).map(([n,b])=>[n.slice(cut.length),b]);if(l.length>250)throw Error('Too many files. Up to 250.');const all=l.reduce((a,x)=>a+x[1].length,0);if(all>90e6)throw Error('Too big. Keep the website under 90 MB.');const big_=l.find(x=>x[1].length>18e6);if(big_)throw Error(`${big_[0]} is too big. Keep each file under 18 MB.`);
  const id=editing||(await api('start',{})).id,ver=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'abcdefghjkmnpqrstuvwxyz23456789'[v%31]).join('');let done=0;
  for(const[n,b]of l){const k=Math.max(1,Math.ceil(b.length/PM)),u=n.split('/').map(encodeURIComponent).join('/');for(let i=k-1;i>=0;i--){await send(`file/${id}/w/${ver}/${u}?n=${k}&i=${i}`,b.slice(i*PM,(i+1)*PM));done+=Math.min(PM,b.length-i*PM);j.say(`Uploading ${Math.round(done/all*100)}%`,done/all)}}
  const main=pages[0][0].slice(cut.length);j.done('Here it is');show_({id,name:/^(index|main|home)$/i.test(f.name.replace(/\.[^.]+$/,''))?'':title(f.name),at:{page:'file',main:ver+'/'+main},src:`/media/${id}/w/${ver}/${main.split('/').map(encodeURIComponent).join('/')}`})}catch(e){j.bad(e.message)}}
async function useLink(u){const j=job(u);try{if(!/^https?:/i.test(u))u='https://'+u;j.say('Looking at it',.4);const d=await api('look',{u});j.done(d.nf?'This website does not allow other sites to show it, so people get a button that opens it in a new tab':'Here it is');const id=editing||(await api('start',{})).id;$('#lurl').value='';show_({id,name:d.t,at:{page:'link',u:d.u,nf:d.nf?1:0},src:d.u,nf:d.nf})}catch(e){j.bad(e.message)}}
$('#livef').onsubmit=e=>{e.preventDefault();const u=$('#lurl').value.trim();if(u)useLink(u)};$('#lfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)useFile(f)};{const z=$('#livef');for(const v of['dragover','dragleave','drop'])z.addEventListener(v,e=>{e.preventDefault();z.classList.toggle('over',v==='dragover');if(v==='drop'&&e.dataTransfer.files[0])useFile(e.dataTransfer.files[0])})}
const canFilm=()=>!!navigator.mediaDevices?.getDisplayMedia&&!!window.MediaRecorder;
const fit=()=>{const b=$('#lbox').getBoundingClientRect();$('#lif').style.transform=`scale(${b.width/1440})`};addEventListener('resize',()=>{if($('#live').open)fit()});
function show_(o){const x=editing&&list.items.find(x=>x.id===editing);lv={...o,old:!!x};editing='';$('#lname').value=x?.t||o.name||'';$('#lif').setAttribute('sandbox','allow-scripts allow-popups allow-forms allow-pointer-lock'+(o.at.page==='link'?' allow-same-origin':''));$('#lif').src=o.nf?'about:blank':o.src;$('#live').showModal();fit();const film=canFilm()&&!o.nf;$('#lrec').hidden=!film||!!x;$('#lown').hidden=!!x;$('#lsave').hidden=!x;
  $('#lsay').textContent=x?'This is what people will use. Press Save when it looks right.':o.nf?'This website does not allow us to show it here. Add a video or a picture of it for the wall. People get a button that opens it in a new tab.':film?'It works. Now it needs a moving picture for the wall: press Film it, choose this tab, and scroll around in it for 10 seconds.':'It works. Add a video or a picture of it for the wall. Filming it by itself works in Chrome or Edge on a computer.'}
const shut=()=>{$('#live').close();$('#lif').src='about:blank';lv=null};
$('#lno').onclick=()=>{if(lv&&!lv.old)api('delete',{id:lv.id}).catch(()=>{});shut()};$('#live').addEventListener('cancel',e=>{e.preventDefault();$('#lno').click()});
$('#lsave').onclick=async()=>{const o=lv,n=$('#lname').value.trim(),x=list.items.find(x=>x.id===o.id);try{list=await api('page',{id:o.id,...o.at});if(n&&n!==x.t)list=await api('text',{id:o.id,t:n,l:x.l});draw();shut();note('Saved. People can use it now.',true)}catch(e){$('#lsay').textContent=e.message}};
const go_=(f,filmed)=>{const o={...lv,name:$('#lname').value.trim()||'Untitled',filmed};lv=null;$('#live').close();$('#lif').src='about:blank';line=line.then(()=>add(f,'site',o))};
$('#lmed').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)go_(f)};
$('#lrec').onclick=async()=>{let st;const s=$('#lsay'),b=$('#lrec');try{st=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:30,width:{ideal:2560},height:{ideal:1600}},audio:false,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude'})}catch{s.textContent='Filming was not allowed. Press Film it again and choose this tab, or use your own video.';return}
  const track=st.getVideoTracks()[0],stop=()=>st.getTracks().forEach(t=>t.stop());if(track.getSettings().displaySurface&&track.getSettings().displaySurface!=='browser'){stop();s.textContent='Please choose this tab, not the whole screen. Press Film it again.';return}
  b.disabled=true;$('#lown').hidden=$('#lno').disabled=true;const v=document.createElement('video');v.muted=v.playsInline=true;v.srcObject=st;await v.play().catch(()=>{});const c=$('#lcount');c.hidden=false;for(const n of[3,2,1]){c.textContent=n;await new Promise(r=>setTimeout(r,800))}c.hidden=true;$('#lif').focus();await new Promise(r=>setTimeout(r,250));
  const W=1200,H=750,cv=mk(W,H),x=cv.getContext('2d'),mt=mimeOf(),chunks=[],L=10;const paint=()=>{const r=$('#lbox').getBoundingClientRect(),k=v.videoWidth/innerWidth;x.imageSmoothingQuality='high';x.drawImage(v,r.left*k,r.top*k,r.width*k,r.height*k,0,0,W,H)};paint();const m=new MediaRecorder(cv.captureStream(30),{mimeType:mt,videoBitsPerSecond:2.9e6});m.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const t0=performance.now();const end=new Promise(r=>m.onstop=r);m.start(500);(function go(){const t=(performance.now()-t0)/1000;if(t>=L||track.readyState==='ended'){if(m.state!=='inactive')m.stop();return}paint();s.textContent=`Filming. Move and scroll in the website. ${Math.ceil(L-t)}`;requestAnimationFrame(go)})();await end;stop();b.disabled=false;$('#lown').hidden=$('#lno').disabled=false;
  const f=new Blob(chunks,{type:mt.split(';')[0]});if(f.size<20000){s.textContent='The film was empty. Press Film it again.';return}go_(new File([f],'website.'+(/mp4/.test(f.type)?'mp4':'webm'),{type:f.type}),f.size<4.3e6)};

let line=Promise.resolve();const take=(fs,k)=>{const l=[...fs];for(const f of l)line=line.then(()=>add(f,k,null,l.length===1))};
for(const z of $$('.drop[data-k]')){const k=z.dataset.k;$('input',z).onchange=e=>{take([...e.target.files],k);e.target.value=''};for(const v of['dragover','dragleave','drop'])z.addEventListener(v,e=>{e.preventDefault();z.classList.toggle('over',v==='dragover');if(v==='drop'&&e.dataTransfer.files.length)take([...e.dataTransfer.files],k)})}
come();

/* ---------- requests: what customers ordered, wrote and attached ---------- */
let ASKS=[];const got_={};
const href=l=>{const h=/^@[\w.]+$/.test(l)?'https://instagram.com/'+l.slice(1):/^https?:\/\//i.test(l)?l:/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(l)?'https://'+l:'';try{return h&&new URL(h).href}catch{return''}};
const size=n=>n>1e6?`${(n/1e6).toFixed(1)} MB`:`${Math.max(1,Math.round(n/1e3))} KB`,nameOf=(a,n)=>{const f=a.files[n],e={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[f.type]||'bin';return`${a.no||'order'}-${n+1}.${e}`};
let PAYS=[],SEE={};async function asks(){try{const r=await api('asked');ASKS=r.asks;PAYS=r.pays||[];SEE=r;drawAsks()}catch(x){oops(x)}}
function drawAsks(){const open=ASKS.filter(a=>!a.done).length;$('#rn').textContent=open||'';$('#nask').textContent=ASKS.length?`${tally()}.${ASKS.length>1?' Here is the one that comes first.':''} Only you can see this.`:'Nothing yet. Every order lands here with the idea, the links and the files.';
  $('#wires').textContent=`Automatic emails: ${SEE.posts?'on':'off'}. Payments from Whop: ${SEE.whop?'connected':'not connected yet'}.`;
  $('#pays').innerHTML=PAYS.length?`<div class="ask lone"><h3>Payments without an order</h3><p class="sm">They paid, but no order has the same email. If you know which order it is, press "Mark as paid" there and then "Sorted" here.</p>${PAYS.map(p=>`<div class="it_"><h4><span>${E(p.what||'Unknown product')}</span><span>${E(p.amt)}</span></h4><p class="sm">${E(p.name)} <a href="mailto:${E(p.email)}">${E(p.email)}</a>. ${E(new Date(p.at).toLocaleString('en-GB',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</p><div class="acts"><button class="btn" data-sorted="${E(p.id)}">Sorted</button></div></div>`).join('')}</div>`:'';
  // one order stands here. From the second one on, all of them have their own page
  const l=sorted(),top=l.slice(0,1);$('#more').hidden=l.length<2;$('#more').textContent=`See all ${l.length} orders`;
  $('#asks').innerHTML=top.map(full).join('');drawAll();look_()}
const file=(a,n)=>{const f=a.files[n],k=a.id+n,u=got_[k],v=/^video/.test(f.type),pic_=/^image/.test(f.type);return`<figure data-n="${n}">${u?(v?`<video src="${u}" controls playsinline></video>`:`<a href="${u}" target="_blank" rel="noopener" aria-label="Open this photo" ${pic_?`style="background-image:url(${u})"`:''}></a>`):`<button data-load>${v?'Video':pic_?'Photo':'File'}</button>`}<figcaption>${u?`<a href="${u}" download="${E(nameOf(a,n))}">Save</a>`:size(f.size)}</figcaption></figure>`};
const full=a=>{const used=new Set(a.it.flatMap(i=>i.f)),rest=a.files.map((_,n)=>n).filter(n=>!used.has(n));return`<article class="ask${a.done?' fin':''}" data-id="${E(a.id)}"><div class="top"><h3>${E(a.name||a.email)}</h3><p>${E(new Date(a.at).toLocaleString('en-GB',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}. ${E(a.no)}</p></div><p class="sm"><a href="mailto:${encodeURIComponent(a.email).replace('%40','@')}?subject=${encodeURIComponent('Your MARQUE order '+a.no)}">${E(a.email)}</a>${a.total?`. Together ${E(a.total)}`:''}${a.wrote?.paid?'. Thank you email sent':a.wrote?.order?'. Reminder to pay sent':''}${a.yes?`. Accepted the terms of ${E(a.yes)}`:''}</p>`+
    a.it.map((i,n)=>`<div class="it_"><h4><span>${E(i.t)}</span><span>${E(i.p)}</span></h4><p class="paid${i.paid?' yes':''}"><span>${i.paid?`Paid${i.paid.amt?' '+E(i.paid.amt):''}`:'Waiting for payment'}</span><button data-paid="${n}">${i.paid?'Not paid':'Mark as paid'}</button></p>${i.d?`<p class="sm">${E(i.d)}</p>`:''}${i.q?`<p class="say_">${E(i.q)}</p>`:''}${i.ln.length?`<p class="ln">${i.ln.map(l=>{const h=href(l);return h?`<a href="${E(h)}" target="_blank" rel="noopener noreferrer nofollow">${E(l)}</a>`:`<span>${E(l)}</span>`}).join('')}</p>`:''}${i.f.length?`<div class="fl">${i.f.map(n=>file(a,n)).join('')}</div>`:''}</div>`).join('')+
    (a.note||rest.length?`<div class="it_"><h4>Also</h4>${a.note?`<p class="say_">${E(a.note)}</p>`:''}${rest.length?`<div class="fl">${rest.map(n=>file(a,n)).join('')}</div>`:''}</div>`:'')+`${plan_(a)}<div class="acts"><button class="btn" data-gone>Delete</button></div></article>`};
async function fetchFile(a,n){const f=a.files[n],k=a.id+n;if(got_[k])return;const parts=[];for(let i=0;i<f.k;i++){const r=await fetch(`/api/askfile/${a.id}/${n}/${i}`);if(!r.ok)throw Error('This file is not here any more.');parts.push(await r.arrayBuffer())}got_[k]=URL.createObjectURL(new Blob(parts,{type:f.type}))}
// small pictures open by themselves when they come into view, videos wait for a press
const eye=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){eye.unobserve(e.target);load_(e.target)}}),{rootMargin:'200px'});
const look_=()=>{eye.disconnect();$$('#asks figure:has([data-load]),#one figure:has([data-load])').forEach(f=>{const a=ASKS.find(a=>a.id===f.closest('.ask').dataset.id);if(/^image/.test(a.files[f.dataset.n].type)&&!f.dataset.bad)eye.observe(f)})};
async function load_(f){const a=ASKS.find(a=>a.id===f.closest('.ask').dataset.id),n=+f.dataset.n,b=$('[data-load]',f);if(!b||b.disabled)return;b.disabled=true;b.textContent='Opening';try{await fetchFile(a,n);drawAsks()}catch{b.disabled=false;b.textContent='Try again';f.dataset.bad=1}}
$('#pays').onclick=async e=>{const b=e.target.closest('[data-sorted]');if(!b)return;b.disabled=true;try{await api('paygone',{id:b.dataset.sorted});PAYS=PAYS.filter(p=>p.id!==b.dataset.sorted);drawAsks()}catch(x){b.disabled=false;oops(x)}};
const onAsk=async e=>{const el=e.target.closest('.ask'),b=e.target.closest('button');if(!el||!b)return;const a=ASKS.find(a=>a.id===el.dataset.id);if('load'in b.dataset)return load_(b.closest('figure'));
  if('paid'in b.dataset){const n=+b.dataset.paid;b.disabled=true;try{a.it=(await api('askpaid',{id:a.id,n,on:!a.it[n].paid})).it;drawAsks()}catch(x){b.disabled=false;oops(x)}return}
  if('gone'in b.dataset&&!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Delete for good?';setTimeout(()=>{b.classList.remove('sure');b.textContent='Delete'},4000);return}
  b.disabled=true;try{if('gone'in b.dataset){await api('askdone',{id:a.id,del:true});ASKS=ASKS.filter(x=>x!==a);if($('#one').open)$('#one').close();drawAsks()}else if(b.dataset.step)await plan(a,{stage:b.dataset.step})}catch(x){b.disabled=false;oops(x)}};
for(const q of['#asks','#one'])$(q).addEventListener('click',onAsk);
setInterval(()=>{if(!$('#in').hidden&&!document.hidden&&!$('#asks video')&&!$('#one').open&&!drag&&!document.activeElement?.closest('.plan'))asks()},9e4);

/* ---------- all orders: what to make, by when, and where each one stands ---------- */
const oops=x=>{for(const q of['#nask','#allsay']){$(q).hidden=false;$(q).textContent=x.message||x}};
const STEPS=[['pay','Not paid yet','Wait here until the payment arrives.'],['do','To do','Paid and ready to start.'],['work','In work','What you are making now.'],['sent','With the customer','Sent. Waiting for their answer or changes.'],['done','Finished','Delivered and closed.']],ON={do:['work','Start'],work:['sent','I sent it'],sent:['done','Finished']};
const paidUp=a=>a.it.every(i=>i.paid),stepOf=a=>a.done?'done':a.plan?.stage||(paidUp(a)?'do':'pay');
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day=s=>{const[y,m,d]=s.split('-');return new Date(y,m-1,d,12)},say=(s,o)=>day(s).toLocaleDateString('en-GB',o||{weekday:'short',day:'numeric',month:'long'});
// the last number of the estimate counts: 4 to 5 working days means the fifth working day after the payment, without weekends
const daysOf=k=>{const v=String(list.shop?.d?.[k]||SET.ready[k]||''),m=v.match(/\d+/g);return m?Math.min(90,m.at(-1)*(/week/i.test(v)?5:1)):0};
const later=(t,n)=>{const d=new Date(t);while(n>0){d.setDate(d.getDate()+1);if(d.getDay()%6)n--}return iso(d)};
const dueOf=a=>{if(a.plan?.due)return a.plan.due;const n=paidUp(a)?Math.max(0,...a.it.map(i=>daysOf(i.k))):0;return n?later(Math.max(...a.it.map(i=>+i.paid.at||a.at)),n):''};
const left=s=>Math.round((day(s)-day(iso(new Date())))/864e5),inDays=s=>{const n=left(s);return n<-1?`${-n} days late`:n===-1?'1 day late':!n?'today':n===1?'tomorrow':`in ${n} days`};
const busy=a=>['do','work'].includes(stepOf(a)),things=a=>a.it.map(i=>i.t).join(', ');
const sorted=()=>[...ASKS].sort((a,b)=>{const w=x=>({work:0,do:0,sent:1,pay:2,done:3})[stepOf(x)],d=w(a)-w(b);return d||(w(a)?b.at-a.at:(dueOf(a)||'9').localeCompare(dueOf(b)||'9')||a.at-b.at)});
const tally=()=>STEPS.map(([k,n])=>{const c=ASKS.filter(a=>stepOf(a)===k).length;return c&&`${c} ${n.toLowerCase()}`}).filter(Boolean).join(', ');
const plan_=a=>{const st=stepOf(a),d=dueOf(a),own=a.plan?.due;return`<div class="plan"><div class="st" role="group" aria-label="Where this order stands">${STEPS.filter(s=>s[0]!=='pay').map(([k,n])=>`<button class="btn${k===st?' gold':''}" data-step="${k}" aria-pressed="${k===st}">${n}</button>`).join('')}</div><label>Ready by<input type="date" data-due value="${E(d)}"><small>${own?'Your own date. Empty it to count from the payment again.':d?'Counted from the payment and your estimate, without weekends. You can change it.':'We count it when the payment arrives. You can also choose a date.'}</small></label><label>Notes for us<textarea data-memo maxlength="1000" placeholder="Only you see this">${E(a.plan?.memo)}</textarea></label></div>`};
async function plan(a,b){const r=await api('askplan',{id:a.id,...b});a.plan=r.plan;a.done=r.done;drawAsks()}
const askOf=e=>ASKS.find(a=>a.id===e.target.closest('[data-id]')?.dataset.id);
document.addEventListener('change',e=>{const a=e.target.closest('.plan')&&askOf(e);if(!a)return;if('due'in e.target.dataset)plan(a,{due:e.target.value}).catch(oops);if('memo'in e.target.dataset)memo(a,e.target.value)});
// a note is saved while you write
let mt=0,mp=null;const memo=(a,v)=>{clearTimeout(mt);mp=null;if((a.plan?.memo||'')===v.trim())return;a.plan={...a.plan,memo:v.trim()};api('askplan',{id:a.id,memo:v}).then(drawAll).catch(oops)};
document.addEventListener('input',e=>{if(!('memo'in e.target.dataset))return;const a=askOf(e),v=e.target.value;clearTimeout(mt);mp=()=>memo(a,v);mt=setTimeout(mp,900)});
const ticket=a=>{const st=stepOf(a),d=dueOf(a),n=ON[st],late=busy(a)&&d&&left(d)<0;return`<article class="tk" draggable="true" data-id="${E(a.id)}"><button class="o" data-open>${E(a.name||a.email)}</button><p>${E(things(a))}</p>${busy(a)&&d?`<p class="by${late?' late':''}">${E(say(d))}, ${inDays(d)}</p>`:st==='sent'&&a.plan?.at?`<p>Since ${E(new Date(a.plan.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'}))}</p>`:st==='pay'?`<p>Ordered ${E(new Date(a.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'}))}</p>`:''}${a.plan?.memo?`<p class="me">${E(a.plan.memo)}</p>`:''}${n?`<button class="btn" data-step="${n[0]}">${n[1]}</button>`:''}</article>`};
let drag=null;const only=()=>STEPS.find(q=>location.hash==='#orders/'+q[0]);
function drawAll(){
  if($('#one').open){const a=ASKS.find(a=>a.id===$('#one').dataset.id);if(a&&!document.activeElement?.matches('#one textarea'))$('#onein').innerHTML=full(a)}
  const l=sorted(),jobs=l.filter(busy),first=jobs.find(a=>dueOf(a));
  $('#next').textContent=!l.length?'No orders yet.':first?`${jobs.length} ${jobs.length===1?'order':'orders'} to make. First comes ${first.name||first.email}: ${things(first)}, ${inDays(dueOf(first))}.`:jobs.length?`${jobs.length} ${jobs.length===1?'order':'orders'} to make.`:'Nothing to make right now.';
  // the next ten working days. What is late stands on the first day, what falls on a weekend stands on the Friday before
  const D=[],t=new Date();t.setHours(12,0,0,0);while(D.length<10){if(t.getDay()%6)D.push(iso(t));t.setDate(t.getDate()+1)}
  const on=jobs.map(a=>[a,dueOf(a)]).filter(x=>x[1]).map(([a,d])=>[a,d,D.filter(x=>x<=d).at(-1)||D[0]]),end=iso(t);
  $('#weeks').innerHTML=on.some(x=>x[1]<end)?`<div class="wk">${D.map(d=>`<div class="${d===iso(new Date())?'now':''}"><h3>${d===iso(new Date())?'Today':say(d,{weekday:'short',day:'numeric',month:'short'})}</h3><div>${on.filter(x=>x[2]===d&&x[1]<end).map(([a,x])=>`<button class="pin${left(x)<0?' late':''}" data-id="${E(a.id)}" data-open>${E(a.name||a.email)}<small>${E(things(a))}${left(x)<0?`, ${inDays(x)}`:''}</small></button>`).join('')}</div></div>`).join('')}</div>`:'';
  // every step has its own page too: there only its orders, with room for all of them
  const one=only(),of=k=>l.filter(a=>stepOf(a)===k);$('#allt').textContent=one?one[1]:'All orders';$('#weeks').hidden=!!one;$('#board').classList.toggle('solo',!!one);
  $('#steps').innerHTML=[['','All',l.length],...STEPS.map(([k,n])=>[k,n,of(k).length])].map(([k,n,c])=>{const me=(one?.[0]||'')===k;return`<a class="btn${me?' gold':''}" href="#orders${k&&'/'+k}"${me?' aria-current="page"':''}>${n} ${c}</a>`}).join('');
  if(one){const c=of(one[0]);$('#next').textContent=c.length?one[2]:'Nothing here right now.';$('#board').innerHTML=c.map(ticket).join('')}
  else $('#board').innerHTML=STEPS.map(([k,n,w])=>{const c=of(k);return`<section class="col${c.length?'':' none'}" data-col="${k}" style="margin:0"><h2><a href="#orders/${k}">${n}</a><span>${c.length}</span></h2><p>${w}</p>${c.slice(0,4).map(ticket).join('')}${c.length>1?`<a class="btn fold" href="#orders/${k}">See all ${c.length}</a>`:''}</section>`}).join('');
}
const showOne=a=>{const o=$('#one');o.dataset.id=a.id;$('#onein').innerHTML=full(a);if(!o.open)o.showModal();o.scrollTop=0;look_()};
$('#all').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=askOf(e);if(!a)return;if('open'in b.dataset)return showOne(a);if(b.dataset.step){b.disabled=true;plan(a,{stage:b.dataset.step}).catch(x=>{b.disabled=false;oops(x)})}});
const shutOne=()=>$('#one').close();$('#onex').onclick=shutOne;$('#one').addEventListener('click',e=>{if(e.target===e.currentTarget)shutOne()});$('#one').addEventListener('close',()=>{mp?.();$$('#one video').forEach(v=>v.pause());$('#onein').innerHTML='';drawAll()});
// carry an order to another step
$('#board').addEventListener('dragstart',e=>{const c=e.target.closest?.('.tk');if(!c)return;drag=askOf(e);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag.no||'order');c.classList.add('held')});
const colOf=e=>{const c=e.target.closest?.('.col'),k=c?.dataset.col;return drag&&c&&k!==stepOf(drag)&&!(k==='pay'&&paidUp(drag))?c:null},off=()=>$$('.col.to').forEach(c=>c.classList.remove('to'));
$('#board').addEventListener('dragover',e=>{off();const c=colOf(e);if(c){e.preventDefault();c.classList.add('to')}});
$('#board').addEventListener('drop',e=>{const c=colOf(e);if(!c)return;e.preventDefault();plan(drag,{stage:c.dataset.col==='pay'?'':c.dataset.col}).catch(oops)});
$('#board').addEventListener('dragend',()=>{drag=null;off();$$('.tk.held').forEach(c=>c.classList.remove('held'))});
// the page has its own address, so the back button of the browser works
function where(){const on=/^#orders\b/.test(location.hash),was=!$('#all').hidden;$('#all').hidden=!on;$('#desk').hidden=on;if($('#one').open)shutOne();if(on){drawAll();scrollTo(0,0)}else if(was)$(location.hash==='#s0'||!location.hash?'#s0':location.hash)?.scrollIntoView()}
addEventListener('hashchange',where);

/* ---------- maintenance mode ---------- */
function gate(){const on=!!list.closed;$('#shutbar').hidden=!on;$('#mm').classList.toggle('on',on);$('#mmt').textContent=`Maintenance mode is ${on?'on':'off'}`;
  $('#mms').textContent=on?`Since ${new Date(list.closed).toLocaleString('en-GB',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. Visitors read “Thank you for your patience. We will be back soon.” and nobody can order. You can still look around with “See the house”.`:'Everybody can visit and order. Turn it on for a big change or a big bug.';
  const b=$('#mmb');b.disabled=false;b.className=on?'btn gold':'btn';b.textContent=on?'Open the site again':'Turn on'}
$('#mmb').onclick=async()=>{const b=$('#mmb'),on=!list.closed;if(on&&!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Close the site for everyone?';setTimeout(()=>{if(b.classList.contains('sure'))gate()},5000);return}b.classList.remove('sure');b.disabled=true;b.textContent='One moment';try{list=await api('closed',{on});gate();$('#mms').textContent+=on?' It can take half a minute until everybody sees it.':' It can take half a minute until the site is open again.'}catch(x){gate();$('#mms').textContent=x.message}};
