/* The art: posters, looks for client posts, website styles, film trailers and the breaking glass. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mod=(a,b)=>((a%b)+b)%b,mk=(w=300,h=150)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* To add a poster: put the picture in the art folder and add a line here. */
const ART=[
['midnight','Midnight','One shoe. No explanation.','Films'],['bad-manners','Bad Manners','She always leaves before the applause.','Films'],['muse','Muse','Not a reference. The original.','Mood'],['last-train-home','Last Train Home','The platform is empty.','Night line'],['restless','Restless','She was already leaving.','Heat'],
['thorns','Thorns','Beautiful. Not harmless.','Films'],['breathe','Breathe','Everything true is under it.','Water'],['ripe','Ripe','Sweet on one side.','Mood'],['velvet','Velvet','One look. No witnesses.','Films'],['night-swim','Night Swim','A 1970s collage.','Collage'],
['opaque','Opaque','Half seen, fully felt.','Glass'],['dont-blink',"Don't Blink",'You will miss the best part.','Films'],['pack-light','Pack Light','One bag, no plan.','Night line'],['slightly-off','Slightly Off','Perfect was boring.','Portraits'],['untamed','Untamed','Nobody owns the wind.','Heat'],
['last-round','Last Round','She ordered trouble. No ice.','Films'],['treasure','Treasure','The best things open slowly.','Water'],['hello','Hello','It rang all night.','Mood'],['good-news','Good News','A 1970s collage.','Collage'],['long-way-round','Long Way Round','The moon knows the way.','Night line'],
['vapour','Vapour','Half glass, half memory.','Glass'],['say-it-softly','Say It Softly','Everything else can stay out of focus.','Portraits'],['airborne','Airborne','The floor was never part of the plan.','Heat'],['keep-the-glove','Keep the Glove','She left it here. On purpose.','Films'],['grace','Grace','Calm on top. Busy underneath.','Water'],
['gone-to-sea','Gone to Sea','Back when the weather changes.','Night line'],['north-wind','North Wind','Nobody asks her to stay twice.','Portraits'],['frosted','Frosted','Still growing, quietly.','Glass'],['winter-coat','Winter Coat','A 1970s collage.','Collage'],['tell-me-twice','Tell Me Twice','She heard you the first time.','Portraits'],
['still-water','Still Water','Deeper than she told you.','Water'],['almost','Almost','He nearly remembered the whole song.','Portraits'],['half-here','Half Here','The other is on holiday.','Glass']
].map(([id,t,l,s])=>({src:`art/${id}.jpg`,t,l,s}));

// The order of everything: new uploads first, then the order chosen backstage. Keys are 'u:id' for uploads and 'poster:Title', 'film:Title' or 'site:Title' for the ones that came with the house.
const hung=(k,built,d)=>{const up=(d.items||[]).filter(x=>x.k===k).map(x=>'u:'+x.id),all=new Set([...up,...built]),o=((d.order||{})[k]||[]).filter(x=>all.has(x)),h=new Set(o);return[...up.filter(x=>!h.has(x)),...o,...built.filter(x=>!h.has(x))]};

/* ---------- breaking glass, used everywhere ---------- */
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),jj=Array.from({length:700},rnd);
const path=(c,p)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()};
// cut a W x H pane into pieces around the point that was hit
function cutGlass(W,H,hit,m=0,o=0){
  const A=15,R=[0,.1,.26,.52,1.6],big=Math.hypot(W,H),out=[];
  const pt=(a,r)=>{a%=A;const j=jj[a*7+r+o],k=jj[a*11+r+60+o],an=(a+(r?(j-.5)*.75:0))/A*Math.PI*2,d=big*R[r]*(r&&r<4?.75+k*.5:1);return[hit[0]+Math.cos(an)*d,hit[1]+Math.sin(an)*d]};
  for(let a=0;a<A;a++)for(let r=0;r<4;r++){const p=r?[pt(a,r),pt(a+1,r),pt(a+1,r+1),pt(a,r+1)]:[hit,pt(a,1),pt(a+1,1)],q=p.map(([u,v])=>[clamp(u,m,W-m),clamp(v,m,H-m)]),c=[0,1].map(k=>q.reduce((s,v)=>s+v[k],0)/q.length),i=a*4+r+o;out.push({p,c,r,k:jj[i+100],l:jj[i+170],n:jj[i+240]})}
  return{W,H,m,hit,out};
}
// s: 0 whole, up to .2 the cracks spread, 1 everything has flown away
function breakGlass(c,D,pane,g,s,line){
  const{W,H,m,hit}=g;c.setTransform(1,0,0,1,0,0);
  if(s<=.001){c.drawImage(pane,0,0);return}
  const go=clamp((s-.16)/.84);
  if(go<=0){c.drawImage(pane,0,0);c.setTransform(D,0,0,D,0,0);c.save();c.beginPath();c.rect(m,m,W-2*m,H-2*m);c.clip();c.beginPath();c.arc(hit[0],hit[1],Math.hypot(W,H)*clamp(s/.17),0,7);c.clip();c.strokeStyle=line;c.lineWidth=1.3;for(const h of g.out){path(c,h.p);c.stroke()}c.restore();return}
  for(const h of g.out){const d=clamp((go-h.r*.07)/(1-h.r*.07)),e=d*d,dx=h.c[0]-hit[0],dy=h.c[1]-hit[1],z=1+e*(1.2+h.k*2.4),f=Math.cos(e*(1.5+h.n*2.4)),al=clamp((1-d)*3.2);
    if(!al)continue;c.setTransform(D,0,0,D,0,0);c.globalAlpha=al;
    c.translate(h.c[0]+dx*e*2.4+(h.k-.5)*W*.3*e,h.c[1]+dy*e*1.8+(h.l*.5+.25)*H*e*e);c.rotate((h.l-.5)*2.6*e);c.scale(z*(Math.abs(f)<.04?.04:f),z);c.translate(-h.c[0],-h.c[1]);
    c.save();c.beginPath();c.rect(m,m,W-2*m,H-2*m);c.clip();path(c,h.p);c.clip();c.drawImage(pane,0,0,W,H);
    c.fillStyle=`rgba(${h.n>.6?'150,14,46':'255,255,255'},${.32*clamp(e*6)*h.k})`;c.fill();c.strokeStyle=line;c.lineWidth=2/z;c.stroke();c.restore()}
  c.globalAlpha=1;
}

/* ---------- looks ---------- */
let pic=new Image(),BR={n:'Midnight',l:'No explanation.'},V={z:1,x:0,y:0};
const nm=()=>BR.n||'Your product',ln=()=>BR.l||'',LI='Limelight,"Bodoni Moda",Didot,serif',GOLD='#ead2a2';
const AN='Anton,Impact,sans-serif',MO='Montserrat,sans-serif',BO='"Bodoni Moda",Didot,serif';
// draw the photo to cover a box. z = zoom, ox/oy = shift of the crop
function cov(c,x,y,w,h,z=1,ox=0,oy=0){z*=V.z;ox+=V.x;oy+=V.y;const iw=pic.naturalWidth,ih=pic.naturalHeight;if(!iw)return;const k=Math.max(w/iw,h/ih)*z,sw=w/k,sh=h/k,mx=(iw-sw)/2,my=(ih-sh)/2;c.drawImage(pic,clamp(mx+ox*sw,0,iw-sw),clamp(my+oy*sh,0,ih-sh),sw,sh,x,y,w,h)}
const tint=(c,op,col,x,y,w,h)=>{c.save();c.globalCompositeOperation=op;c.fillStyle=col;c.fillRect(x,y,w,h);c.restore()};
function txt(c,s,x,y,font,size,col,al='left',max){c.textAlign=al;c.fillStyle=col;c.font=font.replace('$',size+'px');if(max){const w=c.measureText(s).width;if(w>max){size*=max/w;c.font=font.replace('$',size+'px')}}c.fillText(s,x,y);return size}
function big(c,s,x,y,w,col,al,cap){c.font=`100px ${AN}`;const z=Math.min(cap,w/c.measureText(s).width*100);return txt(c,s,x,y,`$ ${AN}`,z,col,al)}
const small=(c,s,x,y,col,al)=>txt(c,s,x,y,`500 $ ${MO}`,29,col,al,900);
const ST={
 Film(c,H,z=1){cov(c,0,0,1080,H,z);let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(170,8,30,.85)');g.addColorStop(.45,'rgba(90,20,30,.18)');g.addColorStop(1,'rgba(10,4,6,.82)');c.fillStyle=g;c.fillRect(0,0,1080,H);
  small(c,'An imaginary movie',60,82,'#fff');small(c,'MARQUE',60,120,'#fff');big(c,nm().toUpperCase(),540,H-160,960,'#fff','center',330);small(c,ln(),60,H-72,'#fff')},
 Mood(c,H,z=1){c.fillStyle='#8a0f1c';c.fillRect(0,0,1080,H);const s=240,y0=110+(H-1350)/2,skip=new Set(['0,0','1,0','0,2','3,3']);
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){if(skip.has(q+','+r))continue;const x=60+q*s,y=y0+r*s;c.save();c.beginPath();c.rect(x+4,y+4,s-8,s-8);c.clip();cov(c,60,y0,960,960,z);if(q>1)tint(c,'saturation','#777',x,y,s,s);c.restore()}
  txt(c,nm().toUpperCase(),60,y0+90,`700 $ ${MO}`,104,'#fbf1ea','left',460);small(c,'Not a reference.',60,y0+165,'#fbf1ea');small(c,'The original.',60,y0+202,'#fbf1ea');
  txt(c,'MOOD',60,y0+1125,`700 $ ${MO}`,46,'#fbf1ea');c.fillStyle='#fbf1ea';c.fillRect(260,y0+1105,110,7);txt(c,(ln()||'Unbothered').toUpperCase(),1020,y0+1125,`700 $ ${MO}`,46,'#fbf1ea','right',620)},
 'Night line'(c,H,z=1){c.fillStyle='#f6f4f0';c.fillRect(0,0,1080,H);const t=270,b=H-130;c.save();c.beginPath();c.moveTo(170,b);c.lineTo(170,t+370);c.arc(540,t+370,370,Math.PI,0);c.lineTo(910,b);c.closePath();c.clip();cov(c,170,t,740,b-t,z);tint(c,'saturation','#777',0,0,1080,H);tint(c,'multiply','rgba(60,60,66,.35)',0,0,1080,H);c.restore();
  big(c,nm().toUpperCase(),540,205,960,'#0d0d0d','center',170);small(c,ln(),540,H-58,'#0d0d0d','center');small(c,'23:58',60,H-58,'#0d0d0d');small(c,'END',1020,H-58,'#0d0d0d','right')},
 Glass(c,H,z=1){cov(c,0,0,1080,H,z);const y=H*.5,n=22,w=1080/n,iw=pic.naturalWidth,ih=pic.naturalHeight;if(iw){const k=Math.max(1080/iw,H/ih)*z,sw=1080/k,sh=H/k,x0=(iw-sw)/2,y0=(ih-sh)/2;for(let i=0;i<n;i++){c.drawImage(pic,x0+clamp((i-.7)*w/k,0,sw-w*2.4/k),y0+sh*.5,w*2.4/k,sh*.5,i*w,y,w,H-y);const g=c.createLinearGradient(i*w,0,(i+1)*w,0);g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(.3,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(20,10,20,.3)');c.fillStyle=g;c.fillRect(i*w,y,w,H-y)}}
  c.fillStyle='rgba(255,255,255,.75)';c.fillRect(0,y,1080,3);c.globalAlpha=.86;txt(c,nm().toUpperCase(),540,H-215,`700 $ ${MO}`,190,'#fff','center',960);c.globalAlpha=1;small(c,ln(),540,H-105,'#fff','center')},
 Shattered(c,H,z=1,f=1){c.fillStyle='#0c0607';c.fillRect(0,0,1080,H);const hx=640,hy=H*.45,A=11,R=[0,260,620,2400],pt=(a,r)=>{a%=A;const an=(a+(r?(jj[a*5+r+300]-.5)*.8:0))/A*6.2832,d=R[r]*(r&&r<3?.7+jj[a*3+r+340]*.6:1);return[hx+Math.cos(an)*d,hy+Math.sin(an)*d]};
  for(let a=0;a<A;a++)for(let r=0;r<3;r++){const p=r?[pt(a,r),pt(a+1,r),pt(a+1,r+1),pt(a,r+1)]:[[hx,hy],pt(a,1),pt(a+1,1)],mid=(a+.5)/A*6.2832,g=(14+r*13)*f,j=jj[a*3+r+20]-.5;c.save();c.translate(Math.cos(mid)*g,Math.sin(mid)*g);path(c,p);c.clip();c.translate(hx,hy);c.rotate(j*.1*f);c.translate(-hx,-hy);cov(c,-60,-60,1200,H+120,z*(1+(jj[a+r*9]-.5)*.12*f+.06));if(jj[a*2+r*5]>.68)tint(c,'multiply','rgba(190,16,56,.8)',-200,-200,1500,H+400);c.restore()}
  let g=c.createLinearGradient(0,H*.6,0,H);g.addColorStop(0,'rgba(12,6,7,0)');g.addColorStop(1,'rgba(12,6,7,.9)');c.fillStyle=g;c.fillRect(0,0,1080,H);
  txt(c,nm(),540,H-150,`500 $ ${BO}`,190,'#fff','center',940);small(c,ln(),540,H-72,'#fff','center')}
};
const EX=[c=>{cov(c,0,0,1080,1350,2.3,.05,.12);tint(c,'multiply','rgba(120,12,36,.35)',0,0,1080,1350)},
 c=>{c.fillStyle='#5a0a1d';c.fillRect(0,0,1080,1350);const w=nm().toUpperCase();for(let i=0;i<5;i++){c.globalAlpha=i===2?1:.25;big(c,w,540,310+i*240,980,'#fff','center',215)}c.globalAlpha=1},
 c=>{c.fillStyle='#b00d35';c.fillRect(0,0,1080,1350);for(let i=0;i<5;i++){const y=130+[60,120,0,140,40][i];c.save();c.beginPath();c.rect(60+i*195,y,182,900);c.clip();cov(c,60,y,960,900);c.restore()}big(c,nm().toUpperCase(),540,1290,960,'#fff','center',150)},
 c=>{c.fillStyle='#fff';c.fillRect(0,0,1080,1350);cov(c,140,140,800,900);txt(c,nm(),540,1190,`500 $ ${BO}`,120,'#0c0607','center',860);small(c,ln(),540,1262,'#5d5356','center')}];

const up=()=>nm().toUpperCase(),gray=(c,x,y,w,h)=>tint(c,'saturation','#777',x,y,w,h);
const tiny=document.createElement('canvas');tiny.width=54;tiny.height=68;
Object.assign(ST,{
 Slices(c,H,z=1){c.fillStyle='#1c35c9';c.fillRect(0,0,1080,H);const h=H-520;[70,130,20,150,90].forEach((d,i)=>{const x=60+i*195;c.save();c.beginPath();c.rect(x,140+d,184,h-100);c.clip();cov(c,60,140+d*.4,960,h,z);c.restore()});small(c,'Perfect was boring.',60,82,'#fff');big(c,up(),540,H-70,960,'#fff','center',230)},
 Heat(c,H,z=1){const h=H*.7;c.save();c.beginPath();c.rect(0,0,1080,h);c.clip();cov(c,0,0,1080,h,z);gray(c,0,0,1080,h);tint(c,'multiply','#ff7414',0,0,1080,h);c.restore();c.fillStyle='#e4560f';c.fillRect(0,h,1080,H-h);big(c,up(),540,h+(H-h)*.66,940,'#190500','center',235);small(c,ln(),60,H-48,'#190500');small(c,'MARQUE',1020,H-48,'#190500','right')},
 Water(c,H,z=1){const h=H*.56;c.fillStyle='#a9c2d3';c.fillRect(0,0,1080,H);cov(c,0,0,1080,h,z);c.save();c.beginPath();c.rect(0,h,1080,H-h);c.clip();for(let y=0;y<H-h;y+=10){const w=Math.sin(y*.05)*y*.035;c.save();c.beginPath();c.rect(0,h+y,1080,11);c.clip();c.translate(w,2*h);c.scale(1,-1);cov(c,-40,0,1160,h,z);c.restore()}c.restore();const g=c.createLinearGradient(0,h,0,H);g.addColorStop(0,'rgba(150,182,204,.35)');g.addColorStop(1,'rgba(120,158,184,.9)');c.fillStyle=g;c.fillRect(0,h,1080,H-h);tint(c,'soft-light','rgba(150,190,220,.6)',0,0,1080,h);txt(c,up(),540,190,`500 $ ${BO}`,170,'#fff','center',940);small(c,ln(),540,H-80,'#fff','center')},
 Speed(c,H,z=1){cov(c,0,0,1080,H,z);c.save();for(let i=0;i<46;i++){const y=H*.12+i*H*.0165,k=jj[i+40];c.globalAlpha=.55+k*.4;const iw=pic.naturalWidth,ih=pic.naturalHeight;if(!iw)break;c.drawImage(pic,iw*(.55+k*.04),ih*(y/H*.8+.1),Math.max(1,iw*.012),Math.max(1,ih*.012),620+k*90,y,1080,H*.0175)}c.restore();const g=c.createLinearGradient(0,0,1080,0);g.addColorStop(0,'rgba(200,8,28,.6)');g.addColorStop(.6,'rgba(70,20,28,.25)');g.addColorStop(1,'rgba(60,56,60,.75)');c.fillStyle=g;c.fillRect(0,0,1080,H);c.save();c.translate(805,H/2);c.rotate(Math.PI/2);big(c,up(),0,0,H*.74,'#fff','center',300);c.restore();small(c,ln(),60,H-60,'#fff')},
 Focus(c,H,z=1){const t=tiny.getContext('2d');cov(t,0,0,54,68,z);c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(tiny,0,0,1080,H);gray(c,0,0,1080,H);c.restore();c.save();c.beginPath();c.arc(540,H*.5,300,0,7);c.clip();cov(c,0,0,1080,H,z*1.12);c.restore();const w=nm().split(' ');txt(c,w[0].toLowerCase(),60,250,`italic 500 $ ${BO}`,215,'#fff','left',900);txt(c,w.length>1?w.slice(1).join(' ').toLowerCase():'softly',1020,H-110,`italic 500 $ ${BO}`,215,'#fff','right',900)},
 Twice(c,H,z=1){c.fillStyle='#b9cfe6';c.fillRect(0,0,540,H);c.fillStyle='#9aa1aa';c.fillRect(540,0,540,H);const h=(H-460)/5;[30,90,-10,80,10].forEach((d,i)=>{const y=130+i*h;c.save();c.beginPath();c.rect(60+d,y,870,h-12);c.clip();cov(c,60+d*.6,130,900,h*5,z);gray(c,0,y,1080,h);c.restore()});big(c,up(),540,H-120,960,'#14202c','center',200);small(c,ln(),540,H-54,'#14202c','center')},
 Loud(c,H,z=1){c.fillStyle='#5a0a1d';c.fillRect(0,0,1080,H);c.font=`230px ${AN}`;const w=up()+' ',n=Math.ceil(H/235)+1;c.textAlign='left';for(let i=0;i<n;i++){c.fillStyle=i%2?'#7d1530':'#93142f';c.fillText(w.repeat(6),-((i*190)%520),190+i*235)}c.save();c.translate(540,H/2);c.rotate(-.09);c.shadowColor='rgba(10,0,4,.6)';c.shadowBlur=40;c.fillStyle='#fff';c.fillRect(-335,-415,670,830);c.shadowColor='transparent';cov(c,-317,-397,634,794,z);c.restore()}
});

Object.assign(ST,{
 Macro(c,H,z=1){cov(c,0,0,1080,H,2.2*z,.05,.1);tint(c,'multiply','rgba(120,12,36,.28)',0,0,1080,H)},
 Echo(c,H){c.fillStyle='#5a0a1d';c.fillRect(0,0,1080,H);const n=Math.floor(H/240);for(let i=0;i<n;i++){c.globalAlpha=i===n>>1?1:.25;big(c,up(),540,(H-n*240)/2+205+i*240,980,'#fff','center',215)}c.globalAlpha=1},
 White(c,H,z=1){c.fillStyle='#fff';c.fillRect(0,0,1080,H);cov(c,140,140,800,H-450,z);txt(c,nm(),540,H-160,`500 $ ${BO}`,120,'#0c0607','center',860);small(c,ln(),540,H-88,'#5d5356','center')},
 Deco(c,H,z=1){c.fillStyle='#120608';c.fillRect(0,0,1080,H);c.strokeStyle=GOLD;c.lineWidth=2;for(let i=0;i<=36;i++){const a=Math.PI*(1+i/36);c.beginPath();c.moveTo(540,H*.62);c.lineTo(540+Math.cos(a)*1400,H*.62+Math.sin(a)*1400);c.stroke()}
  const arch=(x,t,b)=>{c.beginPath();c.moveTo(x,b);c.lineTo(x,t+540-x);c.arc(540,t+540-x,540-x,Math.PI,0);c.lineTo(1080-x,b);c.closePath()};c.fillStyle='#120608';arch(170,120,H-330);c.fill();c.lineWidth=7;c.stroke();c.save();arch(205,155,H-365);c.clip();cov(c,205,155,670,H-520,z);c.restore();c.lineWidth=3;arch(192,142,H-352);c.stroke();
  c.strokeRect(36,36,1008,H-72);c.strokeRect(50,50,980,H-100);txt(c,up(),540,H-190,`400 $ ${LI}`,130,GOLD,'center',900);small(c,ln(),540,H-110,GOLD,'center')},
 Fan(c,H,z=1){c.fillStyle='#4a0716';c.fillRect(0,0,1080,H);c.strokeStyle=GOLD;c.lineWidth=2.4;const r=90;for(let y=H+r,k=0;y>-r;y-=r*.5,k++)for(let x=k%2?0:r;x<=1080+r;x+=2*r){for(const q of[1,.76,.52,.28]){c.beginPath();c.arc(x,y,r*q,Math.PI,0);if(q===1){c.fillStyle=k%3?'#4a0716':'#5f0c20';c.fill()}c.stroke()}}
  c.beginPath();c.arc(540,H*.44,372,0,7);c.fillStyle=GOLD;c.fill();c.save();c.beginPath();c.arc(540,H*.44,354,0,7);c.clip();cov(c,186,H*.44-354,708,708,z);c.restore();c.fillStyle='#120608';c.fillRect(0,H-300,1080,190);c.fillStyle=GOLD;c.fillRect(0,H-306,1080,5);c.fillRect(0,H-109,1080,5);txt(c,up(),540,H-168,`400 $ ${LI}`,120,GOLD,'center',940)}
});
const LK=Object.keys(ST);
/* A vibe is a whole feed: nine looks in order, and a colour that ties them together. */
const VIBES=[
 {n:'After dark',l:'Red lips, late taxis.',k:['Film','Macro','Speed','Echo','Shattered','Focus','Mood','Loud','Film']},
 {n:'The Gatsby',l:'Champagne at every corner.',k:['Deco','Macro','Fan','Echo','Deco','White','Fan','Night line','Deco'],g:['color','rgba(196,150,84,.5)']},
 {n:'Night train',l:'Black, white and quiet.',k:['Night line','Focus','Twice','White','Speed','Night line','Macro','Glass','Loud'],g:['saturation','#777']},
 {n:'Riviera',l:'Cold water, slow morning.',k:['Water','White','Glass','Macro','Water','Twice','Glass','Focus','Water'],g:['color','rgba(104,152,186,.62)']},
 {n:'House party',l:'Loud on purpose.',k:['Slices','Heat','Loud','Echo','Slices','Mood','Heat','Shattered','Speed']},
 {n:'The full guest list',l:'One of everything.',k:['Film','Water','Loud','Deco','Glass','Night line','Heat','Slices','Shattered']}
];
const VIEWS=[[1,0,0],[1.25,.05,.04],[1.1,-.06,0],[1.5,0,.08],[1.05,0,-.04],[1.35,-.06,-.03],[1.15,.05,.05],[1.6,.04,0],[1.2,0,0]];
function at(c,x,y,w,h,fn){c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();c.scale(w/1080,w/1080);fn(c);c.restore()}
// draw post i of a vibe. photos: the client's pictures, used in turn
function post(c,vb,i,photos,x,y,w,h){const keep=pic,v=VIEWS[i%9];pic=photos[i%photos.length]||keep;V={z:v[0],x:v[1],y:v[2]};const H=h/w*1080;at(c,x,y,w,h,c=>{ST[vb.k[i]](c,H);if(vb.g)tint(c,vb.g[0],vb.g[1],0,0,1080,H)});V={z:1,x:0,y:0};pic=keep}

/* ---------- website styles: each one is drawn live and reacts to the pointer ---------- */
const nav_=(c,col,f=`600 21px ${MO}`)=>{c.fillStyle=col;c.font=f;c.textAlign='left';c.fillText(nm(),70,76);c.textAlign='right';c.fillText('Shop      Story      Contact',1530,76)};
const pill=(c,s,x,y,bg,fg)=>{c.font=`600 21px ${MO}`;c.textAlign='left';const w=c.measureText(s).width+64;c.fillStyle=bg;c.fillRect(x,y,w,64);c.fillStyle=fg;c.fillText(s,x+32,y+40);return w};
const body=(c,s,x,y,col,al='left')=>txt(c,s,x,y,`500 $ ${MO}`,25,col,al,700);
const GEM=(()=>{const f=[],n=12,R=[[0,.62],[.62,.62],[1,.28],[0,-1.05]],p=(r,i)=>[Math.cos(i/n*6.2832)*r[0],r[1],Math.sin(i/n*6.2832)*r[0]];for(let i=0;i<n;i++)for(let k=0;k<3;k++){const a=p(R[k],i),b=p(R[k],i+1),d=p(R[k+1],i+1),e=p(R[k+1],i);if(k===1){f.push([a,b,e],[b,d,e])}else f.push(k?[a,b,d]:[a,d,e])}return f})();
function gem(c,x,y,s,ry,rx){const P=GEM.map(t=>{const q=t.map(([a,b,d])=>{const u=a*Math.cos(ry)+d*Math.sin(ry),w=-a*Math.sin(ry)+d*Math.cos(ry),v=b*Math.cos(rx)-w*Math.sin(rx),z=b*Math.sin(rx)+w*Math.cos(rx);return[u,v,z]}),a=q[0],b=q[1],d=q[2],n=[(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])],l=Math.hypot(...n)||1;return{q,z:(a[2]+b[2]+d[2])/3,n:n.map(v=>v/l)}}).sort((a,b)=>a.z-b.z);
  for(const t of P){const s1=Math.abs(t.n[0]*.5+t.n[1]*.7+t.n[2]*.5),s2=Math.pow(Math.abs(Math.sin(t.n[0]*5+t.n[1]*3+ry*2)),3),v=.16+s1*.5+s2*.5;path(c,t.q.map(([u,v,z])=>{const k=4/(4-z);return[x+u*s*k,y-v*s*k]}));c.fillStyle=`rgba(${90+v*175},${8+v*v*150},${32+v*v*165},.8)`;c.fill();c.strokeStyle='rgba(255,225,232,.5)';c.lineWidth=1.5;c.stroke()}}
const SITES=[
 {n:'The Diamond',l:'Real 3D object, dark and expensive.',d(c,t,mx,my){c.fillStyle='#0a0406';c.fillRect(0,0,1600,1000);let g=c.createRadialGradient(1080,500,40,1080,500,700);g.addColorStop(0,'#5a0a1d');g.addColorStop(1,'rgba(10,4,6,0)');c.fillStyle=g;c.fillRect(0,0,1600,1000);gem(c,1100,520,300,t*.5+mx*3,.25+my*.7);nav_(c,'#fff');const z=txt(c,nm(),70,560,`500 $ ${BO}`,230,'#fff','left',900);body(c,ln(),74,640,'#e7c9d0');pill(c,'Shop the piece',74,700,'#fff','#0a0406')}},
 {n:'The Gatsby',l:'Art deco lines that open like a fan.',d(c,t,mx,my){c.fillStyle='#120608';c.fillRect(0,0,1600,1000);c.save();c.translate(800,640);c.strokeStyle='rgba(234,210,162,.5)';c.lineWidth=2;for(let i=0;i<72;i++){const a=i/72*6.2832+t*.03+mx*.3;c.beginPath();c.moveTo(Math.cos(a)*260,Math.sin(a)*260);c.lineTo(Math.cos(a)*1500,Math.sin(a)*1500);c.stroke()}c.restore();
   const ar=(x,y,w,b)=>{c.beginPath();c.moveTo(x,b);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,b);c.closePath()};for(const[o,l]of[[34,3],[18,8]]){ar(560-o,300-o,480+2*o,1010);c.fillStyle='#120608';c.fill();c.lineWidth=l;c.strokeStyle=GOLD;c.stroke()}c.save();ar(560,300,480,1000);c.clip();cov(c,560-mx*24,290-my*24,520,740);c.restore();nav_(c,GOLD);c.fillStyle='#120608';txt(c,up(),800,250,`400 $ ${LI}`,150,GOLD,'center',1400);c.strokeStyle=GOLD;c.lineWidth=2;c.strokeRect(24,24,1552,952);body(c,ln(),90,900,GOLD);body(c,'Enter the collection',1510,900,GOLD,'right')}},
 {n:'The Front Page',l:'A fashion magazine you can scroll.',d(c,t,mx,my){c.fillStyle='#fff';c.fillRect(0,0,1600,1000);const w=nm();c.font=`500 100px ${BO}`;const z=1750/c.measureText(w).width*100,s=Math.min(z,520);c.fillStyle='#0c0607';c.font=`500 ${s}px ${BO}`;c.textAlign='center';c.fillText(w,800+(mx-.5)*-90,150+s*.62);cov(c,600+(mx-.5)*40,210+(my-.5)*30,440,620);c.save();c.beginPath();c.rect(600+(mx-.5)*40,210+(my-.5)*30,440,620);c.clip();c.fillStyle='#fff';c.fillText(w,800+(mx-.5)*-90,150+s*.62);c.restore();txt(c,ln(),70,760,`italic 500 $ ${BO}`,50,'#0c0607','left',480);body(c,'The new issue is out.',74,812,'#5d5356');body(c,'Read the story',74,900,'#b00d35');cov(c,1220,560,310,270,1.8);body(c,'Look closer',1220,872,'#0c0607');nav_(c,'#0c0607')}},
 {n:'The Carousel',l:'A 3D ring of products to spin.',d(c,t,mx,my){const g=c.createLinearGradient(0,0,0,1000);g.addColorStop(0,'#3b0512');g.addColorStop(1,'#8d1a36');c.fillStyle=g;c.fillRect(0,0,1600,1000);txt(c,up(),800,560,`400 $ ${AN}`,430,'rgba(255,255,255,.13)','center',1500);const A=[...Array(9)].map((_,i)=>i/9*6.2832+t*.25+mx*4).sort((a,b)=>Math.cos(a)-Math.cos(b));for(const a of A){const z=Math.cos(a),k=1/(1.75-z*.75),w=300*k*Math.max(.12,Math.abs(Math.cos(a*.92))),h=420*k,x=800+Math.sin(a)*600*k,y=560+(my-.5)*-120*z;c.globalAlpha=.35+.65*(z+1)/2;c.fillStyle='#fff';c.fillRect(x-w/2-6,y-h/2-6,w+12,h+12);cov(c,x-w/2,y-h/2,w,h,1.05)}c.globalAlpha=1;nav_(c,'#fff');body(c,ln(),800,936,'#fff','center')}},
 {n:'The Loud One',l:'Moving letters, a sticker that follows you.',d(c,t,mx,my){c.fillStyle='#e4560f';c.fillRect(0,0,1600,1000);c.font=`270px ${AN}`;c.textAlign='left';const w=up()+'  ',m=c.measureText(w).width;for(let r=0;r<4;r++){c.fillStyle=r%2?'#190500':'#ff8238';const o=(t*(70+r*22)*(r%2?1:-1))%m;for(let x=-m*2+o;x<1700;x+=m)c.fillText(w,x,270+r*272)}c.save();c.translate(360+mx*880,260+my*480);c.rotate(-.14+(mx-.5)*.4);c.fillStyle='#fff';c.fillRect(-190,-240,380,480);cov(c,-172,-222,344,410);txt(c,ln(),0,222,`600 $ ${MO}`,22,'#190500','center',340);c.restore();c.fillStyle='#190500';c.fillRect(0,0,1600,112);nav_(c,'#ff8238')}},
 {n:'The Constellation',l:'Stars that gather around your product.',d(c,t,mx,my){c.fillStyle='#050818';c.fillRect(0,0,1600,1000);const px=mx*1600,py=my*1000;c.save();c.beginPath();c.arc(1080,510,190,0,7);c.clip();cov(c,890,320,380,380);tint(c,'multiply','rgba(40,60,150,.55)',890,320,380,380);c.restore();for(let i=0;i<1100;i++){const y=1-i/1099*2,r=Math.sqrt(1-y*y),a=i*2.39996+t*.22,x3=Math.cos(a)*r,z=Math.sin(a)*r,k=1/(1.8-z*.5),b=1+.13*Math.sin(t*.8+i*.02);let x=1080+x3*560*k*b,q=510+y*560*k*b;const dx=x-px,dy=q-py,d=Math.hypot(dx,dy);if(d<150){x+=dx/d*(150-d)*.8;q+=dy/d*(150-d)*.8}c.fillStyle=`rgba(${190+z*60},${205+z*40},255,${.25+(z+1)*.35})`;const s=1.4+(z+1)*1.5;c.fillRect(x,q,s,s)}nav_(c,'#fff');txt(c,nm(),70,540,`500 $ ${BO}`,190,'#fff','left',760);body(c,ln(),74,612,'#aeb9ee');pill(c,'Look up',74,670,'#fff','#050818')}}
];

/* ---------- films ----------
   To show a real reel or video: put the .mp4 in a folder called films and write its name at the end of the line, for example 'films/midnight.mp4'.
   A film without a video plays a short trailer made from its poster. */
const FILMS=[['Midnight',[8,90,284,160],[110,96,176,99],''],['Bad Manners',[40,46,330,186],[112,82,186,105],''],['Thorns',[16,62,262,147],[14,235,170,96],''],['Velvet',[30,60,255,143],[95,130,175,98],''],['Last Round',[0,120,400,225],[90,150,200,112],''],["Don't Blink",[55,95,300,169],[115,225,190,107],'']]
  .map(([t,a,b,video])=>{const p=ART.find(x=>x.t===t),im=new Image();im.src=p.src;return{t,a,b,video,l:p.l,src:p.src,im}});
const grain=mk();grain.width=320;grain.height=180;{const g=grain.getContext('2d'),d=g.createImageData(320,180);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=26}g.putImageData(d,0,0)}
const endPane=mk();endPane.width=1280;endPane.height=720;const endCut=cutGlass(1280,720,[760,330],0,50);
// one frame of a trailer, t in seconds
function trailer(c,f,t){
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#070304';c.fillRect(0,0,1280,720);
  const fade=(a,b)=>clamp((t-a)*2.2)*clamp((b-t)*2.2),shot=(r,k,dx,al)=>{const w=r[2]/k,h=r[3]/k,x=r[0]+(r[2]-w)/2+dx*r[2]*.06,y=r[1]+(r[3]-h)/2;c.globalAlpha=al;c.imageSmoothingQuality='high';c.drawImage(f.im,clamp(x,0,400-w),y,w,h,0,0,1280,720);c.globalAlpha=1},
   say=(s,z,al,col='#fff',fo=BO,w='500')=>{c.globalAlpha=al;txt(c,s,640,360+z*.3,`${w} $ ${fo}`,z,col,'center',1080);c.globalAlpha=1},half=f.l.split('. ');
  if(t<3){const n=3-Math.floor(t),u=t%1;c.fillStyle='#d9cfca';c.fillRect(0,0,1280,720);c.fillStyle='#bfb2ad';c.beginPath();c.moveTo(640,360);c.arc(640,360,900,-Math.PI/2,-Math.PI/2+u*Math.PI*2);c.fill();c.strokeStyle='#1a1012';c.lineWidth=5;for(const r of[210,245]){c.beginPath();c.arc(640,360,r,0,7);c.stroke()}c.beginPath();c.moveTo(0,360);c.lineTo(1280,360);c.moveTo(640,0);c.lineTo(640,720);c.stroke();txt(c,String(n),640,470,`400 $ ${AN}`,300,'#1a1012','center')}
  else if(t<5.4)say('MARQUE presents',74,fade(3,5.4));
  else if(t<9)shot(f.a,1.02+(t-5.4)*.035,(t-7)*.5,fade(5.4,9));
  else if(t<11)say(half[0].replace(/\.$/,''),82,fade(9,11));
  else if(t<13.6)shot(f.b,1.25-(t-11)*.05,(12-t)*.6,fade(11,13.8));
  else if(t<15.4)say((half[1]||'Coming to a feed near you').replace(/\.$/,''),82,fade(13.6,15.4));
  else{const paintEnd=c=>{c.fillStyle='#8f0d26';c.fillRect(0,0,1280,720);big(c,f.t.toUpperCase(),640,490,1120,'#fff','center',380)};
    if(t<17.6){paintEnd(c);const k=clamp((t-15.4)*8);if(k<1){c.fillStyle=`rgba(255,255,255,${1-k})`;c.fillRect(0,0,1280,720)}}
    else{c.fillStyle='#070304';c.fillRect(0,0,1280,720);say('The end. Yours could be next.',70,clamp((t-18.2)*1.5)*clamp((21.4-t)*2));if(t<19.6){const g=endPane.getContext('2d');paintEnd(g);breakGlass(c,1,endPane,endCut,Math.max(.002,(t-17.6)/2),'#ffd5dc');c.setTransform(1,0,0,1,0,0)}}}
  c.globalAlpha=1;c.save();c.globalCompositeOperation='overlay';c.imageSmoothingEnabled=false;c.drawImage(grain,-Math.random()*200,-Math.random()*120,1600,900);c.restore();
  c.fillStyle='#000';c.fillRect(0,0,1280,58);c.fillRect(0,662,1280,58);
}
