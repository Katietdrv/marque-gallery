/* The shop: three pages. Posts hang in a long bending corridor, reels run on an endless ribbon, websites live on a wall without an end. */
const SHOP=(()=>{
const dlg=$('#shop'),cv=$('#sgl'),rand=(a,b)=>a+Math.random()*(b-a),mix=(a,b,t)=>a+(b-a)*t,out=t=>1-(1-t)**3,TABS=['posts','reel','site'];
const inShop=l=>{const o=l.filter(x=>!x.out);return o.length?o:l};
let tab='posts',on=false,A=[],F=[],W=[],n=3,sec=10,cells=[],like='',handle='';

/* ---------- small maths ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const eye=(x,y,z,yaw,pit)=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),R=[cy,0,sy],U=[sy*sp,cp,-cy*sp],B=[-sy*cp,sp,cy*cp],d=v=>-(v[0]*x+v[1]*y+v[2]*z);return new Float32Array([R[0],U[0],B[0],0,R[1],U[1],B[1],0,R[2],U[2],B[2],0,d(R),d(U),d(B),1])};
let VP=null,CW=1,CH=1;
const proj=p=>{const w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return w<.05?null:[(VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12])/w*.5*CW+CW/2,CH/2-(VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13])/w*.5*CH,w]};
const inQuad=(q,x,y)=>{let s=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(c){if(s&&Math.sign(c)!==s)return false;s=Math.sign(c)}}return true};
const boxOf=q=>{const x=q.map(p=>p[0]),y=q.map(p=>p[1]),l=Math.min(...x),t=Math.min(...y);return{left:l,top:t,width:Math.max(...x)-l,height:Math.max(...y)-t}};

/* ---------- the canvas ---------- */
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});let ok=!!gl,P={},grid=null,q=1,lost=false;
const H='#version 300 es\nprecision highp float;precision highp sampler2DArray;\n';
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,H+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'a');gl.bindAttribLocation(p,1,'c');gl.linkProgram(p);const u={},k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<k;i++){const m=gl.getActiveUniform(p,i).name;u[m]=gl.getUniformLocation(p,m)}return{p,u}}
const BOX='float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}\n';
const RT=3.3,TW=1.32,TH=1.65,TL=54,TK=1/15,BACK=7;
function gear(){
  P.t=prog(`in vec2 a;in vec4 c;uniform mat4 VP;uniform float S,K,E,hov,V;out vec2 u;flat out float l;out float d;flat out float h;
void main(){float s=mod(c.x-S,${TL}.)-${BACK}.,k=s*K;vec3 C=vec3((1.-cos(k))/K,0.,-sin(k)/K),T=vec3(sin(k),0.,-cos(k)),L=vec3(-cos(k),0.,-sin(k));
float e=clamp(E*2.4-fract(c.w*.618)*1.4,0.,1.);e=1.-pow(1.-e,3.);h=step(abs(c.w-hov),.5);
vec3 n=L*cos(c.y)+vec3(0.,sin(c.y),0.),U=-L*sin(c.y)+vec3(0.,cos(c.y),0.);float g=mix(.15,1.,e)*(1.+.07*h);
vec3 p=C+n*(${RT}-.42*h)*mix(.25,1.,e)+(T*a.x*${TW}+U*a.y*${TH})*g;gl_Position=VP*vec4(p,1.);u=vec2(a.x+.5,.5-a.y);l=c.z;d=s;if(e<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
`in vec2 u;flat in float l;in float d;flat in float h;uniform sampler2DArray T;uniform float V;out vec4 o;
void main(){float k=clamp(V*.02,-.05,.05);vec3 c=abs(k)<.002?texture(T,vec3(u,l)).rgb:vec3(texture(T,vec3(u+vec2(k,0.),l)).r,texture(T,vec3(u,l)).g,texture(T,vec3(u-vec2(k,0.),l)).b);
vec2 e=min(u,1.-u)*vec2(${TW},${TH});float b=min(e.x,e.y),w=fwidth(b);c=mix(mix(vec3(.97),vec3(.93,.12,.29),h),c,smoothstep(.045-w,.045+w,b));
float f=smoothstep(30.,5.,d);c*=mix(.1,1.,f)*(.86+.14*h);o=vec4(mix(vec3(.047,.024,.027),c,smoothstep(43.,24.,d)),1.);}`);
  P.r=prog(`in vec2 a;in vec4 c;uniform mat4 VP;uniform sampler2D path;uniform float D,LEN,TOT,E,hov;uniform vec2 sz;out vec2 u;out float z;flat out float h;
vec3 at(float s){float f=clamp(s/LEN,0.,1.)*1200.;int i=int(min(f,1199.));return mix(texelFetch(path,ivec2(i,0),0).xyz,texelFetch(path,ivec2(i+1,0),0).xyz,f-float(i));}
void main(){float m=mod(c.x+D,TOT);h=step(abs(c.w-hov),.5);if(m<sz.x||m>LEN-sz.x||m>LEN*E){gl_Position=vec4(2.,2.,2.,1.);return;}
float s=m+a.x*sz.x;vec3 p=at(s),t=normalize(at(s+.06)-at(s-.06)),U=normalize(vec3(0.,1.,0.)-t*t.y);p+=U*a.y*sz.y*(1.+.05*h);gl_Position=VP*vec4(p,1.);u=vec2(a.x+.5,.5-a.y);z=-p.z;}`,
BOX+`in vec2 u;in float z;flat in float h;uniform sampler2D T;uniform vec2 sz,cov;uniform vec3 mv;uniform float R;out vec4 o;
void main(){float d=box((u-.5)*sz,sz*.5,.05),w=fwidth(d),a=1.-smoothstep(-w,w,d);if(a<.02)discard;vec2 q=u;if(!gl_FrontFacing)q.x=1.-q.x;q=(q-.5)*cov*mv.z+.5+mv.xy;
vec3 c=R>.5?texture(T,q).rgb:vec3(.18,.03,.07);float b=smoothstep(-.03-w,-.03,d);c=mix(c,mix(vec3(1.),vec3(1.,.3,.45),h),b*(.75+.25*h));float f=smoothstep(26.,8.5,z);c=mix(vec3(.29,.03,.09),c,.16+.84*f);o=vec4(c*a,a);}`);
  P.g=prog(`in vec2 a;uniform vec4 Q;uniform vec2 R,V;out vec2 u;void main(){vec2 pad=abs(V)*.5+1.;vec2 p=Q.xy+Q.zw*.5+a*(Q.zw+pad*2.);u=(p-Q.xy)/Q.zw;gl_Position=vec4(p/R*2.-1.,0.,1.);gl_Position.y*=-1.;}`,
BOX+`in vec2 u;uniform sampler2D T;uniform vec4 Q;uniform vec2 V,cov;uniform float rd,dim,hv,lab;out vec4 o;
vec4 tap(vec2 p){float d=box((p-.5)*Q.zw,Q.zw*.5,lab>.5?0.:7.),a=1.-smoothstep(-.8,.8,d);if(lab>.5){vec4 c=texture(T,clamp(p,0.,1.));return c*a;}vec3 c=rd>.5?texture(T,(clamp(p,0.,1.)-.5)*cov+.5).rgb:vec3(.1,.05,.06);c=mix(c,vec3(1.,.3,.45),smoothstep(-3.4,-2.4,d)*hv);return vec4(c*a,a);}
void main(){vec2 v=V/Q.zw;float len=length(V);if(len<1.5){o=tap(u)*dim;return;}float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec4 s=vec4(0.);vec3 k=vec3(0.);float fr=clamp(len/70.,0.,1.);
for(int i=0;i<12;i++){float t=(float(i)+j)/12.-.5;vec3 w=mix(vec3(1.),vec3(smoothstep(-.28,.34,t),1.-smoothstep(.12,.5,abs(t))*.82,1.-smoothstep(-.34,.28,t)),fr);vec4 c=tap(u+v*t);s+=vec4(c.rgb*w,c.a);k+=w;}o=vec4(s.rgb/k,s.a/12.)*dim;}`);
  P.l=prog(`in vec2 a;void main(){gl_Position=vec4(a*2.,0.,1.);}`,`uniform vec2 P,R;uniform float Z,dim;out vec4 o;void main(){vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/Z+P);vec2 g=abs(fract(p/vec2(125.,107.5))-.5)*vec2(125.,107.5);float w=.6/Z,l=max(smoothstep(62.5-w*2.,62.5-w,g.x),smoothstep(53.75-w*2.,53.75-w,g.y));o=vec4(1.,.55,.65,1.)*l*.13*dim;}`);
  const NX=26,NY=2,v=[],ix=[];for(let y=0;y<=NY;y++)for(let x=0;x<=NX;x++)v.push(x/NX-.5,y/NY-.5);for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*(NX+1)+x;ix.push(i,i+1,i+NX+1,i+1,i+NX+2,i+NX+1)}
  const vb=gl.createBuffer(),ib=gl.createBuffer(),sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),gl.STATIC_DRAW);
  const vao=(b,inst)=>{const o=gl.createVertexArray();gl.bindVertexArray(o);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);if(b===vb)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1)}gl.bindVertexArray(null);return o};
  grid={n:ix.length,ti:gl.createBuffer(),flat:vao(sb)};grid.t=vao(sb,grid.ti);grid.ribbon=b=>vao(vb,b);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([24,10,13,255]));for(const[k,v]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);return t};
const up=(o,src)=>{gl.bindTexture(gl.TEXTURE_2D,o.tx);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);o.rd=1}catch{}};
const cover=(w,h,a)=>{const v=w/h;return v>a?[a/v,1]:[1,v/a]};

/* ---------- posts: the corridor ---------- */
let TI=[],tunnel=null;
function wall(){const L=A.slice(0,120),P0=-74*PI/180,st=(TH+.17)/RT,rows=6;TI=[];let id=0;for(let r=0;r<rows;r++){const ph=P0+(r+.5)*st,k=Math.max(4,Math.round(TL/((TW+.17)/(1+RT*Math.cos(ph)*TK))));for(let i=0;i<k;i++)TI.push([i*TL/k+r*.61,ph,(i*7+r*11)%L.length,id++])}
  gl.bindBuffer(gl.ARRAY_BUFFER,grid.ti);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(TI.flat()),gl.STATIC_DRAW);if(tunnel)gl.deleteTexture(tunnel);const tw=L.length>60?288:360,th=tw*1.25;tunnel=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tunnel);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,5,gl.RGBA8,tw,th,L.length);for(const[k,v]of[['MIN_FILTER','LINEAR_MIPMAP_LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl['TEXTURE_'+k],gl[v]);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,0);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
  const c=mk(tw,th),x=c.getContext('2d'),me=tunnel;x.fillStyle='#2b0810';x.fillRect(0,0,tw,th);for(let i=0;i<L.length;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,tw,th,1,gl.RGBA,gl.UNSIGNED_BYTE,c);let left=L.length,mt;x.imageSmoothingQuality='high';L.forEach((a,i)=>{const im=new Image();im.onload=()=>{if(me!==tunnel)return;const[s,t]=cover(im.naturalWidth,im.naturalHeight,tw/th),w=im.naturalWidth*s,h=im.naturalHeight*t;x.drawImage(im,(im.naturalWidth-w)/2,(im.naturalHeight-h)/2,w,h,0,0,tw,th);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tunnel);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,tw,th,1,gl.RGBA,gl.UNSIGNED_BYTE,c);left--;clearTimeout(mt);const f=()=>{if(me===tunnel){gl.bindTexture(gl.TEXTURE_2D_ARRAY,tunnel);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,4);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)}};left?mt=setTimeout(f,120):f()};im.src=a.wall||a.src})}
const tcard=c=>{const s=mod(c[0]-pos.s,TL)-BACK,k=s*TK,C=[(1-Math.cos(k))/TK,-Math.sin(k)/TK],T=[Math.sin(k),-Math.cos(k)],L=[-Math.cos(k),-Math.sin(k)],cf=Math.cos(c[1]),sf=Math.sin(c[1]);return[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y])=>proj([C[0]+L[0]*cf*RT+T[0]*x*TW-L[0]*sf*y*TH,sf*RT+cf*y*TH,C[1]+L[1]*cf*RT+T[1]*x*TW-L[1]*sf*y*TH]))};
const tpick=(x,y)=>{let b=null;for(const c of TI){const s=mod(c[0]-pos.s,TL)-BACK;if(s<-2||s>22||(b&&s>b.s))continue;const g=tcard(c);if(g.every(Boolean)&&inQuad(g,x,y))b={s,id:c[3],i:c[2],box:boxOf(g)}}return b};

/* ---------- reels: the ribbon ---------- */
const RW=1.5,RH=2.42,RS=RW+.07;let rp=null,LEN=1,TOT=1,fl=[],path_=null;
function rail(){const pts=[],N=1200;for(let i=0;i<=600;i++){const t=i/600,ph=mix(-1.5,PI*2+1.35,t),c=Math.cos(ph),u=2*t-1,dp=c>0?7.4+15*c**.9:7.4+2*c,sp=(a,b)=>clamp((t-a)/(b-a)),ed=.84+.5*(1-sp(0,.14))+.8*sp(.84,1);pts.push([ed*Math.sin(ph)*dp*.561,.5*Math.sign(u)*Math.abs(u)**1.35*dp*.74,-dp])}
  const acc=[0];for(let i=1;i<pts.length;i++)acc.push(acc[i-1]+Math.hypot(...pts[i].map((v,k)=>v-pts[i-1][k])));LEN=acc.at(-1);path_=new Float32Array((N+1)*4);for(let i=0,j=0;i<=N;i++){const s=i/N*LEN;while(j<pts.length-2&&acc[j+1]<s)j++;const f=clamp((s-acc[j])/(acc[j+1]-acc[j]));for(let k=0;k<3;k++)path_[i*4+k]=mix(pts[j][k],pts[j+1][k],f)}
  rp=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,rp);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N+1,1,0,gl.RGBA,gl.FLOAT,path_);for(const k of['MIN','MAG'])gl.texParameteri(gl.TEXTURE_2D,gl[`TEXTURE_${k}_FILTER`],gl.NEAREST);for(const k of['S','T'])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_WRAP_'+k],gl.CLAMP_TO_EDGE)}
const rat=s=>{const f=clamp(s/LEN)*1200,i=Math.min(1199,f|0),k=f-i;return[0,1,2].map(q=>mix(path_[i*4+q],path_[i*4+4+q],k))};
function film(){if(!rp)rail();fl.forEach(f=>{gl.deleteTexture(f.tx);gl.deleteBuffer(f.b);f.v?.pause()});const L=F.slice(0,14),m=L.length*Math.ceil(LEN/RS/L.length);TOT=m*RS;fl=L.map((f,i)=>{const b=gl.createBuffer(),d=[];for(let k=i;k<m;k+=L.length)d.push(k*RS,0,0,k);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);const o={f,i,b,n:d.length/4,tx:tex(),vao:grid.ribbon(b),cov:[1,1],ks:d.filter((_,k)=>k%4===3)},im=new Image();im.onload=()=>{if(o.v?.readyState>1)return;up(o,im);o.cov=cover(im.naturalWidth,im.naturalHeight,RW/RH)};im.src=f.src;return o})}
const rcard=(o,k)=>{const m=mod(k*RS+pos.r,TOT);if(m<RW||m>LEN-RW)return null;const c=rat(m);if(-c[2]>11)return null;const l=rat(m-RW/2),r=rat(m+RW/2),h=RH/2,g=[[l,h],[r,h],[r,-h],[l,-h]].map(([p,y])=>proj([p[0],p[1]+y,p[2]]));return g.every(Boolean)?{g,z:-c[2]}:null};
const rpick=(x,y)=>{let b=null;for(const o of fl)for(const k of o.ks){const c=rcard(o,k);if(c&&(!b||c.z<b.z)&&inQuad(c.g,x,y))b={z:c.z,id:k,i:o.i,box:boxOf(c.g)}}return b};
const seenFilm=o=>o.ks.some(k=>{const m=mod(k*RS+pos.r,TOT);return m>RW&&m<LEN-RW&&-rat(m)[2]<16});

/* ---------- websites: the wall without an end ---------- */
const GW=2500,GH=2150,PX=500,PY=430,YO=[0,130,60,190,90],WD=[418,452,398,440,410];let ws=[],LAY=[],big=null;
function plaza(){ws.forEach(o=>{gl.deleteTexture(o.tx);gl.deleteTexture(o.lb.tx);o.v?.pause()});ws=W.slice(0,24).map((s,i)=>{const o={s,i,tx:tex(),cov:[1,1],lb:{tx:tex()}},c=mk(900,72),x=c.getContext('2d');x.textBaseline='middle';x.fillStyle='#fff';x.font='500 40px "Bodoni Moda",serif';x.fillText(s.n,4,38,560);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);up(o.lb,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(s.parts||s.still){const im=new Image();im.onload=()=>{if(o.v?.readyState>1)return;up(o,im);o.cov=cover(im.naturalWidth,im.naturalHeight,1.6)};im.src=s.im.src}else o.c=mk(720,450);return o});
  LAY=[];const m=ws.length,G=[],use=Array(m).fill(0);for(let i=0;i<5;i++)for(let j=0;j<5;j++){const near=[[-1,0],[0,-1],[-1,-1],[-1,1],[0,-2],[1,0],[0,1],[0,2],[1,1],[1,-1]].map(([a,b])=>G[mod(i+a,5)*5+mod(j+b,5)]);let k=0,bs=1e9;for(let q=0;q<m;q++){const c=use[q]*3+near.reduce((s,v,n)=>s+(v===q?(n<2?40:12):0),0)+mod(q-i*5-j,m)*.01;if(c<bs){bs=c;k=q}}use[k]++;G[i*5+j]=k;const w=WD[(i+j*2)%5];LAY.push([k,i*PX+50+(j%2)*26,j*PY+YO[i]*.8+40,w,w/1.6])}}
const zoom=()=>Math.max(.68,CW/1330);
function sites(){const z=zoom(),o=[];for(const c of LAY){let x=mod(c[1]-pos.x,GW),y=mod(c[2]-pos.y,GH);if(x>GW-c[3]-60)x-=GW;if(y>GH-c[4]-90)y-=GH;if(x*z<CW+40&&y*z<CH+40)o.push({k:c[0],x:x*z,y:y*z,w:c[3]*z,h:c[4]*z})}return o}
const gpick=(x,y)=>{const c=sites().find(c=>x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h);return c?{i:c.k,id:c.k,box:{left:c.x,top:c.y,width:c.w,height:c.h},c}:null};

/* ---------- moving pictures ---------- */
let turn=0;
function feed_(list,t,room){const r=[];for(const o of list){const s=o.f||o.s;if(!s.parts)continue;const see=room.has(o);if(see&&!o.v&&!calm){o.v=fresh();o.v.poster='';if(o.v.requestVideoFrameCallback){const q=o.v,f=()=>{o.nw=1;q.requestVideoFrameCallback(f)};q.requestVideoFrameCallback(f)}loopURL(s).then(u=>{o.v.src=u}).catch(()=>{})}if(!o.v)continue;if(see){o.gone=0;if(o.v.paused&&o.v.src)o.v.play().catch(()=>{});if(o.v.readyState>1&&(o.v.requestVideoFrameCallback?o.nw:o.v.currentTime!==o.lt)){o.wait=(o.wait||0)+1;r.push(o)}}else if(!o.v.paused&&(o.gone=(o.gone||0)+1)>150)o.v.pause()}
  r.sort((a,b)=>b.wait-a.wait);for(const o of list)if(o.sv&&o.sv.readyState>1){up(o,o.sv);o.cov=cover(o.sv.videoWidth,o.sv.videoHeight,RW/RH)}for(let i=0;i<Math.min(list===fl?5:2,r.length);i++){const o=r[i];o.nw=o.wait=0;if(o.sv)continue;up(o,o.v);o.lt=o.v.currentTime;const a=o.f?RW/RH:1.6;o.cov=cover(o.v.videoWidth,o.v.videoHeight,a)}turn+=2;
  const d=list.filter(o=>o.c&&room.has(o));if(d.length&&(!calm||d.some(o=>!o.rd))){const o=d.find(o=>!o.rd)||d[(turn>>1)%d.length],x=o.c.getContext('2d');x.setTransform(.45,0,0,.45,0,0);x.globalAlpha=1;o.s.d(x,(calm?2:t)+o.i,.5+sx*.6,.5+sy*.6);up(o,o.c)}}

/* ---------- moving through it ---------- */
const pos={s:0,r:0,x:900,y:500},vel={a:0,b:0};let enter=0,last=0,hov=-1,px=0,py=0,sx=0,sy=0,drag=null,open_=null,still_=0,slow=0,cnt=0,even=.016;
const base=()=>calm?0:tab==='posts'?1.15:tab==='reel'?1.7:.35;
function size(){const r=cv.getBoundingClientRect();CW=Math.max(1,r.width);CH=Math.max(1,r.height);const d=Math.min(devicePixelRatio||1,2)*q,w=Math.round(CW*d),h=Math.round(CH*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
let hold=false;function tick(t){if(!on)return;requestAnimationFrame(tick);if(!hold)draw(t)}
function draw(t){if(document.hidden||wt||(D('view').open&&!open_)||D('own').open||!ok||lost)return;const raw=(t-last)/1000,dt=Math.min(.05,raw||.016);last=t;
  if(raw>0&&raw<.2){cnt++;slow+=raw>.027?1:-.6;slow=Math.max(0,slow);if(cnt>90&&slow>50&&q>.7&&(devicePixelRatio||1)*q>1){q*=.85;slow=0;cnt=0;size()}}
  enter=calm?1:Math.min(1,enter+dt/(tab==='reel'?1.5:1.9));sx+=(px-sx)*.07;sy+=(py-sy)*.07;const rush=calm?0:(1-enter)**2,busy=drag||still_;
  if(!drag){const f=Math.exp(-(tab==='site'?3.4:2.4)*dt);vel.a*=f;vel.b*=f}
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(tab==='posts')posts(dt,rush,busy);else if(tab==='reel')reels(t/1000,dt,rush,busy);else gallery(t/1000,dt,rush,busy)}
function posts(dt,rush,busy){const v=(busy&&!drag?0:drag?0:base())+vel.a+rush*26;pos.s+=v*dt;const a=CW/CH,tall=a<1;VP=mul(persp(tall?1.25:1.02,a,.05,90),eye(tall?.7:1.15,.05+sy*-.25,.2,(tall?-.42:innerWidth<901?-.36:.06)+sx*.09,.02-sy*.06));
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);const{p,u}=P.t;gl.useProgram(p);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.S,pos.s);gl.uniform1f(u.K,TK);gl.uniform1f(u.E,enter);gl.uniform1f(u.hov,hov);gl.uniform1f(u.V,v>3?v-3:v<-3?v+3:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tunnel);gl.bindVertexArray(grid.t);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,TI.length);gl.bindVertexArray(null)}
function reels(t,dt,rush,busy){even=mix(even,dt,Math.abs(dt-even)>.02?.5:.08);keep_+=((under&&at_&&enter>.95?0:1)-keep_)*(1-Math.exp(-even*(under?7:2.2)));if(keep_<.004)keep_=0;const v=(drag?0:base()*keep_)+vel.a+rush*20;pos.r+=v*even;if(at_&&!drag&&++tk%(keep_>.02||Math.abs(vel.a)>.05?2:10)===0)over(...at_);const a=CW/CH,fov=a<1.6?2*Math.atan(.561/Math.max(a,1)):.61;VP=mul(persp(fov,a,.1,60),eye(sx*.5,-sy*.35,0,sx*.05,(a<.9?.2:0)-sy*.03));
  const h=$('.huge',dlg);if(h){const k=Math.sin(t*.17)*7+clamp(v*.35,-9,9);h.children[0].style.transform=`translate3d(${-k}vw,0,0)`;h.children[1].style.transform=`translate3d(${k}vw,0,0)`}
  const room=new Set(fl.filter(seenFilm));feed_(fl,t,room);gl.enable(gl.BLEND);gl.enable(gl.DEPTH_TEST);const{p,u}=P.r;gl.useProgram(p);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1f(u.D,pos.r);gl.uniform1f(u.LEN,LEN);gl.uniform1f(u.TOT,TOT);gl.uniform1f(u.E,out(enter));gl.uniform1f(u.hov,hov);gl.uniform2f(u.sz,RW,RH);gl.uniform1i(u.T,0);gl.uniform1i(u.path,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rp);gl.activeTexture(gl.TEXTURE0);
  for(const o of fl){gl.bindTexture(gl.TEXTURE_2D,o.tx);gl.uniform2f(u.cov,...o.cov);const w=o.f.parts||calm?0:1,g=t*.42+o.i*1.7;gl.uniform3f(u.mv,Math.sin(g)*.07*w,Math.cos(g*.8)*.08*w,1-w*(.24+.07*Math.sin(g*.6)));gl.uniform1f(u.R,o.rd?1:0);gl.bindVertexArray(o.vao);gl.drawElementsInstanced(gl.TRIANGLES,grid.n,gl.UNSIGNED_SHORT,0,o.n)}gl.bindVertexArray(null)}
function gallery(t,dt,rush,busy){const z=zoom(),b=open_||busy?0:base();if(!drag&&!open_){pos.x+=(vel.a+(b*.8+rush*46)*60)*dt;pos.y+=(vel.b+(b*.45-rush*30)*60)*dt}
  const vx=open_?0:clamp((vel.a/60+rush*46)*2.4,-150,150)*z,vy=open_?0:clamp((vel.b/60-rush*30)*2.4,-150,150)*z,see=sites(),room=new Set(see.map(c=>ws[c.k]));feed_(ws,t,room);const d=cv.width/CW;let e=0;if(open_){open_.p=clamp(open_.p+dt/(calm?.01:open_.dir>0?.62:.45)*open_.dir);e=open_.dir>0?1-(1-open_.p)**4:open_.p**2;}
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.bindVertexArray(grid.flat);gl.useProgram(P.l.p);gl.uniform2f(P.l.u.P,mod(pos.x,GW),mod(pos.y,GH));gl.uniform2f(P.l.u.R,cv.width,cv.height);gl.uniform1f(P.l.u.Z,z*d);gl.uniform1f(P.l.u.dim,1-e);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const{p,u}=P.g;gl.useProgram(p);gl.uniform2f(u.R,cv.width,cv.height);gl.uniform2f(u.V,vx*d,vy*d);
  const dr=(tx,rd,cov,x,y,w,h,dim,lab,hv)=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform4f(u.Q,x*d,y*d,w*d,h*d);gl.uniform2f(u.cov,...cov);gl.uniform1f(u.rd,rd?1:0);gl.uniform1f(u.dim,dim);gl.uniform1f(u.lab,lab);gl.uniform1f(u.hv,hv);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  for(const c of see){const o=ws[c.k],hv=hov===c.k&&!drag?1:0;if(open_&&open_.k===c.k&&Math.hypot(c.x-open_.x,c.y-open_.y)<4)continue;dr(o.tx,o.rd,o.cov,c.x,c.y,c.w,c.h,1-e*.85,0,hv);dr(o.lb.tx,1,[1,1],c.x,c.y+c.h+8*z,c.w,c.w*.08,1-e,1,0)}
  if(open_){const c=open_,o=ws[c.k];gl.uniform2f(u.V,0,0);let W1=CW,H1=CW/1.6;if(H1<CH){H1=CH;W1=CH*1.6}dr(o.tx,o.rd,o.cov,mix(c.x,(CW-W1)/2,e),mix(c.y,(CH-H1)/2,e),mix(c.w,W1,e),mix(c.h,H1,e),1,0,1-e);if(c.dir>0&&c.p>=1&&!c.done){c.done=1;openSite(SITES.indexOf(o.s))}if(c.dir<0&&c.p<=0)open_=null}gl.bindVertexArray(null)}

/* ---------- touching it ---------- */
// a reel under the mouse: the ribbon stops, the reel plays on, and a small glass bubble offers its sound
const bub=$('#bub');let under=null,keep_=1,snd=null,rest=0,restI=-1,calm_=0;
function glass(cx,cy){const r=cv.getBoundingClientRect(),h=pick_(cx-r.left,cy-r.top);at_=[cx,cy];under=h;hov=h?h.id:-1;still_=0;cv.style.cursor=h?'pointer':'';$('#stip').style.opacity=0;if(snd&&!snd.bye&&(!h||h.i!==snd.i))hush_();
  // not all the time: only when the line stands still on one reel, or after a click. While the sound plays it goes away again
  const now=performance.now();if(!h||h.id!==restI){restI=h?h.id:-1;rest=now;calm_=0}if(h&&Math.hypot(cx-(over.x??cx),cy-(over.y??cy))>3)calm_=0;over.x=cx;over.y=cy;const mine_=snd&&!snd.bye&&h&&snd.i===h.i;if(mine_&&snd.on&&!snd.none){calm_||=now}else calm_=0;
  const seen=h&&!drag&&(mine_||keep_<.05&&now-rest>450)&&!(calm_&&now-calm_>2200&&!bub.matches(':hover'));bub.classList.toggle('see',!!seen);bub.hidden=!h;if(!h)return;const f=F[h.i],me=snd&&!snd.bye&&snd.i===h.i;bub.classList.toggle('on',!!me&&snd.on);$('b',bub).textContent=!f.parts?'Open':!me?'Turn on':snd.none?'No sound':snd.on?'On':snd.again?'Click again':'One moment';$('button',bub).hidden=!f.parts;
  const w=bub.offsetWidth,x=clamp(h.box.left+h.box.width/2+r.left,w/2+10,innerWidth-w/2-10),y=Math.min(h.box.top+h.box.height*.78,CH-($('#pg_reel .strip')?.offsetHeight||0)*.8)+r.top;bub.style.translate=`${x-w/2}px ${y-17}px`}
// the sound fades away, the small silent loop takes over again
function hush_(now){const s=snd;if(!s||s.bye&&!now)return;s.bye=true;const v=s.v,end=()=>{v.pause();if(s.o)s.o.sv=null;if(snd===s)snd=null};if(now||!s.on)return end();let k=v.volume;const f=()=>{k-=.09;if(k<=0||snd!==s)return end();v.volume=k;setTimeout(f,30)};f()}
function sound(i){const f=F[i];if(snd&&!snd.bye&&snd.i===i){if(snd.again){snd.again=0;go(snd);return}hush_();return}hush_(true);const v=document.createElement('video');v.playsInline=v.loop=true;v.preload='auto';const s=snd={i,v,o:fl.find(o=>o.i===i)};
  reel(f).then(u=>{if(snd!==s||s.bye)return;v.src=u;go(s)}).catch(()=>{if(snd===s){snd=null;toast('This reel did not load.')}})}
function go(s){s.v.play().then(()=>{if(snd!==s||s.bye)return s.v.pause();s.on=1;if(s.o)s.o.sv=s.v;const t=s.v.currentTime;setTimeout(()=>{if(snd===s&&!s.v.paused&&(s.v.webkitAudioDecodedByteCount===0||s.v.mozHasAudio===false)){s.none=1;s.on=0}},1200)}).catch(()=>{if(snd===s)s.again=1})}
$('button',bub).onclick=()=>{if(under)watch(under.i,{left:under.box.left,top:under.box.top,width:under.box.width,height:under.box.height})};
bub.addEventListener('pointerleave',e=>{if(e.relatedTarget!==cv)away_()});
const away_=()=>{at_=null;under=null;hov=-1;still_=0;$('#stip').style.opacity=0;bub.hidden=true;hush_()};
// what lies under the mouse. The ribbon keeps moving, so we also look when the mouse rests
let at_=null,tk=0;const over=(cx,cy)=>{if(tab==='reel')return glass(cx,cy);const r=cv.getBoundingClientRect(),h=pick_(cx-r.left,cy-r.top),tp=$('#stip');at_=[cx,cy];hov=h?h.id:-1;still_=h&&tab==='posts'?1:0;cv.style.cursor=h?'pointer':'';tp.textContent=!h?'':tab==='posts'?'Put it on the page':tab==='reel'?'Watch '+F[h.i].t:'';tp.style.opacity=h&&tab!=='site'?1:0;tp.style.transform=`translate(${Math.min(cx+18,innerWidth-200)}px,${cy+20}px)`};
const pick_=(x,y)=>VP||tab==='site'?tab==='posts'?tpick(x,y):tab==='reel'?rpick(x,y):gpick(x,y):null;
cv.addEventListener('pointerdown',e=>{if(open_||!ok)return;drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()};vel.a=vel.b=0;try{cv.setPointerCapture(e.pointerId)}catch{}cv.classList.add('g')});
cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();if(e.pointerType==='mouse'){px=(e.clientX-r.left)/CW-.5;py=(e.clientY-r.top)/CH-.5}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now(),dt=Math.max(8,now-drag.t)/1000;drag.x=e.clientX;drag.y=e.clientY;drag.t=now;let a=0,b=0;if(tab==='posts'){a=(-dx-dy*.4)*.0125;pos.s+=a}else if(tab==='reel'){a=dx*.011;pos.r+=a}else{const z=zoom();a=-dx/z;b=-dy/z;pos.x+=a;pos.y+=b}vel.a=mix(vel.a,a/dt,.5);vel.b=mix(vel.b,b/dt,.5);return}
  if(e.pointerType==='mouse')over(e.clientX,e.clientY)});
const lift=e=>{if(!drag)return;const g=drag;drag=null;cv.classList.remove('g');if(performance.now()-g.t>90)vel.a=vel.b=0;vel.a=clamp(vel.a,tab==='site'?-4200:-34,tab==='site'?4200:34);vel.b=clamp(vel.b,-4200,4200);if(e.type==='pointerup'&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)<7){const r=cv.getBoundingClientRect(),h=pick_(e.clientX-r.left,e.clientY-r.top);if(!h)return;h.box={...h.box,left:h.box.left+r.left,top:h.box.top+r.top};vel.a=vel.b=0;if(tab==='posts')hangIt(h.i,h.box);else if(tab==='reel'){if(e.pointerType==='mouse'&&F[h.i].parts){sound(h.i);over(e.clientX,e.clientY)}else watch(h.i,h.box)}else walkIn(h)}};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('pointerleave',e=>{if(!bub.contains(e.relatedTarget))away_()});
dlg.addEventListener('wheel',e=>{if(open_||e.target.closest('.scr')||$('.watch',dlg))return;const w=clamp(e.deltaY||e.deltaX,-120,120);if(tab==='site'){e.preventDefault();vel.a+=clamp(e.deltaX,-120,120)*9;vel.b+=clamp(e.deltaY,-120,120)*9}else if(e.target===cv){e.preventDefault();vel.a=clamp(vel.a+w*.05,-30,30)}},{passive:false});
dlg.addEventListener('keydown',e=>{const k={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(!k||e.target.matches('input,textarea')||e.target.closest('.tabs'))return;const s=tab==='site'?900:9;vel.a+=k[0]*s+(tab==='site'?0:k[1]*s);vel.b+=k[1]*s});
const walkIn=h=>{open_={...h.c,p:0,dir:1};$('#stip').style.opacity=0};
const back=()=>{hov=-1;if(open_){open_.dir=-1}last=performance.now()};

/* ---------- words, days and prices ---------- */
const kindOf=p=>p==='posts'?'posts'+n:p==='reel'?'reel'+sec:'website';
function facts(){for(const p of TABS){const k=kindOf(p),w=$(`#pg_${p} .when`),d=est(k);w.innerHTML=`${price(k)?`<b>${price(k)}</b>`:''}<span><em>Estimate: ${esc(d)}</em><small>${esc(SET.note)} ${SET.changes===1?'1 round':SET.changes+' rounds'} of changes included.</small></span>`}
  $$('#snum button').forEach(b=>{const k='posts'+b.dataset.n;b.setAttribute('aria-pressed',+b.dataset.n===n);$('small',b).textContent=est(k,1)});$$('#ssec button,#owsec button').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.s===sec);$('small',b).textContent=est('reel'+b.dataset.s,1)});
  if(ownP)$('.when',D('own')).innerHTML=$(`#pg_${ownP} .when`).innerHTML;
  const t=$('.tray',dlg),m=basket.length;t.hidden=!m;$('b',t).textContent=m;$('i',t).textContent=total(basket);const g=k=>basket.filter(b=>kind(b)===k).length;$('#sadd').textContent=g(kindOf('posts'))?'In your basket. Add another?':`Add these ${n} posts`;$('#radd').textContent=g(kindOf('reel'))?'In your basket. Add another?':like?`Add one like ${like}`:'Add a reel'}
const invite=l=>$('#smine').innerHTML=mine('posts',l);
const words=()=>{invite();for(const p of TABS){const x=SET.text[p],e=$('#pg_'+p);$('h2',e).textContent=x.t;$('.ln',e).textContent=x.l;$('.get',e).textContent=x.g}$$('.tabs button',dlg).forEach(b=>b.hidden=SET.off.includes(b.dataset.tab)&&SET.off.length<3)};

/* ---------- posts: the Instagram page ---------- */
const ig=$('#igg');
function page(){while(ig.children.length>n)ig.lastElementChild.remove();while(ig.children.length<n){const b=document.createElement('button');b.type='button';ig.append(b)}[...ig.children].forEach((b,i)=>{const c=cells[i];b.className=c?'on':'';b.dataset.i=i;b.style.backgroundImage=c?`url("${c.src}")`:'';b.setAttribute('aria-label',c?`Square ${i+1}, ${c.t||'your photo'}. Press to take it off`:`Square ${i+1}, empty. Press to add your photo`)});const k=cells.slice(0,n).filter(Boolean).length;$('#igc').textContent=n;$('#sfill').textContent=k===n?'Shuffle the page':'Fill it for me';$('#igs').textContent=k?`${k} of ${n} on the page`:'Your page is waiting'}
// as many small posters behind each stone as it stands for
const fans=()=>$$('#snum .fan').forEach((f,q)=>{const k=(q+1)*3;f.innerHTML=Array.from({length:k},(_,i)=>`<i style="--k:${i-(k-1)/2};--n:${i};--s:${[17,11,8][q]};background-image:url('${A[(i*5+q*3)%A.length].wall||A[(i*5+q*3)%A.length].src}')"></i>`).join('')});
const free=()=>{for(let i=0;i<n;i++)if(!cells[i])return i;return-1};let next_=0;
const fly=(src,a,b,then)=>{if(calm||!a||!b?.width)return then();const f=document.createElement('div');f.className='flyer';f.style.backgroundImage=`url("${src}")`;f.style.width=b.width+'px';f.style.height=b.height+'px';dlg.append(f);const s=a.height/b.height,m=(x,y,k,r)=>`translate(${x}px,${y}px) scale(${k}) rotate(${r}deg)`;f.animate([{transform:m(a.left+a.width/2-b.width/2,a.top+a.height/2-b.height/2,s,0)},{transform:m(mix(a.left,b.left,.45),Math.min(a.top,b.top)-40,Math.max(s,1.35)*1.12,-5),offset:.45},{transform:m(b.left,b.top,1,0)}],{duration:680,easing:'cubic-bezier(.45,.05,.3,1)'}).onfinish=()=>{f.remove();then()}};
const set=(i,c,a)=>{const b=ig.children[i];if(!b)return;const me=b.getBoundingClientRect();cells[i]=c;fly(c.src,a,me.top<innerHeight&&me.bottom>0?me:null,()=>{page();b.classList.add('in');setTimeout(()=>b.classList.remove('in'),500)})};
const hangIt=(i,a)=>{let k=free();if(k<0){k=next_%n;next_++}invite(A[i].t);set(k,{src:A[i].src,t:A[i].t},a);if(innerWidth<900)toast(`${A[i].t} is on your page.`)};
$('#sfill').onclick=()=>{const full=free()<0,l=[...A].sort(()=>Math.random()-.5);let k=0;for(let i=0;i<n;i++){if(!full&&cells[i])continue;if(cells[i]?.im)continue;const a=l[k%l.length],j=i;setTimeout(()=>{if(j<n)set(j,{src:a.src,t:a.t},{left:rand(0,innerWidth*.4),top:rand(80,innerHeight*.7),width:120,height:150})},k++*75)}};
$('#sclear').onclick=()=>{cells=[];page()};
let want=-1;$('#sfile').onchange=async e=>{const l=(await Promise.all([...e.target.files].slice(0,9).map(read))).filter(Boolean);e.target.value='';let i=want;for(const im of l){if(i<0||i>=n||cells[i])i=free();if(i<0){toast(`The page has ${n} squares. Take one off first.`);break}set(i,{src:im.src,im});i=-1}};
// squares can be dragged to another place, pressed to add a photo, pressed again to take it off
let mv=null;ig.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&cells[+b.dataset.i])mv={b,i:+b.dataset.i,x:e.clientX,y:e.clientY,on:false}});
addEventListener('pointermove',e=>{if(!mv)return;const dx=e.clientX-mv.x,dy=e.clientY-mv.y;if(!mv.on&&Math.hypot(dx,dy)>8){mv.on=true;mv.b.classList.add('mv')}if(mv.on)mv.b.style.transform=`translate(${dx}px,${dy}px) scale(1.06) rotate(-2deg)`});
addEventListener('pointerup',e=>{if(!mv)return;const m=mv;mv=null;if(m.on){m.b.style.transform='';m.b.classList.remove('mv');m.b.style.pointerEvents='none';const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('#igg button');m.b.style.pointerEvents='';if(t){const j=+t.dataset.i;[cells[m.i],cells[j]]=[cells[j],cells[m.i]];page()}ig.dataset.no=1;setTimeout(()=>delete ig.dataset.no,60)}});addEventListener('pointercancel',()=>{if(mv){mv.b.style.transform='';mv.b.classList.remove('mv');mv=null}});
ig.onclick=e=>{const b=e.target.closest('button');if(!b||ig.dataset.no)return;const i=+b.dataset.i;if(cells[i]){cells[i]=null;page()}else{want=i;$('#sfile').click()}};
$('#snum').onclick=e=>{const b=e.target.closest('button');if(!b)return;n=+b.dataset.n;page();facts();[...ig.children].forEach((c,i)=>{c.style.setProperty('--dl',i*.03+'s');c.classList.add('in');setTimeout(()=>c.classList.remove('in'),700)})};
$('#igname').oninput=e=>handle=e.target.value.trim().replace(/^@/,'');
$('#sadd').onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;const w=await wish('posts');if(!w)return;b.disabled=true;try{const id=uid(),l=cells.slice(0,n).filter(Boolean),own=l.filter(c=>c.im).map(c=>c.im),t=[...new Set(l.filter(c=>c.t).map(c=>c.t))];if(own.length)await keep(id,own);if(w.files.length)await keepFiles(id,w.files);let im='art/velvet.jpg';if(l[0]){const i=l[0].im||await new Promise(r=>{const x=new Image();x.onload=x.onerror=()=>r(x);x.src=l[0].src});if(i.naturalWidth)im=small_(draw432(i))}
  put({k:'posts'+n,id,q:w.q,ln:w.ln,t:`${n} posts`,d:[handle?`For @${handle}`:'',t.length?`In the mood of ${t.join(', ')}`:'We choose the look for you',''].filter(Boolean).join('. '),im});invite()}finally{b.disabled=false}};
const draw432=i=>{const c=mk(432,540),[a,b]=cover(i.naturalWidth,i.naturalHeight,.8),w=i.naturalWidth*a,h=i.naturalHeight*b;c.getContext('2d').drawImage(i,(i.naturalWidth-w)/2,(i.naturalHeight-h)/2,w,h,0,0,432,540);return c};

/* ---------- reels: watching one ---------- */
$('#ssec').onclick=$('#owsec').onclick=e=>{const b=e.target.closest('button');if(b){sec=+b.dataset.s;facts()}};
/* ---------- their own idea: order a reel or a website without choosing one of ours ---------- */
const own=D('own');let ownP='';$('#owsec').innerHTML=$('#ssec').innerHTML;
$$('[data-own]',dlg).forEach(b=>b.onclick=()=>{ownP=b.dataset.own;like='';const r=ownP==='reel';$('#owt').textContent=r?'Your own reel':'Your own website';$('#owsec').hidden=!r;$('#owm').innerHTML=mine(ownP);$('#own_').textContent=r?'':SET.text.site.g;$('#stip').style.opacity=0;facts();own.showModal();$('.card_',own).scrollTop=0;if(innerWidth>900)$('#owm textarea').focus()});
$('#owx').onclick=()=>own.close();own.addEventListener('pointerdown',e=>{if(e.target===own)own.close()});own.addEventListener('close',()=>{$('#owm').innerHTML=''});
$('#owadd').onclick=async()=>{const p=ownP,q=await wish(p);if(!q)return;const id=uid();if(q.files.length)await keepFiles(id,q.files);put(p==='reel'?{k:'reel'+sec,id,q:q.q,ln:q.ln,t:`A ${sec} second reel`,d:'Made from your own idea',im:'art/marque.jpg'}:{k:'website',id,q:q.q,ln:q.ln,t:'Website design',d:'Made from your own idea. One index.html file, no backend',im:'art/marque.jpg'})};
let wt=null;function unwatch(){if(!wt)return;const w=wt;wt=null;HOUSE.reel=0;w.on=false;w.v?.pause();w.v?.removeAttribute('src');w.el.classList.add('bye');$('#pg_reel').classList.remove('w');setTimeout(()=>w.el.remove(),calm?0:320)}
function watch(i,a){unwatch();hush_(true);bub.hidden=true;at_=under=null;for(const o of fl)o.v?.pause();HOUSE.reel=1;$('#stip').style.opacity=0;const f=F[i];like=f.t;facts();const el=document.createElement('div'),w=wt={el,on:true};el.className='watch';el.innerHTML='<div class="scrn"></div><div class="wb"><h2></h2>'+mine('reel',f.t)+'<button class="btn" data-w="1">Next reel</button><button class="btn" data-w="0">Back to all reels</button></div>';$('.wb h2',el).textContent=f.t;const s=$('.scrn',el);
  if(f.parts||f.video){const v=w.v=document.createElement('video');v.playsInline=v.controls=v.loop=true;v.preload='auto';v.poster=f.src;s.append(v);const wl=document.createElement('p');wl.className='wl';wl.textContent='One moment';s.append(wl);v.addEventListener('playing',()=>wl.remove(),{once:true});(f.parts?reel(f):Promise.resolve(f.video)).then(u=>{if(!w.on)return;v.src=u;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})}).catch(()=>{wl.remove();toast('This reel did not load.')})}
  else{const c=mk(1280,720),x=c.getContext('2d');s.classList.add('wide');s.append(c);const t0=performance.now(),go=()=>{if(!w.on)return;trailer(x,f,calm?6:5.85+((performance.now()-t0)/1000)%11.75);requestAnimationFrame(go)};go()}
  el.onclick=e=>{const b=e.target.closest('[data-w]');if(b)b.dataset.w==='1'?watch((i+1)%F.length):unwatch();else if(e.target===el)unwatch()};$('#pg_reel').append(el);$('#pg_reel').classList.add('w');const r=s.getBoundingClientRect();if(a&&!calm&&r.width)s.animate([{transform:`translate(${a.left+a.width/2-r.left-r.width/2}px,${a.top+a.height/2-r.top-r.height/2}px) scale(${a.height/r.height})`,opacity:.4},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.9,.2,1)'})}
$('#radd').onclick=async()=>{const f=like&&F.find(f=>f.t===like),q=await wish('reel');if(!q)return;const id=uid();if(q.files.length)await keepFiles(id,q.files);put({k:'reel'+sec,id,q:q.q,ln:q.ln,t:`A ${sec} second reel`,d:f?`In the mood of ${f.t}`:'With motion and 3D',im:(f||F[0]).src});$('.watch .mine',dlg)?.replaceWith(Object.assign(document.createElement('div'),{className:'mine',innerHTML:'<h3>It is in your basket. <em>Lovely choice.</em></h3>'}))};

/* ---------- the pages ---------- */
function show(p,first){if(!TABS.includes(p)||(SET.off.includes(p)&&SET.off.length<3))p=TABS.find(x=>!SET.off.includes(x))||'posts';unwatch();hush_(true);bub.hidden=true;at_=under=null;const w=$('.wipe',dlg),go=()=>{tab=p;dlg.dataset.tab=p;TABS.forEach(x=>$('#pg_'+x).hidden=x!==p);$$('.tabs button',dlg).forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===p));vel.a=vel.b=0;enter=0;hov=-1;still_=0;open_=null;$('#stip').style.opacity=0;for(const o of[...fl,...ws])o.v?.pause();size();if(p==='posts')page();facts()};
  if(first||calm){go();return}w.classList.remove('go');void w.offsetWidth;w.classList.add('go');setTimeout(go,300)}
$('.tabs',dlg).onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.tab!==tab)show(b.dataset.tab)};
let built='';function open(p){{const a=STORE.posts.length?ART.filter(x=>!x.out):inShop(ART);A=[...STORE.posts,...a];F=STORE.reels.length?STORE.reels:inShop(FILMS)}W=inShop(SITES);on=true;last=performance.now();slow=cnt=0;words();fans();requestAnimationFrame(()=>{size();if(ok){try{if(!P.t)gear();const k=[A,F,W].map(l=>l.map(x=>(x.t||x.n+(x.live||''))+(x.id||'')).join()).join('|');if(k!==built){built=k;wall();film();plaza()}}catch(e){console.error(e);ok=false}}dlg.classList.toggle('plain',!ok);if(!ok)plain();show(p||tab,true);requestAnimationFrame(tick)})}
// without 3D: the same things as simple rows of pictures
function plain(){const r=$('#splain');r.hidden=false;const L={posts:A.map(a=>a.src),reel:F.map(f=>f.src),site:W.map(s=>s.im?.src||'art/marque.jpg')};r.innerHTML=TABS.map(p=>`<div data-r="${p}">${L[p].map((s,i)=>`<button data-i="${i}" style="background-image:url('${s}')"></button>`).join('')}</div>`).join('');r.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,a=b.getBoundingClientRect();tab==='posts'?hangIt(i,a):tab==='reel'?watch(i,a):openSite(SITES.indexOf(W[i]))}}
function added(){facts();const t=$('.tray',dlg);t.classList.remove('bump');void t.offsetWidth;t.classList.add('bump');toast('It is in your basket. Keep looking.')}
$('#shome').onclick=()=>{again='';dlg.close();if(HOUSE.room===4||!entered)goRoom(0)};
$('.tray',dlg).onclick=()=>{again=tab;openD('basket')};
dlg.addEventListener('close',()=>{on=false;hush_(true);bub.hidden=true;at_=under=null;unwatch();for(const o of[...fl,...ws])o.v?.pause()});cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});cv.addEventListener('webglcontextrestored',()=>{lost=false;P={};built='';rp=null;tunnel=null;fl=[];ws=[];if(on)open(tab)});
addEventListener('resize',()=>{if(on)size()});
return{open,added,prices:facts,back,show,get tab(){return tab},_:{pos,vel,sites,tpick,rpick,TI,go:dt=>{hold=true;draw(last+dt*1000)},q:()=>q}}})();
