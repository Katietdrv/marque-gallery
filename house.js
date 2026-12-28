/* The palace: a 3D engine and five places. x is left-right, y is up, z is front-back, in metres.
   0 foyer, 1 art room, 2 cinema, 3 showroom, 4 forecourt outside.
   The light in light.webp and palace.txt was calculated for exactly this geometry. If walls or furniture move, it has to be calculated again. */
const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const HOUSE={can:!!gl,ready:false,room:4,onhover(){},onpick(){},onroom(){},onload(){},play:0,push:0,sl:[0,0,0],peek:0};
// Which frame gets number 1, 2, 3 and so on, in the order a visitor sees them. If there is more to show than frames, the room goes on in another hall.
const SEQ={p:[9,8,11,10,13,12,15,14,17,16,19,18,21,20,23,22,25,24,27,26,29,28,7,6,5,4,3,2,1,0,32,31,30],f:[1,4,2,5,0,3],t:[2,3,4,5,0,1]};
// an upright phone sees less of the side walls, so there number 1 hangs a little further in
if(innerWidth<innerHeight)SEQ.p=[...SEQ.p.slice(8,22),...SEQ.p.slice(0,8),...SEQ.p.slice(22)];
const LIST={p:ART,f:FILMS,t:SITES};
HOUSE.halls={p:0,f:0,t:0};HOUSE.fit=k=>SEQ[k].length;HOUSE.count=k=>Math.ceil(LIST[k].length/SEQ[k].length);HOUSE.at=(k,s)=>(HOUSE.halls[k]*SEQ[k].length+SEQ[k].indexOf(s))%LIST[k].length;HOUSE.slot=(k,i)=>SEQ[k][i%SEQ[k].length];
const PI=Math.PI,GO=[1,.74,.4],WH=[1,1,1],BK=[.022,.013,.016];
if(gl){
const hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
const an=gl.getExtension('EXT_texture_filter_anisotropic');
/* ---------- shaders ---------- */
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
const prog=(v,f,at)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));(at||[]).forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=0.,s=.5;for(int i=0;i<5;i++){a+=vn(p)*s;p=p*2.03+7.1;s*=.5;}return a;}`;
const MAINV=`in vec3 P,N,C;in vec2 U,L;in vec4 K;uniform mat4 VP,M;uniform float plane,mir,time,sway;out vec3 w,n;out vec3 c;out vec2 u,l;out vec3 k;
void main(){vec4 q=M*vec4(P,1.);if(sway>0.)q.xyz+=vec3(sin(q.z*2.1+time*.9)*.05+sin(q.z*5.+time*1.7)*.015,0.,0.)*sway*clamp((6.8-q.y)*.3,0.,1.);if(sway<0.){float a=sway<-1.5?.6:1.;q.xyz+=vec3(sin(time*.8+q.x*1.3),sin(time*1.1+q.z)*.5,cos(time*.7+q.z*1.2))*.03*a;}
w=q.xyz;n=mat3(M)*N;c=C;u=U;l=L;k=K.rgb*K.rgb*4.;gl_Position=VP*vec4(q.x,mir<0.?2.*plane-q.y:q.y,q.z,1.);}`,MAINF=`precision highp float;precision highp samplerCube;
#define PIx 3.14159265
in vec3 w,n;in vec3 c;in vec2 u,l;in vec3 k;out vec4 o;
uniform sampler2D T,TM,LM,MIR;uniform samplerCube ENV;const int ty=TYPE;uniform int hasM;uniform vec3 eye,mn,mx,pc,hot,sl;uniform vec2 res;uniform float plane,mir,time,dim,envOn,useMir,hotk,hs,wave,scr,sxp,sgn,flick,boxy,rgh,fogk,mb;
${NOISE}
vec3 env(vec3 R,float r){if(envOn<.5)return vec3(.12,.09,.08);vec3 q=R;if(boxy>.5){vec3 a=(mn-w)/R,b=(mx-w)/R,m=max(a,b);float t=min(min(m.x,m.y),m.z);q=w+R*max(t,0.)-pc;}return textureLod(ENV,q,r*7.).rgb*mix(.05,1.,dim);}
vec3 lin(vec3 a){return pow(a,vec3(2.2));}
vec3 sky(vec3 d){float h=max(d.y,0.);vec3 s=mix(vec3(.030,.014,.034),vec3(.0035,.005,.016),pow(h,.42));s+=vec3(.05,.018,.012)*exp(-h*9.);
 vec2 p=d.xz/(h+.12);float cl=fb(p*1.3+vec2(time*.012,time*.004));cl=smoothstep(.46,.85,cl);vec3 md=normalize(vec3(-.42,.52,-.74));float m=dot(d,md);s+=cl*(vec3(.035,.024,.034)+vec3(.12,.11,.12)*pow(max(m,0.),18.))*smoothstep(0.,.15,h);
 vec2 g=vec2(atan(d.z,d.x)*60.,d.y*95.);vec2 i=floor(g);float r=h1(i);vec2 f=fract(g)-.5-.3*vec2(h1(i+3.)-.5,h1(i+9.)-.5);float st=step(.93,r)*exp(-dot(f,f)*(160.+r*200.))*(.5+.5*sin(time*(1.+r*3.)+r*90.));s+=st*vec3(1.,.93,.82)*(1.-cl)*1.3*smoothstep(.02,.2,h);
 s+=vec3(1.5,1.42,1.25)*smoothstep(.99925,.9995,m)*(.75+.25*fb(d.xy*70.));s+=vec3(.13,.12,.12)*pow(max(m,0.),260.);
 vec4 tr=textureLod(T,vec2(fract(atan(d.z,d.x)*.1591549+.78),clamp((asin(clamp(d.y,-1.,1.))*57.2958/.6+4.)/50.,.004,.996)),0.);s=mix(s,pow(tr.rgb,vec3(2.2))*vec3(.042,.033,.044),step(d.y,.52)*tr.a);return s;}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
/* a real room behind each window: walls, a lamp, guests and curtains. p is on the glass, S its size */
vec3 party(vec2 q,vec2 S,vec3 d,float id,float big){vec3 p=vec3(q*S,0.);float t0=time*.8+id*7.;d.z=min(d.z,-.02);
 vec3 lo=vec3(-1.7,-.62,-4.4),hi=vec3(S.x+1.7,S.y+.55,0.),k=max((lo-p)/d,(hi-p)/d);float tz=(lo.z-p.z)/d.z,tm=min(min(k.x,k.y),tz);vec3 h=p+d*tm,lp=vec3(S.x*.5+.3*sin(id*9.),S.y-.1-big*1.2,-2.3);vec3 a;
 if(tm==tz){float pn=abs(fract(h.x*.62+id)-.5);a=mix(vec3(.30,.035,.055),vec3(.6,.42,.2),smoothstep(.025,.012,abs(pn-.4))*.8);a=mix(a,vec3(.62,.55,.44),step(h.y,.35)*.9);float pc=max(abs(h.x-S.x*.5-.2)-.62,abs(h.y-1.95)-.8);a=mix(a,vec3(.55,.36,.14),smoothstep(.02,-.0,abs(pc)-.06));a=mix(a,vec3(.05,.045,.05)+.09*vn(h.xy*3.),smoothstep(.0,-.02,pc+.05));}
 else if(h.y>S.y+.5)a=vec3(.8,.7,.56);else if(h.y<-.6)a=vec3(.16,.07,.035)*(.6+.5*step(.5,fract(h.x*2.+h.z*2.)));else a=vec3(.62,.54,.43)*(1.-.35*step(.46,abs(fract(h.z*.7)-.5)));
 float r2=dot(h-lp,h-lp);a*=vec3(1.35,.92,.52)*(.22+2.4/(1.+r2*.55));
 for(int i=0;i<4;i++){float f=float(i),z=-1.15-.75*mod(f*1.7+id,2.4)*.9;float t=(z-p.z)/d.z;vec2 w2=(p+d*t).xy;float ph=t0*(.32+f*.07)+f*2.1+id*3.;float x=S.x*.5+(S.x*.5+.5)*sin(ph)*.95+f*.1;float b=abs(sin(t0*1.9+f*1.3))*.035,L=sin(t0*1.2+f)*.1;vec2 m=w2-vec2(x,-.62+b);m.x-=L*max(0.,m.y-.9)*.35;float wom=step(.5,fract(f*.5+id*.31));
  float hd=min(length((m-vec2(0.,1.61))*vec2(1.25,1.))-.115,seg(m,vec2(0.,1.4),vec2(0.,1.55),.05));float hair=mix(length((m-vec2(.01,1.655))*vec2(1.2,1.))-.12,length((m-vec2(.0,1.64))*vec2(1.,.95))-.15,wom);float to=seg(m,vec2(0.,1.02),vec2(0.,1.32),mix(.2,.145,wom));float lg=wom>.5?max(abs(m.x)-mix(.36,.13,smoothstep(.0,1.05,m.y)),max(m.y-1.1,-m.y)):min(seg(m,vec2(-.09,.05),vec2(-.07,.9),.085),seg(m,vec2(.1,.05),vec2(.07,.9),.085));float ar=min(seg(m,vec2(-.2,1.33),vec2(-.255,.98),.042),min(seg(m,vec2(.2,1.33),vec2(.27,1.07),.042),seg(m,vec2(.27,1.07),vec2(.2+.05*sin(t0+f),1.26),.036)));
  float bd=min(to,min(lg,ar)),e=.03-z*.012;vec3 cl=wom>.5?mix(vec3(.75,.62,.4),vec3(.55,.03,.07),step(.5,fract(id*1.7+f*.3))):vec3(.025,.02,.022);float sh=.16+.42*smoothstep(-.2,.2,m.x*sign(lp.x-x)+.05);if(wom<.5&&abs(m.x)<.055&&m.y>1.05&&m.y<1.42)cl=vec3(.8,.76,.7);
  vec3 sk=vec3(.62,.38,.26);vec3 lt=vec3(1.3,.9,.55)*(.35+1.1/(1.+dot(vec3(x,1.2,z)-lp,vec3(x,1.2,z)-lp)*.4))*sh;if(t<tm){a=mix(a,cl*lt,smoothstep(e,-e,bd));a=mix(a,vec3(.05,.025,.012)*lt,smoothstep(e,-e,hair));a=mix(a,sk*lt,smoothstep(e,-e,max(hd,m.y-1.665)));}}
 float gw=length(cross(d,lp-p));a+=vec3(1.9,1.2,.6)*(.05/(gw*gw+.02)*.12+exp(-gw*2.2)*.16);
 /* curtains */vec2 c=(p+d*(.16/max(.02,-d.z))).xy;float cx=min(c.x,S.x-c.x),ed=mix(.13,.36,pow(abs(c.y/S.y-.36)*1.55,1.4))*S.x*.55+.04*sin(c.y*3.+id*5.+time*.5);float fo=.5+.5*sin(cx*62.+sin(c.y*1.3)*1.6);float cm=smoothstep(.012,-.012,cx-ed);float va=smoothstep(.01,-.01,(S.y-c.y)-.32-.1*abs(sin(c.x*PIx/S.x*3.)));vec3 cc=vec3(.34,.012,.035)*(.25+.95*fo)*vec3(1.25,.95,.9);a=mix(a,cc,cm);a=mix(a,vec3(.34,.012,.035)*(.3+.8*(.5+.5*sin(c.x*55.)))+vec3(.35,.2,.06)*smoothstep(.03,.0,abs((S.y-c.y)-.3-.1*abs(sin(c.x*PIx/S.x*3.)))),va);return a;}
#define FOG(x) mix(x,vec3(.030,.019,.026),fogk*(1.-exp(-length(w-eye)*.0075)))
void main(){if(mir<0.&&w.y<plane+.001)discard;
 vec2 uv=u;vec3 v=normalize(eye-w),N=normalize(n);if(dot(N,v)<0.)N=-N;vec3 V0=N;
 if(ty==15){o=vec4(sky(normalize(w-eye)),1.);return;}
 if(ty==10){vec2 q2=u+(vec2(vn(w.xy*1.7),vn(w.yx*1.7+9.))-.5)*.006;vec3 a=party(q2,l*8.,-v,c.x,c.z)*c.y*vec3(1.45,1.22,.98);float f=.05+.95*pow(1.-max(dot(N,v),0.),5.);vec3 gn=normalize(N+vec3(vn(w.xy*1.3)-.5,vn(w.yx*1.3+4.)-.5,0.)*.03);o=vec4(FOG(a*(1.-f)+env(reflect(-v,gn),.02)*f),1.);return;}
 if(ty==18){float sp=c.y,al=c.z;vec2 q=vec2(u.x*c.x,u.y);float a=vn(vec2(q.x*9.,q.y*2.2-time*2.6*sp))*.6+vn(vec2(q.x*27.,q.y*5.-time*4.1*sp))*.5;float e=c.x<3.?smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x):1.;float m=smoothstep(.34,.95,a)*e*al;float f=pow(1.-abs(dot(N,v)),2.);vec3 col=env(reflect(-v,normalize(N+vec3(a-.5,0.,.5-a)*.6)),.15)*(.5+f)+(k*.9+vec3(.10,.085,.075))*(.5+1.3*m);o=vec4(col*m,m*.85);return;}
 if(ty==16){float e=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x);o=vec4(c*e*e*(1.-u.y)*(1.-u.y)*(.7+.5*vn(vec2(u.y*9.-time*.5,u.x*3.))),0.);return;}
 if(ty==7){vec2 q=vec2(u.x*2.-1.,u.y);float id=c.x*37.;q.x+=(vn(vec2(id,q.y*3.-time*2.6))-.5)*q.y*1.1;float y=q.y*1.15+(vn(vec2(q.x*2.+id,q.y*2.5-time*3.2))-.5)*.35*q.y;float r=abs(q.x)/(.52*sqrt(max(.001,1.-y))*smoothstep(-.02,.22,y)+.001);float f=smoothstep(1.,.15,r)*step(y,1.)*step(0.,y);vec3 a=mix(vec3(3.2,.5,.05),vec3(6.,3.4,1.1),f*(1.-y*.7));o=vec4(a*f*c.y,0.);return;}
 float dl=0.;
 if(ty==9){float id=c.z*50.;float g=dot(textureLod(T,u,4.).rgb,vec3(.33))-.5;vec3 rt=normalize(cross(vec3(0,1,0),N));uv=(u-.5)*(1.-.008*(1.+sin(time*.7+id)))+.5+vec2(dot(v,rt),v.y)*g*.014;}
 vec4 t=texture(T,uv,mb);
 float cov=1.;if(ty==12){cov=clamp((t.a-.5)/max(fwidth(t.a),.0001)+.5,0.,1.);if(cov<.42)discard;cov=1.;}
 vec3 a=lin(t.rgb)*(ty==9?vec3(1.):c),m=vec3(0.,0.,0.);if(ty==0&&rgh>.6){vec3 q=w*23.;float g=vn(q.xy+q.zz*.7)*.6+vn(q.zy*2.7+q.xx)*.4;a*=.84+.32*g;}
 if(ty==3){o=vec4(a*t.a*mix(.04,1.,dim)*flick,0.);return;}
 if(ty==6){
  // the film keeps its own colours: undo what the camera (exposure and film curve) does to the rest of the house
  if(scr>.5&&sgn>0.){vec3 y=pow(t.rgb*sgn,vec3(2.2)),A=2.51-2.43*y,Bq=.03-.59*y;o=vec4((-Bq+sqrt(Bq*Bq+.56*A*y))/(2.*A)/sxp*1.06,1.);return;}
  o=vec4(a*(scr>.5?1.:mix(.10,1.,dim)),1.);return;}
 if(ty==1){o=vec4(a*mix(.012,1.,dim)*flick,1.);return;}
 float rg=.62,M=0.;if(rgh>0.)rg=rgh;
 if(hasM==1){vec3 q=texture(TM,uv,mb).rgb;M=q.b;vec3 p1=dFdx(w),p2=dFdy(w);vec2 d1=dFdx(u),d2=dFdy(u);vec3 s1=cross(p2,N),s2=cross(N,p1);vec3 X=s1*d1.x+s2*d2.x,Y=s1*d1.y+s2*d2.y;float iv=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-12));vec2 b=(q.rg*2.-1.);N=normalize(V0*sqrt(max(.05,1.-dot(b,b)))+(X*b.x+Y*b.y)*iv);if(dot(N,v)<0.)N=normalize(N-v*dot(N,v)*1.02);}
 vec3 lm=l.x>=0.&&l.x<.9999?texture(LM,l).rgb:vec3(0.);lm=l.x>=0.&&l.x<.9999?lm*lm*4.:k;lm*=mix(.006,1.,dim)*flick;
 if(sl.x+sl.y+sl.z>.001){vec3 d=vec3(25.,3.6,-4.)-w;float r2=dot(d,d);lm+=sl*max(dot(N,normalize(d))*.8+.2,0.)*22./(r2+14.);}
 float nv=max(dot(N,v),.02),lum=dot(lm,vec3(.3,.5,.2)),oc=clamp(lum*2.2+.12,0.,1.);vec3 R=reflect(-v,N);
 if(ty==11){vec2 q=w.xz;float e=.02;vec2 pp=q*2.6;float a0=vn(pp+time*.9)+vn(pp*2.3-time*1.3)*.5,ax=vn(pp+vec2(e,0)*2.6+time*.9)+vn((pp+vec2(e,0)*2.6)*2.3-time*1.3)*.5,az=vn(pp+vec2(0,e)*2.6+time*.9)+vn((pp+vec2(0,e)*2.6)*2.3-time*1.3)*.5;N=normalize(vec3((a0-ax)*4.,1.,(a0-az)*4.));R=reflect(-v,N);R.y=abs(R.y);float f=.04+.96*pow(1.-max(dot(N,v),0.),5.);o=vec4(mix(vec3(.02,.05,.055)+lm*vec3(.05,.12,.12),env(R,.02),clamp(f+.12,0.,1.)),1.);return;}
 if(ty==5){float f=.05+.95*pow(1.-nv,4.);vec3 q=vec3(env(refract(-v,N,.64),.0).r,env(refract(-v,N,.66),.0).g,env(refract(-v,N,.69),.0).b);float s=pow(max(0.,vn(R.xy*9.+w.xz*3.+time*.25)),9.);o=vec4(q*c*1.05+env(R,0.)*f*1.2+s*vec3(2.6,2.1,1.5)*c,1.);return;}
 if(ty==14){float f=.06+.94*pow(1.-nv,3.);vec3 e=env(R,.0)*f*1.5;float s=pow(max(0.,vn(R.xy*8.+w.xz*5.)),8.);o=vec4(e*c+s*vec3(.9,.72,.5),clamp(f*.7+.08,0.,1.));return;}
 if(ty==13){float f=.05+.75*pow(1.-nv,4.);float sh=exp(-pow((w.x+w.y*.35-mod(time*1.1,16.)+8.)*1.1,2.));o=vec4(a*(lm*.35+.78)*(.96+.1*sh)+env(R,.04)*f+sh*.12*step(.2,a.g),1.);return;}
 if(ty==8){float f=pow(1.-nv,2.6);o=vec4(FOG(a*lm*(.75+f*2.2)+a*env(N,.9)*.25*oc),1.);return;}
 if(ty==2){vec3 F0=pow(c,vec3(1.35));vec3 F=F0+(1.-F0)*pow(1.-nv,5.);float dp=exp(-dot(w-hot,w-hot)*1.1)*hotk;o=vec4(env(R,.2)*F*(.25+oc*.95)+F0*lm*.3+F0*dp*.5,1.);return;}
 float base=.04;if(ty==9)rg=.03;if(ty==4)rg=.12;if(ty==0)rg=hasM==1?mix(rgh>0.?rgh:.55,.24,M):(rgh>0.?rgh:.62);
 vec3 F0=mix(vec3(base),a*1.15,M),F=F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-nv,5.);vec3 d=a*(1.-M*.82)*lm;
 vec3 sp;
 if(ty==4&&useMir>.5){vec2 q=gl_FragCoord.xy/res+(N.xz-V0.xz)*vec2(.09,-.06);float rf=c.x<.999?3.:0.;float dist=length(eye-w);float lod=(rf>0.?2.6:.7)+clamp(1.2-dist*.08,0.,1.);sp=textureLod(MIR,q,lod).rgb*.6+textureLod(MIR,q+vec2(.002),lod+1.6).rgb*.4;d=lin(t.rgb)*(1.-M*.82)*lm;float g=rf>0.?.55:1.;float wet=1.;if(plane<-.5){float q=fb(w.xz*.31+3.);wet=smoothstep(.40,.62,q);vec2 q3=gl_FragCoord.xy/res+(N.xz-V0.xz)*vec2(.09,-.06)*(1.-wet*.92)+(vec2(vn(w.xz*3.+time*.6),vn(w.zx*3.-time*.5))-.5)*.004*wet;sp=mix(sp*.75,textureLod(MIR,q3,.35).rgb,wet);d*=mix(1.,.45,wet);g*=mix(.42,1.45,wet);}else{float sm=fb(w.xz*1.4);g*=.86+.28*sm;}
  sp*=(.085+.75*pow(1.-nv,3.))*g*mix(vec3(1.),a*2.2+.4,M);o=vec4(d+sp,1.);}
 else{float oc2=ty==9?1.:oc;sp=env(R,rg)*F*(ty==0&&hasM==0&&rgh<0.?.6:1.)*oc2*(ty==12?.22:1.);if(ty==12)d*=1.25;o=vec4(d+sp,cov);}
 if(fogk>0.)o.rgb=FOG(o.rgb);
 /* the gold drawings wake up near the pointer, and a slow wave of light runs through each room */
 if(M>.1){float q=length(w-hot);float g=exp(-q*q*.75)*hotk*1.7+exp(-pow(length(w.xz-pc.xz)-wave,2.)*2.4)*.38*dim*(boxy);g*=.75+.25*sin(time*6.+w.y*9.+w.x*5.+w.z*5.);o.rgb+=vec3(1.5,.86,.34)*M*g;}
}`;
const PRG={},build=ty=>{const p=gl.createProgram(),mk_=(t,q)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\n'+q);gl.compileShader(o);gl.attachShader(p,o);return o},a=mk_(gl.VERTEX_SHADER,MAINV),b=mk_(gl.FRAGMENT_SHADER,MAINF.replace('=TYPE;','='+ty+';'));['P','N','C','U','L','K'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);PRG[ty]={p,a,b,u:null,s:-1,r:-1}};
[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18].forEach(build);
const ready_=q=>{if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(q.p),gl.getShaderInfoLog(q.a),gl.getShaderInfoLog(q.b));const u=q.u={};for(let i=0,n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(q.p,i).name;u[a]=gl.getUniformLocation(q.p,a)}return q};
const PTS=prog(`in vec4 P;in vec4 C;uniform mat4 VP;uniform float sz,plane,mir;out vec4 c;void main(){gl_Position=VP*vec4(P.x,mir<0.?2.*plane-P.y:P.y,P.z,1.);gl_PointSize=clamp(P.w*sz/gl_Position.w,1.,90.);c=C;}`,`precision highp float;in vec4 c;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(c.rgb*pow(1.-r,1.6)*c.a,0.);}`,['P','C']);
const FSV=`in vec2 P;out vec2 u;void main(){u=P*.5+.5;gl_Position=vec4(P,0.,1.);}`;
const DOWN=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float th;void main(){vec3 a=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i%2,i/2)*2.-1.;vec3 q=texture(T,u+d*px).rgb;if(th>0.)q/=max(1.-max(q.r,max(q.g,q.b)),.002);q=min(q,vec3(24.));float l=max(q.r,max(q.g,q.b));a+=q*(th>0.?smoothstep(th*.6,th*1.8,l):1.);}o=vec4(a*.25,1.);}`,['P']);
const UPS=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float k;void main(){vec3 a=texture(T,u).rgb*4.;a+=(texture(T,u+vec2(px.x,0)).rgb+texture(T,u-vec2(px.x,0)).rgb+texture(T,u+vec2(0,px.y)).rgb+texture(T,u-vec2(0,px.y)).rgb)*2.;a+=texture(T,u+px).rgb+texture(T,u-px).rgb+texture(T,u+vec2(px.x,-px.y)).rgb+texture(T,u+vec2(-px.x,px.y)).rgb;o=vec4(a/16.*k,1.);}`,['P']);
const AO=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform highp sampler2D T;uniform vec2 px,pr;uniform float near,far,time;float Z(vec2 q){float d=texture(T,q).r*2.-1.;return 2.*near*far/(far+near-d*(far-near));}vec3 P(vec2 q){float z=Z(q);return vec3((q*2.-1.)*pr*z,-z);}float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 p=P(u);if(-p.z>60.){o=vec4(1.);return;}vec3 r=P(u+vec2(px.x,0.))-p,l=p-P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y))-p,b=p-P(u-vec2(0.,px.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b,n=normalize(cross(dx,dy));float a=0.,R=clamp(.55,.02*-p.z,2.),s=R/(-p.z);vec2 k=vec2(s)/pr*.5;float g=h1(gl_FragCoord.xy+fract(time*7.13)*37.)*6.283;for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,q=g+float(i)*2.39996;vec2 v=u+vec2(cos(q),sin(q))*f*k;vec3 d=P(v)-p;float m=length(d)+1e-4;a+=max(0.,dot(n,d)/m-.12)*smoothstep(R*1.6,R*.2,m);}a=1.-a/14.*2.1;o=vec4(clamp(a,0.,1.),-p.z/60.,0.,1.);}`,['P']);
const AB=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T;uniform vec2 px;void main(){vec2 c=texture(T,u).rg;float a=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 q=texture(T,u+vec2(x,y)*px).rg;float k=exp(-abs(q.g-c.g)*400.*(.3/(c.g+.02)))+.0001;a+=q.r*k;w+=k;}o=vec4(a/w,c.g,0.,1.);}`,['P']);
const TAA=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T,H,A;uniform highp sampler2D D;uniform mat4 iVP,pVP;uniform vec2 jit,rs,ns;uniform float rst,aok,ex,still;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.002);}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rg(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
vec3 hist(vec2 q){vec2 p=q*ns,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,a=(c-1.)/ns,b=(c+w2/w12)/ns,d=(c+2.)/ns;
 vec4 r=vec4(texture(H,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture(H,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture(H,b).rgb,1.)*w12.x*w12.y+vec4(texture(H,vec2(d.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture(H,vec2(b.x,d.y)).rgb,1.)*w12.x*w3.y;return max(r.rgb/r.a,0.);}
void main(){vec2 p=(u+jit)*rs;ivec2 ic=ivec2(floor(p)),mx=ivec2(rs)-1;vec3 sum=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float ws=0.,near_=1.,best=0.;ivec2 bi=ic;vec2 k=ns/rs;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(ic+ivec2(x,y),ivec2(0),mx);vec3 c=yc(tm(max(texelFetch(T,q,0).rgb,0.)));vec2 d=vec2(ic+ivec2(x,y))+.5-p;float w=exp(-2.2*dot(d,d));best=max(best,exp(-1.6*dot(d*k,d*k)));sum+=c*w;ws+=w;m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);float z=texelFetch(D,q,0).r;if(z<near_){near_=z;bi=q;}}
 vec3 cur=sum/ws;float oc=mix(1.,texture(A,u+jit).r,aok);vec3 cr=un(rg(cur));float ao=mix(oc,1.,smoothstep(.9,2.4,max(cr.r,cr.g)*ex));
 vec2 cu=(vec2(bi)+.5)/rs-jit;vec4 W=iVP*vec4(cu*2.-1.,near_*2.-1.,1.);vec4 P=pVP*vec4(W.xyz/W.w,1.);vec2 mo=P.xy/P.w*.5+.5-cu,hu=u+mo;
 vec3 now=yc(tm(max(cr,0.)*ao));if(rst>.5||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.){o=vec4(rg(now),1.);return;}
 vec3 av=m1/9.,sd=sqrt(max(m2/9.-av*av,0.));float g=mix(1.15,2.4,still);vec3 a=max(av-sd*g,mix(lo,lo-sd,still)),b=min(av+sd*g,mix(hi,hi+sd,still));a.x*=mix(.55,1.,ao);
 vec3 h=yc(hist(hu));vec3 ce=.5*(a+b),ex2=.5*(b-a)+1e-4,v=h-ce;float t=max(abs(v.x/ex2.x),max(abs(v.y/ex2.y),abs(v.z/ex2.z)));if(t>1.)h=ce+v/t;
 float sp=length(mo*ns);float al=mix(.012,.11,best)*(1.+min(sp*.25,1.2));o=vec4(max(rg(mix(h,now,clamp(al,0.,1.))),0.),1.);}`,['P']);
const TAAL=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T,H;uniform highp sampler2D D;uniform mat4 iVP,pVP;uniform vec2 jit,rs,ns;uniform float rst,ex,still;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec2 p=(u+jit)*rs;ivec2 mx=ivec2(rs)-1,ic=clamp(ivec2(floor(p)),ivec2(0),mx);vec2 f=p-vec2(ic)-.5;
#define G(x,y) tm(max(texelFetch(T,clamp(ic+ivec2(x,y),ivec2(0),mx),0).rgb,0.))
 vec3 c=G(0,0),a=G(1,0),b=G(-1,0),d=G(0,1),e=G(0,-1),lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
 vec4 w=exp(-2.4*vec4(dot(f-vec2(1,0),f-vec2(1,0)),dot(f+vec2(1,0),f+vec2(1,0)),dot(f-vec2(0,1),f-vec2(0,1)),dot(f+vec2(0,1),f+vec2(0,1))));float w0=exp(-2.4*dot(f,f));vec3 cur=(c*w0+a*w.x+b*w.y+d*w.z+e*w.w)/(w0+dot(w,vec4(1.)));
 float z=texelFetch(D,ic,0).r;vec2 cu=(vec2(ic)+.5)/rs-jit;vec4 W=iVP*vec4(cu*2.-1.,z*2.-1.,1.);vec4 P=pVP*vec4(W.xyz/W.w,1.);vec2 mo=P.xy/P.w*.5+.5-cu,hu=u+mo;if(rst>.5||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.){o=vec4(cur,1.);return;}
 vec2 q=hu*ns,k=floor(q-.5)+.5,g=q-k,w1=1.+g*g*(-2.5+1.5*g),w2=g*(.5+g*(2.-1.5*g)),wa=g*(-.5+g*(1.-.5*g)),wb=g*g*(-.5+.5*g),wc=w1+w2,A=(k-1.)/ns,M=(k+w2/wc)/ns,Z=(k+2.)/ns;
 vec4 h=vec4(texture(H,vec2(M.x,A.y)).rgb,1.)*wc.x*wa.y+vec4(texture(H,vec2(A.x,M.y)).rgb,1.)*wa.x*wc.y+vec4(texture(H,M).rgb,1.)*wc.x*wc.y+vec4(texture(H,vec2(Z.x,M.y)).rgb,1.)*wb.x*wc.y+vec4(texture(H,vec2(M.x,Z.y)).rgb,1.)*wc.x*wb.y;
 vec3 s=(hi-lo)*mix(0.,.5,still);vec3 hh=clamp(h.rgb/h.a,lo-s,hi+s);float sp=length(mo*ns);o=vec4(max(mix(hh,cur,mix(.09,.22,min(sp*.12,1.))),0.),1.);}`,['P']);
const FIN=prog(FSV,`precision highp float;in vec2 u;out vec4 o;uniform sampler2D T,B,A;uniform float ex,time,blm,aok;uniform vec2 res;${NOISE}
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.002);}
void main(){vec2 c=u-.5,e=1./res;vec3 a=texture(T,u).rgb,n1=texture(T,u+vec2(e.x,0.)).rgb,n2=texture(T,u-vec2(e.x,0.)).rgb,n3=texture(T,u+vec2(0.,e.y)).rgb,n4=texture(T,u-vec2(0.,e.y)).rgb;vec3 lo=min(a,min(min(n1,n2),min(n3,n4))),hi=max(a,max(max(n1,n2),max(n3,n4)));a=clamp(a+(a*4.-n1-n2-n3-n4)*aok,mix(lo,lo*.8,.5),hi+(1.-hi)*.06);a=un(a);a=a*(1.-blm*.25)+texture(B,u).rgb*blm;a*=ex*(1.-dot(c,c)*.75);float lu=dot(a,vec3(.25,.6,.15))+1e-4;vec3 q=a*(2.51*a+.03)/(a*(2.43*a+.59)+.14);float tl=lu*(2.51*lu+.03)/(lu*(2.43*lu+.59)+.14);a=mix(q,a*(tl/lu),.32);a=pow(clamp(a,0.,1.),vec3(1./2.2));a+=(h1(u*res+fract(time)*61.)-.5)*.022;o=vec4(a,1.);}`,['P']);

/* ---------- textures ---------- */
const TX={},MAT={};
function tex(k,src,rep){let t=TX[k];if(!t)t=TX[k]=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  if(!src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  const w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
  if(src&&rep!==null){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}
const draw=(k,w,h,fn,rep)=>{const c=mk(w,h);fn(c.getContext('2d'),w,h);tex(k,c,rep||false)};
tex('w');
/* ---------- shapes ----------
   All shapes and their light are ready-made in palace.json and palace.txt. */
let blist=[],WORLD=null,IDX=null;const F=13,GL=[],FL=[],PK=[],FT=[[-10.5,25],[10.5,25]],DW=2.7,DH=3.7,CY=5.95,FZ=10,PT=5.4,GY=-.9;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),nz=a=>{const l=len(a)||1;return a.map(v=>v/l)},sub=(a,b)=>a.map((v,i)=>v-b[i]);
const DOORS=[{r:1,x:-7.2,z:-4,ax:'x'},{r:2,x:7.2,z:-4,ax:'x'},{r:3,x:0,z:-9.2,ax:'z'}].map(d=>({...d,open:0}));
/* rooms: [x0,x1,z0,z1,height] */
const R=[[-7,7,-9,9,11.5],[-37.2,-7.4,-10,2,5.4],[7.4,26,-12,4,7],[-8,8,-28,-9.4,6.4],[-24,24,9.3,52,60]];
const TR=(x,y,z,a=0,sx=1,sy=1,sz=1)=>new Float32Array([Math.cos(a)*sx,0,-Math.sin(a)*sx,0,0,sy,0,0,Math.sin(a)*sz,0,Math.cos(a)*sz,0,x,y,z,1]),ID=TR(0,0,0),MX={'':ID,pl:ID,sky:ID,lf:ID,wt:ID};
function place(t,cur){for(const d of DOORS){const a=d.open*1.5,h=DW/2;if(d.r===3){MX.d30=TR(-h,0,d.z,a);MX.d31=TR(h,0,d.z,PI-a)}else{const s=d.r===1?1:-1;MX['d'+d.r+0]=TR(d.x,0,d.z-h*s,-PI/2*s+a);MX['d'+d.r+1]=TR(d.x,0,d.z+h*s,PI/2*s-a)}}
  const cs=1-.93*(cur*cur*(3-2*cur));MX.c0=TR(0,0,1.25,0,1,1,cs);MX.c1=TR(0,0,-9.25,0,1,1,cs);MX.ch=TR(Math.sin(t*.5)*.015,CY,Math.cos(t*.43)*.015,t*.035);MX.gem=TR(0,2.15+Math.sin(t)*.08,-18.6,t*.4)}
place(0,0);
/* ---------- small pictures drawn here: signs, posters, glass ---------- */
const g1='#dcb878',S=(k,t,z=136,fg='#fff3dc',bg='#140609')=>draw(k,1024,256,c=>{c.fillStyle=bg;c.fillRect(0,0,1024,256);c.strokeStyle=g1;c.lineWidth=8;c.strokeRect(10,10,1004,236);c.lineWidth=2;c.strokeRect(24,24,976,208);txt(c,t,512,128+z*.35,`400 $ ${LI}`,z,fg,'center',930)});
const fan=(c,x,y,r,n,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw;for(let i=0;i<=n;i++){const a=PI+i/n*PI;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.stroke()}for(const q of[.34,.67,1]){c.beginPath();c.arc(x,y,r*q,PI,0);c.stroke()}};
const signs=()=>{S('s1','Art Room');S('s2','Cinema');S('s3','Showroom');S('s0','Foyer');S('shop','The Shop');S('sy','Hang up your work here',88);SEQ.t.forEach(s=>S('n'+s,SITES[HOUSE.at('t',s)].n,118));SEQ.f.forEach(s=>S('q'+s,FILMS[HOUSE.at('f',s)].t,128));
  draw('sbig',2048,512,c=>{c.fillStyle='#000';c.fillRect(0,0,2048,512);c.font=`400 390px ${LI}`;c.textAlign='center';const w=c.measureText('MARQUE').width;c.save();c.translate(1024,390);c.scale(Math.min(1,1900/w),1);c.shadowColor='#ff2a55';c.shadowBlur=46;c.fillStyle='#ff3b62';c.fillText('MARQUE',0,0);c.shadowBlur=0;c.fillStyle='#fff1e0';c.fillText('MARQUE',0,0);c.lineWidth=5;c.strokeStyle='#ff5a7a';c.strokeText('MARQUE',0,0);c.restore()});
  draw('logow',512,128,c=>{c.fillStyle='#000';c.fillRect(0,0,512,128);txt(c,'MARQUE',256,96,`400 $ ${LI}`,86,'#fff','center',490)});
  };
signs();HOUSE.signs=signs;
// both wings together make one picture: black lacquer with a little smoke and gold dust in it, and the M
draw('fdoor',1280,1382,(c,w,h)=>{c.fillStyle='#0a0607';c.fillRect(0,0,w,h);let z=7;const q=()=>(z=(z*16807)%2147483647)/2147483647;for(let i=0;i<46;i++){const x=q()*w,y=q()*h,e=90+q()*230,g=c.createRadialGradient(x,y,0,x,y,e);g.addColorStop(0,i%3?'rgba(58,30,24,.16)':'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
  c.lineCap='round';for(let i=0;i<30;i++){let x=q()*w,y=q()*h,a=q()*6.28;c.strokeStyle=`rgba(214,160,88,${.05+q()*.16})`;c.lineWidth=.6+q()*1.5;c.beginPath();c.moveTo(x,y);for(let k=0;k<16;k++){a+=(q()-.5)*.9;x+=Math.cos(a)*26;y+=Math.sin(a)*26;c.lineTo(x,y)}c.stroke()}for(let i=0;i<900;i++){c.fillStyle=`rgba(232,184,112,${q()*.4})`;c.fillRect(q()*w,q()*h,1+q()*1.4,1+q()*1.4)}
  const cy=(1-3.42/5.38)*h,R_=.66/4.97*w,sy=(h/5.38)/(w/4.97);c.save();c.translate(640,cy);c.scale(1,sy);const g=c.createRadialGradient(0,0,10,0,0,R_);g.addColorStop(0,'#2b1218');g.addColorStop(1,'#060304');c.fillStyle=g;c.beginPath();c.arc(0,0,R_,0,7);c.fill();const m=c.createLinearGradient(0,-120,0,120);m.addColorStop(0,'#fff0c6');m.addColorStop(.45,'#eebf6e');m.addColorStop(.55,'#c98f3f');m.addColorStop(1,'#f3cf8a');txt(c,'M',0,92,`400 $ ${LI}`,262,m,'center');c.restore()});
draw('yours',2,2,c=>{c.fillStyle='#7d0c1c';c.fillRect(0,0,2,2)});draw('gloss',2,2,c=>{c.fillStyle='#fff';c.fillRect(0,0,2,2)});draw('stat',2,2,c=>{c.fillStyle='#fff';c.fillRect(0,0,2,2)});draw('bark',256,512,(c,w,h)=>{c.fillStyle='#4a3a2c';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=Math.random()*w,y=Math.random()*h,l=20+Math.random()*70;c.strokeStyle=`rgba(${Math.random()<.5?'18,12,8':'120,100,80'},${.15+Math.random()*.4})`;c.lineWidth=1+Math.random()*3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(Math.random()-.5)*10,y+l/2,x+(Math.random()-.5)*6,y+l);c.stroke()}},true);
draw('fanl',512,256,c=>{c.fillStyle='#0d0705';c.fillRect(0,0,512,256);const g=c.createRadialGradient(256,256,10,256,256,250);g.addColorStop(0,'#fff4dc');g.addColorStop(1,'#d08a42');c.fillStyle=g;c.beginPath();c.arc(256,256,250,PI,0);c.fill();fan(c,256,256,250,14,'#2a1208',7)});
draw('sun',1024,512,c=>{c.fillStyle='#000';c.fillRect(0,0,1024,512);fan(c,512,500,490,24,'#ffd79a',8);c.fillStyle='#ffd79a';c.beginPath();c.arc(512,500,110,PI,0);c.fill()});
draw('glow',128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=10;i++)g.addColorStop(i/10,`rgba(255,255,255,${(Math.exp(-i*i/9)-Math.exp(-100/9)).toFixed(4)})`);c.fillStyle=g;c.fillRect(0,0,128,128)});
draw('ring',128,128,c=>{c.strokeStyle='#fff';c.lineWidth=9;c.beginPath();c.arc(64,64,52,0,7);c.stroke();c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(64,64,14,0,7);c.fill()});

const pow=(im,w,h)=>{const c=mk(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);return c};
const img=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=s});
const sc=mk(1024,512),sx=sc.getContext('2d',{willReadFrequently:true});sx.fillStyle='#070304';sx.fillRect(0,0,1024,512);tex('screen',sc,null);
// the empty frame at the end of the art room: our picture, until a visitor hangs his own post in it
let own_y=false;HOUSE.setYours=c=>{own_y=true;tex('yours',pow(c,512,512),false)};img('art/your-frame.jpg').then(m=>{if(m&&!own_y)tex('yours',pow(m,1024,1024),false)});
HOUSE.numberFilm=(i,n)=>{const im=FILMS[i].im;if(!im.naturalWidth)return;const at=SEQ.f.filter(s=>HOUSE.at('f',s)===i);if(!at.length)return;const c=pow(im,512,512),x=c.getContext('2d');if(n){x.fillStyle='#fff';x.beginPath();x.ellipse(420,82,74,60,0,0,7);x.fill();txt(x,String(n),420,112,`400 $ ${AN}`,84,'#5a0a1d','center')}at.forEach(s=>tex('f'+s,c,false))};
HOUSE.curtain=()=>cur;HOUSE.door=()=>GD.open;HOUSE.screen=(src,sw,shh)=>{sx.fillStyle='#000';sx.fillRect(0,0,1024,512);if(src){const k=.93*Math.min(1024/(sw*1.125),512/shh),w=sw*k*1.125,h=shh*k;sx.drawImage(src,(1024-w)/2,(512-h)/2+7,w,h)}tex('screen',sc,null);if(src&&!(HOUSE.sn=(HOUSE.sn||0)+1&3)){const d=sx.getImageData(300,150,424,200).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=1604){r+=d[i];g+=d[i+1];b+=d[i+2];n++}const p=v=>Math.pow(v/n/255,1.8);HOUSE.sl=[p(r),p(g),p(b)]}};


/* ---------- upload ---------- */
const VAO=vb=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,vb);[[3,0],[3,12],[3,24],[2,36],[2,44]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,F*4,o)});gl.bindVertexArray(null);return a};
function carve(v,ix){const P=new Float32Array(v.buffer),S=10,SZ=1100,BK=32768,cnt=new Uint32Array(BK+1);
  for(const b of blist){const nt=b.n/3|0,f=b.first,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<b.n;i++){const p=ix[f+i]*S;for(let k=0;k<3;k++){const q=P[p+k];if(q<lo[k])lo[k]=q;if(q>hi[k])hi[k]=q}}
    if(nt>SZ*1.5){const key=new Uint16Array(nt),sc=lo.map((q,k)=>31.99/Math.max(.001,hi[k]-q));cnt.fill(0);const sp=q=>(q&1)|(q&2)<<2|(q&4)<<4|(q&8)<<6|(q&16)<<8;for(let t=0;t<nt;t++){const a=ix[f+t*3]*S;const q=sp((P[a]-lo[0])*sc[0]|0)|sp((P[a+1]-lo[1])*sc[1]|0)<<1|sp((P[a+2]-lo[2])*sc[2]|0)<<2;key[t]=q;cnt[q+1]++}
      for(let i=0;i<BK;i++)cnt[i+1]+=cnt[i];const o=new Uint32Array(nt*3);for(let t=0;t<nt;t++){const d=cnt[key[t]]++*3,a=f+t*3;o[d]=ix[a];o[d+1]=ix[a+1];o[d+2]=ix[a+2]}ix.set(o,f)}
    const n=Math.max(1,Math.round(nt/SZ)),c=b.c=new Float32Array(n*6);b.s=new Uint32Array(n+1);for(let j=0;j<=n;j++)b.s[j]=Math.round(nt*j/n)*3;
    for(let j=0;j<n;j++){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=b.s[j];i<b.s[j+1];i++){const p=ix[f+i]*S,x=P[p],y=P[p+1],z=P[p+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}c.set([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],j*6)}
    b.mid=lo.map((q,k)=>(q+hi[k])/2)}
  // sort by material program, the sky and the windows last
  const O_=[2,5,0,8,12,9,11,1,6,4,10,15];blist.sort((a,b)=>O_.indexOf(a.ty)-O_.indexOf(b.ty)||(a.room-b.room))}
// palace.txt: gzip in base64. Bytes are stored column by column, corner numbers as differences
async function unpack(m,txt){const bin=atob(txt),z=new Uint8Array(bin.length);for(let i=0;i<z.length;i++)z[i]=bin.charCodeAt(i);const d=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const S=40,n=m.nv,v=new Uint8Array(n*S);for(let c=0;c<S;c++){let p=c*n;for(let i=0,o=c;i<n;i++,o+=S)v[o]=d[p++]}const k=m.ni,q=S*n,ix=new Uint32Array(k);let hi=0;for(let i=0;i<k;i++){const e=d[q+i]|d[q+k+i]<<8|d[q+2*k+i]<<16;ix[i]=hi-e;if(!e)hi++}
  WORLD=gl.createVertexArray();gl.bindVertexArray(WORLD);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);[[3,gl.FLOAT,false,0],[3,gl.BYTE,true,12],[3,gl.HALF_FLOAT,false,16],[2,gl.FLOAT,false,24],[2,gl.UNSIGNED_SHORT,true,32],[4,gl.UNSIGNED_BYTE,true,36]].forEach(([c,t,nn,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,c,t,nn,S,o)});blist=m.b;carve(v,ix);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);
  GL.push(...m.glow);FL.push(...m.flame);PK.push(...m.pick);HOUSE.seats=m.seats;for(const k of new Set(blist.map(b=>b.tx)))if(!TX[k])draw(k,2,2,c=>{c.fillStyle='#3a1218';c.fillRect(0,0,2,2)})}
const db=gl.createBuffer(),DYN=VAO(db);const pb=gl.createBuffer(),PV=gl.createVertexArray();gl.bindVertexArray(PV);gl.bindBuffer(gl.ARRAY_BUFFER,pb);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
const fb_=gl.createBuffer(),FS=gl.createVertexArray();gl.bindVertexArray(FS);gl.bindBuffer(gl.ARRAY_BUFFER,fb_);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
tex('light',null);TX.light0=TX.light;

/* ---------- picture buffers ---------- */
const IF=hdr?gl.RGBA16F:gl.RGBA8,TP=hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
const target=(w,h,mip)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,IF,w,h,0,gl.RGBA,TP,null);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const depth=(f,w,h,s)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);s?gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h):gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r);return r};
let B=null,O=null,W=1,H=1,fov=1;HOUSE.q=0;HOUSE.wet=true;
// phones and laptops with a small graphics chip start without the heavy extras, so that the picture itself stays sharp
{const x=gl.getExtension('WEBGL_debug_renderer_info'),g=String(gl.getParameter(x?x.UNMASKED_RENDERER_WEBGL:gl.RENDERER));HOUSE.gpu=g;HOUSE.lite=/intel(?!.*arc)|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|basic render/i.test(g)||Math.min(screen.width,screen.height)<700;try{const k=JSON.parse(localStorage.getItem('mq-pace'));if(k&&Date.now()-k.t<6e8){HOUSE.lite=HOUSE.lite||k.l;HOUSE.wet=k.w!==false;if(k.q>=.6&&k.q<=1)HOUSE.q=k.q}}catch{}}
const dtex=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_MIN_FILTER,gl.NEAREST]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t},drop=q=>{if(q)for(const o of q.all){o.t&&gl.deleteTexture(o.t);o.f&&gl.deleteFramebuffer(o.f);o.r&&gl.deleteRenderbuffer(o.r)}};
/* O: the full-size picture that is shown. B: the smaller working picture. Only B changes on slow devices */
function buffers(){W=cv.clientWidth||1;H=cv.clientHeight||1;fov=W>H?1.12:1.4;const d=Math.max(1,Math.min(devicePixelRatio||1,2,Math.sqrt(3.7e6/(W*H)))),nw=Math.max(2,Math.round(W*d)),nh=Math.max(2,Math.round(H*d));
  if(!HOUSE.q)HOUSE.q=Math.min(1,Math.max(.75,Math.sqrt(1.6e6/(nw*nh))));
  if(!O||O.w!==nw||O.h!==nh||O.lt!==!!HOUSE.lite){drop(O);cv.width=nw;cv.height=nh;const all=[],T=(...a)=>{const t=target(...a);all.push(t);return t},h=[T(nw,nh),T(nw,nh)],bl=[];let bw=HOUSE.lite?nw>>1:nw,bh=HOUSE.lite?nh>>1:nh;for(let i=0;i<7;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);bl.push(T(bw,bh))}O={all,h,bl,w:nw,h_:nh,i:0,rst:1,lt:!!HOUSE.lite};O.h=nh;O.hs=h}
  drop(B);const w=Math.max(2,Math.round(nw*HOUSE.q)),h=Math.max(2,Math.round(nh*HOUSE.q)),all=[],T=(...a)=>{const t=target(...a);all.push(t);return t},dt=dtex(w,h);all.push({t:dt});const main=T(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,main.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dt,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)console.warn('picture');
  const mw=Math.max(2,w>>1),mh=Math.max(2,h>>1),rw=HOUSE.lite?Math.max(2,w*.36|0):mw,rh=HOUSE.lite?Math.max(2,h*.36|0):mh,mir=T(rw,rh,true);all.push({r:depth(mir.f,rw,rh)});const ao=HOUSE.lite?null:[T(mw,mh),T(mw,mh)];B={all,main,mir,w,h,ao,dt}}
const inv4=m=>{const a=Array.from({length:4},(_,r)=>[m[r],m[4+r],m[8+r],m[12+r],+(r===0),+(r===1),+(r===2),+(r===3)]);for(let i=0;i<4;i++){let p=i;for(let k=i+1;k<4;k++)if(Math.abs(a[k][i])>Math.abs(a[p][i]))p=k;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let j=0;j<8;j++)a[i][j]/=d;for(let k=0;k<4;k++)if(k!==i){const f=a[k][i];for(let j=0;j<8;j++)a[k][j]-=f*a[i][j]}}const o=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r][4+c];return o},halt=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
new ResizeObserver(()=>buffers()).observe(cv);buffers();
/* what each room looks like from its middle, used for shine on gold, glass and marble */
const tiny=Math.min(screen.width,screen.height)<700,CS=tiny?256:512,PC=[[0,3,3.2],[-22,2,-4],[15,3,-4],[0,2.4,-15],[0,2.2,22]],cubes=[],dummy=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,dummy);for(let i=0;i<6;i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,14,12,255]));gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR);

/* ---------- moving through the house ---------- */
const cam={x:0,y:1.6,z:35.5,a:0,p:.12};HOUSE.cam=cam;let path_=[],seat=null,end=null,spd=0,bob=0,pf=0,pt=0,side=1;const keys={};HOUSE.pad={f:0,t:0};
const inR=(r,x,z,m)=>{const q=R[r];return x>q[0]+m&&x<q[1]-m&&z>q[2]+m&&z<q[3]-m};
const roomAt=(x,z)=>{if(z>9.3)return inR(4,x,z,-.2)?4:-1;for(let r=0;r<4;r++)if(inR(r,x,z,-.31))return r;return-1};
const gy=z=>z<13.5?0:z>15.6?GY:-(z-13.5)/2.1*.9;
const free=(x,z)=>{if(nearGuest(x,z))return false;for(const d of DOORS){const u=d.ax==='x'?x-d.x:z-d.z,v=d.ax==='x'?z-d.z:x-d.x;if(Math.abs(u)<1&&Math.abs(v)<DW/2-.35)return true}
  if(z>8&&z<10.8)return Math.abs(x)<2.1;
  if(z>=10.8)return z<44&&(z<13.6?Math.abs(x)<6.6:z<16.2?Math.abs(x)<6.2:Math.abs(x)<1.75);
  if(inR(0,x,z,.75))return Math.hypot(x,z)>1.75&&!(x>2.9&&z>4.6&&z<6.5)&&!(x<-3&&z>2.6&&z<7.2)&&!(z<-7.4&&Math.abs(x)>2.25)&&!(Math.abs(Math.abs(x)-5.6)<.65&&[-7.55,-.9,3.4,7.6].some(q=>Math.abs(z-q)<.65));if(inR(1,x,z,.7))return true;if(inR(3,x,z,.7))return Math.hypot(x,z+18.6)>1.5&&!(Math.abs(x)>2.6&&Math.abs(x)<4.1&&z>-20.1&&z<-16.2)&&Math.hypot(Math.abs(x)-2.1,z+15.5)>.72&&!(Math.abs(x)<.8&&z<-26.5);
  if(inR(2,x,z,.7))return x<23.3&&!(x>11.6&&x<20&&Math.abs(z+4)>.75&&Math.abs(z+4)<6.4);return false};
const gate={1:[[-5.2,-4],[-9,-4]],2:[[5.2,-4],[9.2,-4]],3:[[0,-7.2],[0,-11.4]],4:[[0,7.4],[0,12]]};
// how fast we walk, in metres a second: one easy speed everywhere: tap is after a tap on the floor, step is how far one tap brings us, go is into a room or to a thing
HOUSE.gait={tap:2,step:2.6,go:2.4};let pace=2,foot=false,edt=.016;
HOUSE.walk=(r,x,z,yaw,pitch=0,then)=>{pace=HOUSE.gait.go;foot=false;const f=HOUSE.room,p=[];if(seat)seat=null;if(f!==r){if(f)p.push(gate[f][1],gate[f][0]);const far=(f===3&&r===4)||(f===4&&r===3)||(!f&&(r===3&&cam.z>-1||r===4&&cam.z<1))||(!r&&(f===3&&z>1||f===4&&z<-1));if(far)p.push([2.5,0]);if(r)p.push(gate[r][0],gate[r][1]);if(r===2&&x>11.4&&Math.abs(z+4)>1.2)p.push([10.4,-4],[10.4,z])}else if(r===2&&Math.abs(z+4)>1.2)p.push([x<12?x:cam.x,-4]);
  if(r===0&&!f&&Math.abs(x)<1.5&&cam.z*z<0)p.push([2.5,0]);if(r===3&&Math.abs(x)<2&&z<-19&&(cam.z>-18.6||f!==3))p.push([2.2,-18.6]);
  p.push([x,z]);path_=p;end={a:yaw,p:pitch,then};HOUSE.onroom(r,true);if(calm){cam.x=x;cam.z=z;cam.y=1.65+(r===4?gy(z):0);cam.a=yaw??cam.a;cam.p=pitch;path_=[];const e=end;end=null;setRoom();e.then?.()}};
HOUSE.go=(r,then)=>{const t=[[0,5.4,0,.13],[-10.2,-4,-PI/2,.02],[10.6,-4,PI/2,.1],[0,-13.2,0,.06],[0,19,0,.16]][r];HOUSE.walk(r,...t,then)};
// one tap on the floor is one move: one normal step that way, never a run across the house
const stroll=(x,z)=>{const r=roomAt(x,z);if(r===HOUSE.room){const dx=x-cam.x,dz=z-cam.z,d=Math.hypot(dx,dz);let m=Math.min(d,HOUSE.gait.step*(r===4?1.25:1));if(m<d)for(;m>1&&!free(cam.x+dx/d*m,cam.z+dz/d*m);)m-=.3;if(d>.01){x=cam.x+dx/d*m;z=cam.z+dz/d*m}}HOUSE.walk(r,x,z,null);pace=HOUSE.gait.tap;foot=true;return[x,z]};
HOUSE.sit=(id,then)=>{const s=HOUSE.seats.find(q=>q.id===id);const f=()=>{path_=[];end=null;seat=W<H?{x:9.4,y:2.1,z:-4,t:0,then}:{x:s.x-.02,y:1.3,z:s.z,t:0,then}};HOUSE.room===2&&!path_.length&&Math.hypot(cam.x-s.x,cam.z-s.z)<9?f():HOUSE.walk(2,s.x-.9,-4,PI/2,.1,f)};
HOUSE.stand=()=>{if(seat){seat=null;cam.z=-4;cam.y=1.65}};HOUSE.sitting=()=>!!seat;HOUSE.tall=()=>W<H;
const near=(a,b)=>a+mod(b-a+PI,2*PI)-PI;
function setRoom(){const r=roomAt(cam.x,cam.z);if(r>=0&&r!==HOUSE.room){HOUSE.room=r;HOUSE.onroom(r)}}
// one step on foot: a doorway pulls you to its middle, and along a wall or a guest you slide instead of stopping
const WAYS=[...DOORS.map(d=>[d.x,d.z,d.ax,DW/2]),[0,9.4,'z',2.3]];
const open_=(x,z)=>free(x,z)||!free(cam.x,cam.z)&&roomAt(x,z)>=0;
function step_(dx,dz){const d=Math.hypot(dx,dz);if(d<1e-5)return;for(const[x,z,ax,h]of WAYS){const X=ax==='x',u=X?cam.x-x:cam.z-z,v=X?cam.z-z:cam.x-x,go=(X?dx:dz)/d;if(go*u>=.3||Math.abs(go)<.4)continue;const l=(X?dz:dx)/d,at=v+Math.abs(u/go)*l;
    // in the foyer, walking roughly at a door is enough: the last metres lead to its middle
    if(HOUSE.room===0&&ax==='x'&&Math.abs(u)>1&&Math.abs(u)<7.5&&Math.abs(at)<h+2&&Math.abs(v)<7){const U=u-Math.sign(u)*.8,q=Math.hypot(U,v);dx=dx*.35-U/q*d*.65;dz=dz*.35-v/q*d*.65;break}
    if(Math.abs(u)<3&&Math.abs(v)>h-.6&&Math.abs(v)<h+1.1){const m=-Math.sign(v)*Math.min(d*.8,Math.abs(v));X?dz+=m:dx+=m}}
  if(open_(cam.x+dx,cam.z+dz)){cam.x+=dx;cam.z+=dz;return}const a=Math.atan2(dz,dx);for(const o of[.35,.7,1.05,1.4])for(const m of[side,-side]){const k=d*(.25+.75*Math.cos(o)),x=cam.x+Math.cos(a+o*m)*k,z=cam.z+Math.sin(a+o*m)*k;if(open_(x,z)){cam.x=x;cam.z=z;side=m;return}}}
// a point on our way, so many metres ahead
const ahead=m=>{let x=cam.x,z=cam.z;for(const[a,b]of path_){const d=Math.hypot(a-x,b-z);if(d>=m)return[x+(a-x)/d*m,z+(b-z)/d*m];m-=d;x=a;z=b}return[x,z]};let ease_=1;
function move(dt){{const q=1-Math.exp(-dt*9);pf+=(HOUSE.pad.f-pf)*q;pt+=(HOUSE.pad.t-pt)*q;if(!HOUSE.pad.f&&Math.abs(pf)<.03)pf=0;if(!HOUSE.pad.t&&Math.abs(pt)<.03)pt=0}if(seat&&(HOUSE.pad.f||HOUSE.pad.t)&&!HOUSE.play)HOUSE.stand();const k=1-Math.exp(-dt*4);
  if(seat){seat.t+=dt;cam.x+=(seat.x-cam.x)*k;cam.y+=(seat.y-cam.y)*k;cam.z+=(seat.z-cam.z)*k;if(seat.t<2.2){const a=Math.atan2(25.5-seat.x,4+seat.z);cam.a+=(near(cam.a,a)-cam.a)*k;cam.p+=(Math.atan2(2.5,25.5-seat.x)-cam.p)*k}else if(seat.then){const f=seat.then;seat.then=null;f()}return}
  const ey=1.65+(cam.z>10?gy(cam.z):0);cam.y+=(ey-cam.y)*(1-Math.exp(-dt*(HOUSE.live?9:1.2)));
  const f=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0)+HOUSE.push+pf,s=(keys.d?1:0)-(keys.a?1:0),t=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0)+pt*.8;HOUSE.push*=Math.exp(-dt*5);if(Math.abs(HOUSE.push)<.02)HOUSE.push=0;
  if(f||s||t){if(Math.abs(f)+Math.abs(s)+Math.abs(t)>.05){path_=[];end=null}cam.a+=t*dt*1.35;const v=2*dt,dx=(Math.sin(cam.a)*f+Math.cos(cam.a)*s)*v,dz=(-Math.cos(cam.a)*f+Math.sin(cam.a)*s)*v;step_(dx,dz);if(pf)cam.p+=(.05-cam.p)*(1-Math.exp(-dt*.8));bob+=v*2.1;setRoom();return}
  if(path_.length){let left=Math.hypot(path_[0][0]-cam.x,path_[0][1]-cam.z);for(let i=1;i<path_.length;i++)left+=Math.hypot(path_[i][0]-path_[i-1][0],path_[i][1]-path_[i-1][1]);edt+=(dt-edt)*.18;/* it starts softly, walks evenly and stops softly */const top_=Math.min(HOUSE.max||pace,Math.sqrt(2*2.4*left)+.22)*ease_;spd+=clamp(top_-spd,-12*edt,3*edt);let st=spd*edt;const[tx,tz]=path_[0],d=Math.hypot(tx-cam.x,tz-cam.z),last=path_.length===1;
    if(d<Math.max(st,last?.04:.7)){path_.shift()}else{/* round corners */const[gx,gz]=last?[tx,tz]:ahead(1),g=Math.hypot(gx-cam.x,gz-cam.z)||1;cam.x+=(gx-cam.x)/g*st;cam.z+=(gz-cam.z)/g*st;bob+=st*1.5}
    const[lx,lz]=foot?[tx,tz]:ahead(2.6);let a=Math.hypot(lx-cam.x,lz-cam.z)>.3?Math.atan2(lx-cam.x,-(lz-cam.z)):cam.a,p=.03;if(last&&end&&d<3.4&&end.a!=null){a=end.a;p=end.p}if(HOUSE.room===4&&cam.z>16)p=.12;if(d>.5||last&&end?.a!=null){/* after a tap the view stays where people look. Only for a place far to the side it turns a little, slowly */let q=near(cam.a,a)-cam.a;if(foot)q=Math.sign(q)*Math.max(0,Math.abs(q)-.45);const m=(foot?.55:1.5)*edt;/* a big turn first, then the steps */ease_+=((foot?1:clamp(1.35-Math.abs(q)*.8,.3,1))-ease_)*Math.min(1,edt*5);cam.a+=clamp(q*(1-Math.exp(-edt*3)),-m,m)}cam.p+=(p-cam.p)*(1-Math.exp(-edt*(foot?.35:1.6)));setRoom();
    if(!path_.length&&end&&end.a==null){const e=end;end=null;e.then?.()}return}
  spd=0;ease_=1;if(end){const a=near(cam.a,end.a);cam.a+=clamp((a-cam.a)*k*.7,-1.3*dt,1.3*dt);cam.p+=(end.p-cam.p)*k*.6;if(Math.abs(a-cam.a)<.02){const e=end;end=null;e.then?.()}}}
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!HOUSE.live||HOUSE.paused())return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(/^(Arrow|[wasd]$)/.test(k)){keys[k]=1;e.preventDefault()}});addEventListener('keyup',e=>{delete keys[e.key.length===1?e.key.toLowerCase():e.key]});addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
cv.addEventListener('wheel',e=>{e.preventDefault();if(HOUSE.live)HOUSE.push=clamp(HOUSE.push-e.deltaY*.004,-1.4,1.4)},{passive:false});
const ray=(x,y)=>{const t=Math.tan(fov/2),u=(x/W*2-1)*t*W/H,v=(1-y/H*2)*t,sp=Math.sin(cam.p),cp=Math.cos(cam.p),sa=Math.sin(cam.a),ca=Math.cos(cam.a);return nz([sa*cp+ca*u-sa*sp*v,sp+cp*v,-ca*cp+sa*u+ca*sp*v])};
const hitBox=(o,d,a,b)=>{let t0=0,t1=1e9;for(let i=0;i<3;i++){const q=1/(d[i]||1e-9),u=(a[i]-o[i])*q,v=(b[i]-o[i])*q;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}return t1>=t0?t0:1e9};
const hot=[0,-99,0],hotTo=[0,-99,0];let hotk=0,hotAt=-9;
function look(x,y){const d=ray(x,y),o=[cam.x,cam.y,cam.z];let best=1e9,h=null,via=null;for(const p of PK){if(p.room!==HOUSE.room)continue;const t=hitBox(o,d,p.a,p.b);if(t>1e8)continue;/* an open door is only air */if(p.k==='gate'||p.k==='door'&&DOORS.some(q=>q.open>.35&&(p.to?q.r===p.to:q.r===p.room))){via=p;continue}if(t<best){best=t;h=p}}
  {const b=R[HOUSE.room],lo=[b[0],HOUSE.room===4?GY:0,HOUSE.room===4?FZ:b[2]],hi=[b[1],b[4],b[3]];let t=1e9;for(let i=0;i<3;i++)if(d[i])t=Math.min(t,((d[i]>0?hi:lo)[i]-o[i])/d[i]);t=Math.min(t,best<1e8?best:1e9);for(let i=0;i<3;i++)hotTo[i]=o[i]+d[i]*t;hotAt=T}
  const floor=g=>{if(d[1]>-.02)return null;const t=(g-o[1])/d[1],fx=o[0]+d[0]*t,fz=o[2]+d[2]*t,r=roomAt(fx,fz);return t>0&&t<best&&t<30&&(g?fz>13.5:fz<=14.5)&&r>=0&&(r===HOUSE.room||via)&&free(fx,fz)?[fx,fz]:null};
  const fl=floor(0)||floor(GY);return{h:fl?null:h||via,fl,via}}
let dn=null,mark=null;const at_=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!HOUSE.ready)return;if(dn){const dx=e.clientX-dn.x,dy=e.clientY-dn.y;dn.m+=Math.abs(dx)+Math.abs(dy);dn.x=e.clientX;dn.y=e.clientY;if(dn.m>(e.pointerType==='touch'?14:6)&&HOUSE.live){end=end&&path_.length?{...end,a:null}:null;cam.a-=dx*.0032*(W<700?1.5:1);cam.p=clamp(cam.p+dy*.0028,-.9,1.1);HOUSE.onhover(null)}return}
  const[x,y]=at_(e),l=look(x,y);if(!HOUSE.live)return;mark=l.fl;cv.style.cursor=l.h||l.fl?'pointer':'grab';HOUSE.onhover(l.h,e.clientX,e.clientY);if(l.via?.to)HOUSE.peek=l.via.to});
cv.addEventListener('pointerup',e=>{if(!dn)return;const m=dn.m;dn=null;if(m>(e.pointerType==='touch'?18:8)||!HOUSE.ready)return;const[x,y]=at_(e),l=look(x,y);if(!HOUSE.live)return;if(l.h){HOUSE.onpick(l.h)}else if(l.fl){if(seat)HOUSE.stand();mark=stroll(...l.fl);HOUSE.onpick(null)}
  // a wall, a column, the sky: walk a few steps that way
  else if(!seat){const d=ray(x,y),h=Math.hypot(d[0],d[2])||1;for(let k=6;k>1;k-=.4){const X=cam.x+d[0]/h*k,Z=cam.z+d[2]/h*k;if(free(X,Z)&&roomAt(X,Z)===HOUSE.room){stroll(X,Z);HOUSE.onpick(null);break}}}});
cv.addEventListener('pointerleave',()=>{mark=null;HOUSE.onhover(null)});

/* ---------- drawing ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return o};
const viewM=(r,u,b,e)=>{const D=q=>-(q[0]*e[0]+q[1]*e[1]+q[2]*e[2]);return new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,D(r),D(u),D(b),1])},persp=(f,as,n,fa)=>new Float32Array([f/as,0,0,0,0,f,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);
const SLS=[0,0,0],GD={open:0};let sgain=.85;let tvI=0,T=0,cur=0,dimm=1,ex=1,siteT=0,siteI=0,EY=[0,0,0],RT=[1,0,0],UP=[0,1,0],cap=false;const sitec=mk(1600,1000),sitex=sitec.getContext('2d'),sited=mk(1024,512);
const paintSite=i=>{const v=SITES[HOUSE.at('t',i)].tv;if(v&&v.readyState>1){tex('t'+i,v,false);return}sitex.setTransform(1,0,0,1,0,0);sitex.globalAlpha=1;SITES[HOUSE.at('t',i)].d(sitex,T,.5+Math.sin(T*.4)*.3,.5+Math.cos(T*.5)*.2);if(!tiny){tex('t'+i,sitec,false);return}const x=sited.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(sitec,0,0,1024,512);tex('t'+i,sited,false)};
const TVP=[[-5,-13.2],[-5,-18.6],[-3.9,-25],[3.9,-25],[5,-18.6],[5,-13.2]];
const EXPO=[1.15,1.08,1.6,1.4,1.25];
function visible(r,from=HOUSE.room){if(r===from)return true;if(from===0)return r===4?GD.open>.01:DOORS[r-1].open>.01;if(r===0)return from===4?GD.open>.01:DOORS[from-1].open>.01;if(from===4&&r===3||from===3&&r===4)return GD.open>.01&&DOORS[2].open>.01;return false}
let u=null,CP=null,SCN=0,SCF=null,RM=0,DIMX=null,CUBE=null;const U1=(k,v)=>u[k]&&gl.uniform1f(u[k],v),U3=(k,v)=>u[k]&&gl.uniform3f(u[k],v[0],v[1],v[2]),bindT=(i,t,k=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k,t)};
const use=ty=>{const q=PRG[ty].u?PRG[ty]:ready_(PRG[ty]);if(CP!==q){gl.useProgram(q.p);CP=q;u=q.u}if(q.s!==SCN){q.s=SCN;q.r=-1;SCF()}const k=RM*2+(DIMX?1:0);if(q.r!==k){q.r=k;roomU(RM)}};
/* what can be seen: the pyramid of the picture, and for another room only what fits through the open door */
const PL=new Float32Array(48);let npl=0;
function look_(VP){npl=0;for(const[a,g]of[[0,1],[0,-1],[1,1],[1,-1]]){let x=VP[3]+g*VP[a],y=VP[7]+g*VP[4+a],z=VP[11]+g*VP[8+a],w=VP[15]+g*VP[12+a],l=Math.hypot(x,y,z);PL.set([x/l,y/l,z/l,w/l],npl*4);npl++}}
const HOLES=[...DOORS.map(d=>d.ax==='x'?[d.x,null,d.z,DW/2+.2,DH+.2]:[null,d.z,d.x,DW/2+.2,DH+.2]),[null,9.5,0,2.75,PT+.2]];
function hole(h){const ex=EY[0],ey=EY[1],ez=EY[2],ax=h[0]!=null,D=ax?h[0]-ex:h[1]-ez;if(Math.abs(D)<1.1)return;const e=ax?ez:ex,g=Math.sign(D),Dn=Math.abs(D),y0=GY-.1,y1=h[4];
  for(const[o,sg]of[[h[2]-h[3]-e,1],[h[2]+h[3]-e,-1]]){const l=Math.hypot(Dn,o)*1;let nx,nz;const a=sg*Dn/l,b=-sg*o/l*g;if(ax){nz=a;nx=b}else{nx=a;nz=b}PL.set([nx,0,nz,-(nx*ex+nz*ez)],npl*4);npl++}
  {const o=y1-ey,l=Math.hypot(Dn,o),ny=-Dn/l,b=o/l*g;const nx=ax?b:0,nz=ax?0:b;PL.set([nx,ny,nz,-(nx*ex+ny*ey+nz*ez)],npl*4);npl++}}
const holes=(rm,from)=>{npl=4;if(rm===from)return;const g=r=>r===4?3:r-1;if(from!==0)hole(HOLES[g(from)]);if(rm!==0)hole(HOLES[g(rm)])};
const sees=(x,y,z,a,b,c)=>{for(let i=0;i<npl;i++){const o=i*4,p=PL[o],q=PL[o+1],r=PL[o+2];if(p*x+q*y+r*z+PL[o+3]+Math.abs(p)*a+Math.abs(q)*b+Math.abs(r)*c<0)return false}return true};
const flick=r=>r===4||r===0?1+.018*Math.sin(T*11+Math.sin(T*7))+.012*Math.sin(T*23):1;
const setR=(r,d)=>{RM=r;DIMX=d||null};
function roomU(r){const b=R[r],d=DIMX||(r===2?dimm:1);U3('mn',[b[0],r===4?-60:0,b[2]]);U3('mx',[b[1],b[4],b[3]]);U3('pc',PC[r]);U1('dim',d);U1('boxy',r===4?0:1);U1('fogk',r===4?1:0);U1('flick',flick(r));U3('sl',r===2?SLS.map(v=>v*.62*cur):[0,0,0]);U1('wave',mod(T*2.6+r*7,30)-3);const cb=cap?dummy:cubes[r]||dummy;if(CUBE!==cb){CUBE=cb;bindT(4,cb,gl.TEXTURE_CUBE_MAP)}U1('envOn',!cap&&cubes[r]?1:0);U1('useMir',!cap&&HOUSE.wet&&(r===4)===(HOUSE.room===4)?1:0)}
const RG={porto:.13,wmar:.13,trav:.5,ath:.36,stat:.36,tifb:.35,bmar:.12,gloss:.05,door:.17,lacq:.15,lime:.88,stone:.8,silk:.62,plain:.72,coffer:.42,hedge:.95,grass:.95,bark:.95,chk:.1,wood:.3};const GLASS=new Set([14,18]),ADD=new Set([3]);
function world(kind,from,mir,plane){gl.bindVertexArray(WORLD);let lr=-9,ds=null,tx=null,mt=null;const small=mir&&HOUSE.lite?.03:HOUSE.lite?.0042:.0015,big=mir&&HOUSE.lite?3:1.2,ec=EY;
  for(const b of blist){const add=ADD.has(b.ty),gls=GLASS.has(b.ty);if(kind===0?(add||gls):kind===1?!gls:!add)continue;const own=b.al===from,rm=visible(b.room,from)?b.room:own?from:-1;if(rm<0||mir&&(b.ty===4||rm===2&&from!==2||b.ty===12&&HOUSE.lite))continue;
    const key=mir||cap||own?from:b.room;if(key!==lr){holes(key,from);lr=key}
    const m=MX[b.g]||ID,mv=m!==ID,C=b.c,n=b.s.length-1;let run=-1,on=false;const flush=e=>{if(!on){on=true;setR(rm);use(b.ty);gl.uniformMatrix4fv(u.M,false,m);U1('sway',b.g==='c0'||b.g==='c1'?1:b.g==='pl'?-1:b.g==='lf'?-2:0);U1('rgh',RG[b.tx]||-1);U1('scr',b.scr?1:0);if(b.scr){U1('sxp',ex);U1('sgn',HOUSE.play||cur>.02?sgain:0)};if(tx!==TX[b.tx])bindT(0,tx=TX[b.tx]);const q=MAT[b.tx];if(u.hasM)gl.uniform1i(u.hasM,q?1:0);if(q&&q!==mt)bindT(1,mt=q)}gl.drawElements(gl.TRIANGLES,b.s[e]-b.s[run],gl.UNSIGNED_INT,(b.first+b.s[run])*4);run=-1};
    for(let i=0;i<n;i++){const o=i*6;let x=C[o],y=C[o+1],z=C[o+2],a=C[o+3],e=C[o+4],c=C[o+5],ok=b.ty===15;if(!ok){if(mv){const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14],A=Math.abs(m[0])*a+Math.abs(m[4])*e+Math.abs(m[8])*c,E=Math.abs(m[1])*a+Math.abs(m[5])*e+Math.abs(m[9])*c,D=Math.abs(m[2])*a+Math.abs(m[6])*e+Math.abs(m[10])*c;x=X;y=Y;z=Z;a=A;e=E;c=D}else if(b.g){a+=.1;e+=.1;c+=.1}
        const s=a+e+c,d=Math.abs(x-ec[0])+Math.abs(y-ec[1])+Math.abs(z-ec[2]);ok=(s>d*small||s>big)&&sees(x,mir?2*plane-y:y,z,a,e,c)}
      if(ok){if(run<0)run=i}else if(run>=0)flush(i)}if(run>=0)flush(n)}}
const quadv=(v,o,a,b,c,uv=[[0,0],[1,0],[1,1],[0,1]])=>{const q=[[-1,-1],[1,-1],[1,1],[-1,1]];for(const i of[0,1,2,0,2,3])v.push(o[0]+a[0]*q[i][0]+b[0]*q[i][1],o[1]+a[1]*q[i][0]+b[1]*q[i][1],o[2]+a[2]*q[i][0]+b[2]*q[i][1],0,1,0,c[0],c[1],c[2],uv[i][0],uv[i][1],-1,-1)};
function dyn(v,ty,t,K=[.6,.5,.42],rg=-1){if(!v.length)return;gl.bindVertexArray(DYN);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.vertexAttrib4f(5,...K.map(q=>Math.sqrt(q/4)),1);use(ty);if(u.hasM)gl.uniform1i(u.hasM,0);U1('rgh',rg);gl.uniformMatrix4fv(u.M,false,ID);U1('sway',0);U1('scr',0);bindT(0,TX[t]);gl.drawArrays(gl.TRIANGLES,0,v.length/F)}
function lightsprites(from){const v=[],f=[];for(const g of GL)if(visible(g.room,from)){const d=(g.room===2?Math.max(0,dimm*1.03-.03):1)*flick(g.room),s=g.s/2;quadv(v,[g.x,g.y,g.z],RT.map(q=>q*s),UP.map(q=>q*s),g.c.map(q=>q*d))}
  for(const g of FL)if(visible(g.room,from)){const s=g.s/2;quadv(f,[g.x,g.y+s*.96,g.z],[RT[0]*s*.62,0,RT[2]*s*.62],[0,s,0],[g.id,g.k,0])}
  setR(from,1);dyn(v,3,'glow');dyn(f,7,'w');setR(from);
  if(visible(4,from)){const b=[];for(const[x,s,q]of[[-17,1,0],[17,-1,2.1],[-7,1,4],[7,-1,5.4]]){const a=Math.sin(T*.23+q)*.55*s,e=Math.cos(T*.17+q)*.35-.25,d=nz([a,1,e]),L=120,o=[x,15,4],m=o.map((k,i)=>k+d[i]*L/2),n=nz(cross(d,sub(EY,m)));const p=(t,w)=>o.map((k,i)=>k+d[i]*L*t+n[i]*w),c=[.055,.045,.034],A=p(0,-.5),B_=p(0,.5),C=p(1,9),D=p(1,-9);for(const[k,uu,vv]of[[A,0,0],[B_,1,0],[C,1,1],[A,0,0],[C,1,1],[D,0,1]])b.push(...k,0,1,0,...c,uu,vv,-1,-1)}dyn(b,16,'w')}
  if(cur>.05&&visible(2,from)){const b=[],c=SLS.map(k=>k*.012*cur+.0012*cur);for(const y of[-.9,-.3,.3,.9]){const A=[8,5.3,-4],q=(z,y2)=>[25.4,3.9+y2,z];for(const[k,uu,vv]of[[A,.5,0],[q(-9,y*2.4),0,.8],[q(1,y*2.4),1,.8]])b.push(...k,0,1,0,...c,uu,vv,-1,-1)}dyn(b,16,'w')}}
/* sparks, water drops, fireworks and dust */
const DR=Array.from({length:520},(_,i)=>({f:i%2,k:Math.random(),a:Math.random()*2*PI,r:Math.random(),l:i%3?1:0})),DU=Array.from({length:130},()=>[0,0,0,0].map(Math.random)),FW=[];let fwT=1.5;
function particles(VP,from,mir,plane,szk){const v=[];const P=(x,y,z,s,r,g,b,a)=>v.push(x,y,z,s,r,g,b,a);
  if(visible(4,from)){for(const d of DR){const[x,z]=FT[d.f],t=(T*(1.5+d.r)+d.k*7)%1,ring=d.l,R0=ring?2.2+(d.r-.5)*.3:3.55+(d.r-.5)*.3,h=(.16+.3*d.r)*4*t*(1-t),r=R0+(t-.5)*.22;P(x+Math.cos(d.a)*r,GY+.74+h,z+Math.sin(d.a)*r,.022+d.r*.02,.75,.62,.48,.5*(1-t))}
   for(const f of FW){const q=T-f.t;if(q<0)continue;if(q<1){P(f.x,f.y*(.25+.75*Math.sin(q*PI/2)),f.z,1.1,2.4,1.5,.8,1-q*.4);continue}const e=q-1,fd=Math.max(0,1-e/2.3);for(const p of f.p){const g=1-Math.exp(-e*1.9),R_=f.s*g*p[3];const tw=.7+.3*Math.sin(T*30+p[0]*50);P(f.x+p[0]*R_,f.y+p[1]*R_-e*e*1.5,f.z+p[2]*R_,.62,f.c[0]*fd*tw,f.c[1]*fd*tw,f.c[2]*fd*tw,fd*4)}if(e<.12)P(f.x,f.y,f.z,30,3,2.6,2,1)}}
  for(const f of FL)if(f.s>.6&&visible(f.room,from)&&!mir)for(let i=0;i<4;i++){const t=(T*.5+f.id*9+i*.25)%1;P(f.x+Math.sin(T*2+i*9+f.id*30)*.2*t,f.y+f.s*.5+t*2.2,f.z+Math.cos(T*1.7+i*5)*.2*t,.035,4,1.7,.4,1-t)}
  if(!mir&&from!==4){const b=R[from],g=from===0;DU.forEach(([a,c,e,f],i)=>{const x=b[0]+mod(a+T*.004*(f-.5),1)*(b[1]-b[0]),z=b[2]+e*(b[3]-b[2]);if(g&&i<60){const y=mod(c-T*(.016+f*.012),1)*8,s=Math.abs(Math.sin(T*(1.5+f*2)+i));P(x*.8+Math.sin(T*.6+i)*.3,y,z*.8,.028,3*s,2*s,.9*s,1)}else P(x,mod(c+T*.006,1)*b[4]*.8+.2,z,.014+f*.012,.7,.55,.4,from===2?dimm*.5+.1:.55)});if(g)for(let i=0;i<26;i++){const t=(T*.35+i*.137)%1,a=i*2.4,r=.1+(i%5)*.16;P(Math.cos(a)*r,1.26+t*.5+(i%4)*.2,Math.sin(a)*r,.012,2.4,1.7,.8,1-t)}}
  if(!v.length)return;gl.useProgram(PTS.p);gl.uniformMatrix4fv(PTS.u.VP,false,VP);gl.uniform1f(PTS.u.sz,szk);gl.uniform1f(PTS.u.plane,plane);gl.uniform1f(PTS.u.mir,mir?-1:1);gl.bindVertexArray(PV);gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,v.length/8);CP=null}
/* ---------- the guests ----------
   Real bodies with real movements (people folder), moved by their bones. They arrive after the house is ready. */
const HX=4.17,HZ=6.5; // the host stands behind the shop desk
const GUESTS=[
 // outside: two bodyguards beside the gate
 {a:1,r:4,x:-3.3,z:12.35,y:0,t:.1,w:1,say:'You are on the list. Go right in.'},{a:2,r:4,x:3.3,z:12.35,y:0,t:-.1,w:1,say:'Good evening. Lovely to see you.'},
 // foyer: pianist, host behind the desk, two guests and a waiter at the champagne
 {a:0,r:0,px:1,say:'He only plays for people with good taste.'},{a:7,r:0,x:HX,z:HZ,t:-2.9,w:1,say:'Welcome to MARQUE. The shop is right here.',shop:1},
 {a:5,o:0,r:0,x:-2.95,z:-1.55,t:1.15,g:1,say:'Try the champagne.'},{a:8,o:0,r:0,x:-2.05,z:-1.25,t:-1.0,g:1,say:'I came for the posters. I stayed for the party.'},{a:20,r:0,x:3.0,z:-2.4,t:-.45,g:1,w:1,say:'To good taste. Cheers.'},
 // art room
 {a:10,r:1,x:-17.45,z:-8.35,t:Math.PI,say:'I could look at this one for an hour.'},{a:12,o:3,r:1,x:-23.75,z:.15,t:.95,say:'It looks even better up close.'},{a:15,o:3,r:1,x:-22.75,z:.3,t:-1.25,say:'Who made this?'},{a:14,r:1,x:-31.1,z:-8.2,t:Math.PI-.25,say:'I want that one on my wall.'},{a:18,r:1,x:-27.25,z:.35,t:.2,say:'Shh. I am thinking.'},{a:3,r:1,x:-12.2,z:-8.0,t:-2.1,w:1,say:'Our posters. The empty frame at the end is yours.'},
 // cinema, by seat
 {a:11,r:2,s:'A3'},{a:17,r:2,s:'A7'},{a:6,r:2,s:'B2'},{a:21,o:7,r:2,s:'B8'},{a:16,o:7,r:2,s:'B9'},{a:13,r:2,s:'D8'},{a:19,r:2,s:'D3'},
 // showroom
 {a:4,r:3,x:1.5,z:-23.3,t:-.1,w:1,say:'Every wall is a website. Press the one you like.'},{a:9,r:3,so:1,say:'The red one is mine.'}];
let CROWD=null,BT=null;const BW=64*3,BH=32,BD=new Float32Array(BW*4);
const PPL=prog(`in vec3 P,N;in vec2 U;in uvec4 I;in vec4 W;uniform highp sampler2D BN;uniform mat4 VP;uniform float row,plane,mir;uniform vec4 pos;out vec3 w,n;out vec2 u;out float h;
void main(){int y=int(row);vec4 a=vec4(0.),b=a,c=a;for(int i=0;i<4;i++){float k=W[i];if(k<.004)continue;int x=int(I[i])*3;a+=texelFetch(BN,ivec2(x,y),0)*k;b+=texelFetch(BN,ivec2(x+1,y),0)*k;c+=texelFetch(BN,ivec2(x+2,y),0)*k;}
vec4 q=vec4(P*(1./12000.),1.);vec3 p=vec3(dot(a,q),dot(b,q),dot(c,q)),m=vec3(dot(a.xyz,N),dot(b.xyz,N),dot(c.xyz,N));float s=sin(pos.w),k=cos(pos.w);h=p.y;p=vec3(p.x*k+p.z*s,p.y,-p.x*s+p.z*k);n=vec3(m.x*k+m.z*s,m.y,-m.x*s+m.z*k);w=p+pos.xyz;u=vec2(U.x,1.-U.y);gl_Position=VP*vec4(w.x,mir<0.?2.*plane-w.y:w.y,w.z,1.);}`,
`precision highp float;precision highp samplerCube;in vec3 w,n;in vec2 u;in float h;out vec4 o;uniform sampler2D T;uniform samplerCube ENV;uniform vec3 eye,mn,mx,pc,sl;uniform float boxy,dim,fogk,flick,fade,mir,plane,envOn;
vec3 cube(vec3 R,float l){vec3 q=R;if(boxy>.5){vec3 a=(mn-w)/R,b=(mx-w)/R,m=max(a,b);q=w+R*max(min(min(m.x,m.y),m.z),0.)-pc;}return textureLod(ENV,q,l).rgb*mix(.05,1.,dim);}
void main(){if(mir<0.&&w.y<plane+.001)discard;vec4 t=texture(T,u);if(t.a<.5)discard;if(fade<.99){float d=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));if(d>fade)discard;}
 vec3 v=normalize(eye-w),N=normalize(n);if(dot(N,v)<-.25)N=-N;vec3 a=pow(t.rgb,vec3(2.2));float nv=max(dot(N,v),0.),sk=smoothstep(.12,.3,a.r-a.b)*step(a.b*1.1,a.g);
 vec3 L=envOn>.5?cube(normalize(N+vec3(0.,.35,0.)),6.2)*.62+cube(N,5.2)*.38:vec3(.3,.22,.16);float up=N.y*.5+.5;L*=mix(.55,1.18,up)*mix(.45,1.,smoothstep(-.05,.95,h));L=mix(L,vec3(dot(L,vec3(.33))),.12)+vec3(.05,.04,.034)*dim;
 if(sl.x+sl.y+sl.z>.001){vec3 d=vec3(25.,3.6,-4.)-w;float r2=dot(d,d);L+=sl*max(dot(N,normalize(d))*.8+.2,0.)*26./(r2+14.);}
 float f=.035+.5*pow(1.-nv,4.);vec3 R=reflect(-v,N);vec3 s=cube(R,mix(3.6,4.4,sk))*f*(.45+.35*sk)*smoothstep(-.1,.8,h);vec3 c=a*L*flick*(1.+sk*vec3(.22,.06,0.))+s;o=vec4(mix(c,vec3(.030,.019,.026),fogk*(1.-exp(-length(w-eye)*.0075))),1.);}`,['P','N','U','I','W']);
const SHD=prog(`in vec2 P;uniform mat4 VP;uniform vec4 pos;uniform float r2;out vec2 u;void main(){u=P;vec2 q=P*vec2(.62,.62*r2);float s=sin(pos.w),k=cos(pos.w);gl_Position=VP*vec4(pos.x+q.x*k+q.y*s,pos.y,pos.z-q.x*s+q.y*k,1.);gl_Position.z-=.0006*gl_Position.w;}`,`precision highp float;in vec2 u;out vec4 o;uniform float k;void main(){float d=length(u);o=vec4(0.,0.,0.,k*pow(max(0.,1.-d),1.6));}`,['P']);
const QD=(()=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return a})();
HOUSE.invite=async()=>{img('people/score.webp').then(m=>m&&tex('score',m,false));const[m,txt]=await Promise.all([fetch('people/people.json?5').then(r=>r.json()),fetch('people/people.txt?5').then(r=>r.text())]),bin=atob(txt),z=new Uint8Array(bin.length);for(let i=0;i<z.length;i++)z[i]=bin.charCodeAt(i);const d=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const G=[];for(let k=0;k<m.g.length;k++){const g=m.g[k],n=g.nv,v=new Uint8Array(n*24);for(let c=0;c<24;c++)for(let i=0,p=g.o+c*n,o=c;i<n;i++,o+=24)v[o]=d[p++];const ix=new Uint16Array(g.ni),q=g.o+n*24;let a=0;for(let i=0;i<g.ni;i++){a=a+((d[q+i]|d[q+g.ni+i]<<8)<<16>>16);ix[i]=a}
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.SHORT,false,24,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,24,8);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,24,12);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,24,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,24,20);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);
    const pv=new Int16Array(v.buffer);let hy=9;for(let i=0;i<n;i++)if(v[i*24+16]===g.h&&v[i*24+20]>240)hy=Math.min(hy,pv[i*12+1]/12000);G.push({...g,vao,hy:hy+.05});await new Promise(r=>setTimeout(r))}
  const A=m.a.map(a=>{const N=a.b*7,L=a.nf*N,f=new Float32Array(L);let o=a.o;for(let c=0;c<N;c++){let q=0;for(let t=0;t<a.nf;t++){const i=c*a.nf+t;q+=(d[o+i]|d[o+L+i]<<8)<<16>>16;f[t*N+c]=q/(c%7<4?16000:6000)}}return{...a,f}});
  BT=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,BT);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,BW,BH,0,gl.RGBA,gl.FLOAT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  await Promise.all([...new Set(GUESTS.map(g=>A[g.a].c))].map(c=>img(`people/${c}.webp?4`).then(i=>i&&tex('g'+c,tiny?pow(i,512,384):i,false))));
  GUESTS.forEach((g,i)=>{g.i=i;g.o=g.o??i*1.37;g.turn=0;g.y=g.y||0;if(g.px){g.x=-4.75+Math.sin(.62)*.74;g.z=5+Math.cos(.62)*.74;g.t=.62+PI;g.y=-.04}if(g.so){g.x=-3.42;g.z=-18.1;g.t=PI/2;g.y=-.05}if(g.s){const s=HOUSE.seats.find(q=>q.id===g.s);g.x=s.x-.05;g.z=s.z;g.t=PI/2;g.y=.13;g.sit=1;PK.splice(PK.findIndex(p=>p.k==='seat'&&p.id===g.s),1)}else PK.push({k:'guest',room:g.r,t:'',say:g.say,shop:g.shop,a:[g.x-.32,g.y,g.z-.32],b:[g.x+.32,g.y+1.85,g.z+.32]})});CROWD={G,A,sip:m.sip};HOUSE.crowd=GUESTS};
const nearGuest=(x,z)=>CROWD&&GUESTS.some(g=>!g.sit&&!g.px&&!g.so&&Math.hypot(g.x-x,g.z-z)<.55);
function bones(g){const a=CROWD.A[g.a],N=a.b*7,t=mod((T+g.o)*a.fps,a.nf),i=Math.floor(t),e=t-i,p=i*N,q=((i+1)%a.nf)*N,f=a.f,h=CROWD.G[a.c].h,D=BD;
  for(let b=0;b<a.b;b++){const o=p+b*7,r=q+b*7;let dt=f[o]*f[r]+f[o+1]*f[r+1]+f[o+2]*f[r+2]+f[o+3]*f[r+3],s=dt<0?-e:e,k=1-e,x=f[o]*k+f[r]*s,y=f[o+1]*k+f[r+1]*s,z=f[o+2]*k+f[r+2]*s,w=f[o+3]*k+f[r+3]*s;const l=1/Math.hypot(x,y,z,w);x*=l;y*=l;z*=l;w*=l;let X=f[o+4]*k+f[r+4]*e,Y=f[o+5]*k+f[r+5]*e,Z=f[o+6]*k+f[r+6]*e;const c=b*12;
    let m0=1-2*(y*y+z*z),m1=2*(x*y-z*w),m2=2*(x*z+y*w),m4=2*(x*y+z*w),m5=1-2*(x*x+z*z),m6=2*(y*z-x*w),m8=2*(x*z-y*w),m9=2*(y*z+x*w),m10=1-2*(x*x+y*y);
    if(b===h&&Math.abs(g.turn)>.01){const n=CROWD.G[a.c].hy,px=m1*n+X,pz=m9*n+Z,S=Math.sin(g.turn),C=Math.cos(g.turn),R=(u,v)=>[u*C+v*S,-u*S+v*C];[m0,m8]=R(m0,m8);[m1,m9]=R(m1,m9);[m2,m10]=R(m2,m10);const q2=R(X-px,Z-pz);X=q2[0]+px;Z=q2[1]+pz}
    D[c]=m0;D[c+1]=m1;D[c+2]=m2;D[c+3]=X;D[c+4]=m4;D[c+5]=m5;D[c+6]=m6;D[c+7]=Y;D[c+8]=m8;D[c+9]=m9;D[c+10]=m10;D[c+11]=Z}
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,g.i,a.b*3,1,gl.RGBA,gl.FLOAT,D.subarray(0,a.b*12))}
function people(VP,from,mir,plane){if(!CROWD||cap)return;const show=[];let lr=-9;for(const g of GUESTS){if(!visible(g.r,from)||mir&&g.r!==from)continue;const k=mir?from:g.r;if(k!==lr){holes(k,from);lr=k}const d=Math.hypot(g.x-EY[0],g.z-EY[2]);if(mir&&(g.sit||HOUSE.lite&&d>6.5)||!sees(g.x,mir?2*plane-g.y-.9:g.y+.9,g.z,.6,.95,.6))continue;g.d=d;show.push(g)}
  if(!show.length)return;CP=null;CUBE=null;
  if(!mir){gl.useProgram(SHD.p);gl.uniformMatrix4fv(SHD.u.VP,false,VP);gl.bindVertexArray(QD);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const g of show){if(g.sit||g.so||g.d>16)continue;gl.uniform4f(SHD.u.pos,g.x,g.y+.018,g.z,g.t);gl.uniform1f(SHD.u.r2,.8);gl.uniform1f(SHD.u.k,g.px?.3:.78);gl.drawArrays(gl.TRIANGLES,0,6)}gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.useProgram(PPL.p);const u=PPL.u;gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1i(u.T,0);gl.uniform1i(u.ENV,4);gl.uniform1i(u.BN,5);gl.uniform3f(u.eye,EY[0],EY[1],EY[2]);gl.uniform1f(u.plane,plane);gl.uniform1f(u.mir,mir?-1:1);let rm=-1;show.sort((a,b)=>a.d-b.d);
  for(const g of show){const a=CROWD.A[g.a],G=CROWD.G[a.c];if(g.f!==T){g.f=T;let w=0;if(g.w&&g.d<7){const y=mod(Math.atan2(EY[0]-g.x,EY[2]-g.z)-g.t+PI,2*PI)-PI;if(Math.abs(y)<1.5)w=clamp(y,-.75,.75)}g.turn+=(w-g.turn)*.06;gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,BT);bones(g)}
    if(g.r!==rm){rm=g.r;const b=R[rm];gl.uniform3f(u.mn,b[0],rm===4?-60:0,b[2]);gl.uniform3f(u.mx,b[1],b[4],b[3]);gl.uniform3f(u.pc,...PC[rm]);gl.uniform1f(u.boxy,rm===4?0:1);gl.uniform1f(u.fogk,rm===4?1:0);gl.uniform1f(u.dim,rm===2?dimm:1);gl.uniform1f(u.flick,flick(rm)*(rm===4?3.4:rm===1?1.7:rm===2?2.2:2.1));gl.uniform3f(u.sl,...(rm===2?SLS.map(v=>v*.62*cur):[0,0,0]));gl.uniform1f(u.envOn,cubes[rm]?1:0);bindT(4,cubes[rm]||dummy,gl.TEXTURE_CUBE_MAP)}
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,BT);gl.uniform1f(u.row,g.i);gl.uniform4f(u.pos,g.x,g.y,g.z,g.t);gl.uniform1f(u.fade,g.sit?clamp((g.d-.75)*3):clamp((g.d-.7)*2.4));bindT(0,TX['g'+a.c]);gl.bindVertexArray(G.vao);gl.drawElements(gl.TRIANGLES,g.g?G.ni:G.ni-G.glass,gl.UNSIGNED_SHORT,0)}
  gl.bindVertexArray(null);CP=null;CUBE=null}
function fire(){if(T<fwT||!visible(4))return;fwT=T+(HOUSE.live?2.2:1.1)+Math.random()*1.8;while(FW.length&&T-FW[0].t>3.4)FW.shift();const c=[[1.7,.9,.35],[1.8,.22,.35],[1.6,1.4,1.1],[1.5,.5,.8]][Math.random()*4|0];FW.push({t:T,x:(Math.random()-.5)*70,y:30+Math.random()*16,z:-20-Math.random()*25,s:9+Math.random()*7,c,p:Array.from({length:210},(_,i)=>{const y=1-i/209*2,r=Math.sqrt(1-y*y),a=i*2.39996;return[Math.cos(a)*r,y,Math.sin(a)*r,.85+Math.random()*.3]})})}
// a glass of champagne for the visitor: his own hand takes it from the tower, lifts it, drinks and puts it back
let SIP=null,SIPL=0;const ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
HOUSE.sipping=()=>!!SIP;
HOUSE.sip=on=>{if(!CROWD?.sip||SIP)return false;SIP={a:CROWD.sip.a,i:GUESTS.length,o:-T,t0:T,x:cam.x,z:cam.z,p:cam.p,turn:0,on,n:0};return true};
function siptime(){if(!SIP)return SIPL=0;const t=T-SIP.t0;if(t>7.62||t<0||HOUSE.room||Math.hypot(cam.x-SIP.x,cam.z-SIP.z)>.12){cam.p=SIP.p;SIP=null;return SIPL=0}for(const[k,w]of[[1.32,'take'],[2.4,'cheers'],[6.72,'back']])if(t>k&&!(SIP.n&(w==='take'?1:w==='cheers'?2:4))){SIP.n|=w==='take'?1:w==='cheers'?2:4;SIP.on?.(w)}
  SIPL=.55*(ease(.25,1.1,t)-ease(1.5,2.5,t)+ease(5.7,6.5,t)-ease(6.85,7.6,t));cam.p=SIP.p-.09*(ease(.2,1,t)-ease(1.5,2.4,t)+ease(5.6,6.4,t)-ease(6.9,7.5,t))-.10*(ease(2,2.6,t)-ease(3.4,3.9,t))+.10*(ease(4.1,4.8,t)-ease(5.3,6,t));return t}
const GP=[[.034,-.098],[.0345,-.0965],[.018,-.093],[.0055,-.088],[.0034,-.07],[.0032,.0],[.0046,.012],[.016,.020],[.034,.031],[.0455,.046],[.0480,.060],[.0472,.068]],mm=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let k=0;k<4;k++){let v=0;for(let i=0;i<4;i++)v+=a[i*4+k]*b[c*4+i];o[c*4+k]=v}return o};
function sipset(){const q=CROWD.sip,t=PI-cam.a,c=Math.cos(t),n=Math.sin(t),e=q.eye;SIP.t=t;SIP.X=EY[0]-(e[0]*c+e[2]*n);SIP.Y=EY[1]-e[1];SIP.Z=EY[2]-(-e[0]*n+e[2]*c)}
function sipArm(VP,plane){if(!SIP||cap)return;sipset();const u=PPL.u,a=CROWD.A[SIP.a],G=CROWD.G[a.c],b=R[0];gl.useProgram(PPL.p);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform1i(u.T,0);gl.uniform1i(u.ENV,4);gl.uniform1i(u.BN,5);gl.uniform3f(u.eye,EY[0],EY[1],EY[2]);gl.uniform1f(u.plane,plane);gl.uniform1f(u.mir,1);gl.uniform3f(u.mn,b[0],0,b[2]);gl.uniform3f(u.mx,b[1],b[4],b[3]);gl.uniform3f(u.pc,...PC[0]);gl.uniform1f(u.boxy,1);gl.uniform1f(u.fogk,0);gl.uniform1f(u.dim,1);gl.uniform1f(u.flick,flick(0)*2.1);gl.uniform3f(u.sl,0,0,0);gl.uniform1f(u.envOn,cubes[0]?1:0);bindT(4,cubes[0]||dummy,gl.TEXTURE_CUBE_MAP);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,BT);bones(SIP);const o=CROWD.sip.hand*12,D=BD,c=Math.cos(SIP.t),n=Math.sin(SIP.t);SIP.M=mm(mm(new Float32Array([c,0,-n,0,0,1,0,0,n,0,c,0,SIP.X,SIP.Y,SIP.Z,1]),new Float32Array([D[o],D[o+4],D[o+8],0,D[o+1],D[o+5],D[o+9],0,D[o+2],D[o+6],D[o+10],0,D[o+3],D[o+7],D[o+11],1])),CROWD.sip.m);
  gl.uniform1f(u.row,SIP.i);gl.uniform4f(u.pos,SIP.X,SIP.Y,SIP.Z,SIP.t);gl.uniform1f(u.fade,1);bindT(0,TX.g0);gl.bindVertexArray(G.vao);gl.drawElements(gl.TRIANGLES,G.ni,gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null);CP=null;CUBE=null}
function sipGlass(add){if(!SIP||!SIP.M||cap)return;const t=T-SIP.t0;if(t<1.3||t>6.76)return;const M=SIP.M,S=30,o=[],pt=(x,y,z)=>[M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]],nr=(x,y,z)=>nz([M[0]*x+M[4]*y+M[8]*z,M[1]*x+M[5]*y+M[9]*z,M[2]*x+M[6]*y+M[10]*z]),full=1-.72*ease(4.45,5.6,t),lv=.024+.034*full;
  const lat=(P_,c)=>{for(let k=0;k<P_.length-1;k++){const[r1,y1]=P_[k],[r2,y2]=P_[k+1],ny=r1-r2,nr_=y2-y1;for(let i=0;i<S;i++)for(const[a,b]of[[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){const w=(i+b)/S*2*PI,r=a?r2:r1,y=a?y2:y1;o.push(...pt(Math.cos(w)*r,y,Math.sin(w)*r),...nr(Math.cos(w)*nr_,ny,Math.sin(w)*nr_),...c,.5,.5,-1,-1)}}};setR(0);
  if(!add){lat(GP,[1.25,1.2,1.1]);dyn(o,14,'w');return}
  // the wine: a golden body and its surface, which stays level while the glass leans
  const rad=y=>{for(let k=6;k<GP.length-1;k++)if(y<=GP[k+1][1])return GP[k][0]+(GP[k+1][0]-GP[k][0])*(y-GP[k][1])/(GP[k+1][1]-GP[k][1]);return .047},R_=rad(lv)*.95,B_=[];for(let k=0;k<=6;k++){const y=.0135+(lv-.0135)*k/6;B_.push([rad(y)*.95,y])}if(add===2){lat(B_,[.95,.52,.10]);
  const C=pt(0,lv,0),up=nz([M[4]*.45,M[5]*.45+.55,M[6]*.45]),ax=nz(cross(up,[1,.01,.02])),bx=cross(up,ax);for(let i=0;i<S;i++){const a=i/S*2*PI,b=(i+1)/S*2*PI,q=w=>C.map((v,k)=>v+(ax[k]*Math.cos(w)+bx[k]*Math.sin(w))*R_);for(const p of[C,q(a),q(b)])o.push(...p,...up,1,.66,.19,.5,.5,-1,-1)}dyn(o,0,'w');return}
  for(let i=0;i<16;i++){const w=i*2.4,h=(t*.5+i*.137)%1,r=R_*(.15+.75*((i*.618)%1)),y=.016+(lv-.016)*h,p=pt(Math.cos(w)*r*(.4+.6*h),y,Math.sin(w)*r*(.4+.6*h)),z=.00045+.0003*((i*.37)%1);for(let j=0;j<8;j++)for(const[a,b]of[[0,0],[Math.cos(j*PI/4),Math.sin(j*PI/4)],[Math.cos((j+1)*PI/4),Math.sin((j+1)*PI/4)]])o.push(p[0]+(RT[0]*a+UP[0]*b)*z,p[1]+(RT[1]*a+UP[1]*b)*z,p[2]+(RT[2]*a+UP[2]*b)*z,0,1,0,.5,.4,.24,.5,.5,-1,-1)}dyn(o,3,'w')}
// the open notes on the piano: the nocturne that he plays
const SCORE=(()=>{const c=Math.cos(.62),s=Math.sin(.62),W=(x,y,z)=>[x*c+z*s-4.75,y,-x*s+z*c+5],p=[],b=[],K=[1,1,1],h=.387,at=(x,v,o)=>W(x,.966+.949*h*v+.316*o,-.106-.316*h*v+.949*o),side=(o,x0,o0,x1,o1,u0,u1)=>{const q=[at(x0,0,o0),at(x1,0,o1),at(x1,1,o1),at(x0,1,o0)],t=[[u0,0],[u1,0],[u1,1],[u0,1]];for(const i of[0,1,2,0,2,3])o.push(...q[i],0,1,0,...K,...t[i],-1,-1)};
  side(p,-.34,.022,0,.006,0,.5);side(p,0,.006,.34,.022,.5,1);side(b,-.34,.018,0,.002,0,.5);side(b,0,.002,.34,.018,.5,1);return{p,b}})();
function score(from){if(!TX.score||!visible(0,from)||Math.hypot(-4.7-EY[0],5-EY[2])>16)return;setR(0);const k=[.62,.53,.43];dyn(SCORE.b,0,'w',k);dyn(SCORE.p,0,'score',k);setR(from)}
// a sign with the title above every poster in the cinema
let SGN=null;function plates(from){if(!visible(2,from))return;SGN??=PK.filter(p=>p.k==='film').map(p=>{const n=p.at[2]<-4?1:-1,x=p.at[0],y=3.93,z=n>0?-11.86:3.86,w=.80,h=.2,d=-.12*n,b=[],f=[],K=[1,1,1];quadv(f,[x,y,z],[w*n,0,0],[0,h,0],K);for(const q of[-1,1]){quadv(b,[x,y+h*q,z+d/2],[w,0,0],[0,0,d/2],K);quadv(b,[x+w*q,y,z+d/2],[0,h,0],[0,0,d/2],K)}return{s:p.i,x,z,f,b}});
  setR(2);for(const p of SGN)if(sees(p.x,3.93,p.z,.8,.2,.15)){dyn(p.b,0,'w',[.16,.10,.045]);dyn(p.f,0,'q'+p.s,[1.05,.86,.66])}setR(from)}
// the front door: two tall wings of black lacquer with raised gold, that open when somebody comes near. Closed, the other side does not have to be drawn
const DOOR=(()=>{const W2=2.485,Hh=5.38,d=.055,B=[],G=[],K_=[],face=(o,p,n,c,uv)=>{for(const i of[0,1,2,0,2,3])o.push([...p[i],...n,...c,...uv[i]])},U=[[0,0],[1,0],[1,1],[0,1]],box=(o,x0,x1,y0,y1,z0,z1,c)=>{const q=(a,n,k)=>face(o,a,n,c.map(v=>v*k),U);q([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],1);q([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],1);q([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],.7);q([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],.7);q([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],1);q([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],.5)};
  const one=[1,1,1],g=[1,.72,.36],g2=[.86,.58,.26];face(B,[[0,0,d],[W2,0,d],[W2,Hh,d],[0,Hh,d]],[0,0,1],one,[[0,0],[.5,0],[.5,1],[0,1]]);face(B,[[W2,0,-d],[0,0,-d],[0,Hh,-d],[W2,Hh,-d]],[0,0,-1],one,[[.5,0],[1,0],[1,1],[.5,1]]);
  // a strip of gold between two points, lying on the door, for both sides
  const CX=W2,CY_=3.42,bar=(a,b,w,h,c)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,nx=-ty*w/2,ny=tx*w/2;for(const e of[1,-1]){const z=e*d,t=e*(d+h),P=(p,k,zz)=>[p[0]+nx*k,p[1]+ny*k,zz],A=[P(a,1,t),P(b,1,t),P(b,0,t+e*w*.28),P(a,0,t+e*w*.28)],Q=[P(a,0,t+e*w*.28),P(b,0,t+e*w*.28),P(b,-1,t),P(a,-1,t)],m=(n1,n2)=>{const L=Math.hypot(n1,n2,1.6);return[n1/L,n2/L,e*1.6/L]};face(G,A,m(-ty,tx),c,U);face(G,Q,m(ty,-tx),c.map(v=>v*.86),U);face(G,[P(a,1,z),P(b,1,z),P(b,1,t),P(a,1,t)],[-ty,tx,0],c.map(v=>v*.6),U);face(G,[P(a,-1,z),P(b,-1,z),P(b,-1,t),P(a,-1,t)],[ty,-tx,0],c.map(v=>v*.6),U)}},
    rect=(x0,y0,x1,y1,w,h,c)=>{bar([x0,y0],[x1,y0],w,h,c);bar([x1,y0],[x1,y1],w,h,c);bar([x1,y1],[x0,y1],w,h,c);bar([x0,y1],[x0,y0],w,h,c)},arc=(R_,a0,a1,n,w,h,c)=>{for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;bar([CX+Math.cos(a)*R_,CY_+Math.sin(a)*R_],[CX+Math.cos(b)*R_,CY_+Math.sin(b)*R_],w,h,c)}};
  rect(.05,.05,W2-.05,Hh-.05,.09,.035,g);
  // the stack of small frames, the same as beside the door
  for(let i=0;i<7;i++){const y=.30+i*.695;rect(.20,y,.62,y+.56,.034,.022,g2)}
  // the sun around the M, and the ring
  arc(.70,PI/2,PI*1.5,26,.085,.05,g);arc(.80,PI/2,PI*1.5,26,.022,.02,g2);
  for(let i=0;i<=16;i++){const a=PI/2+i/16*PI*.5,far=i%4===0?1.62:i%2?1.12:1.36;if(i)bar([CX+Math.cos(a)*.90,CY_+Math.sin(a)*.90],[CX+Math.cos(a)*far,CY_+Math.sin(a)*far],i%4===0?.05:.028,.022,i%4===0?g:g2)}arc(1.70,PI/2,PI*.985,24,.05,.03,g);
  // steps like a tower below, growing to the middle
  for(let i=0;i<6;i++){const x=.86+i*.225,t=1.02+i*.235;bar([x,.30],[x,t],.045,.03,g);bar([x-.0,t],[x+.225,t],.045,.03,g)}bar([.80,.30],[W2-.09,.30],.045,.03,g);
  for(const e of[1,-1]){const z=e*(d+.14);box(G,W2-.265,W2-.185,.62,2.52,z-.036,z+.036,g);for(const y of[.74,1.57,2.40])box(G,W2-.285,W2-.165,y-.055,y+.055,Math.min(e*d,z),Math.max(e*d,z),g2);for(const y of[.60,2.54])box(G,W2-.30,W2-.15,y-.05,y+.05,z-.062,z+.062,g)}
  box(G,W2-.004,W2,.09,Hh-.09,-d,d,g.map(v=>v*.6));return{B,G}})();
// each wing is made once and only turned while it opens
let DV=null;function frontdoor(from){if(!TX.fdoor||from!==0&&from!==4&&!(from===3&&DOORS[2].open>.01)||Math.abs(EY[2]-9.5)>70)return;
  DV??=[1,-1].map(s=>['B','G'].map(k=>{const o=[];for(const v of DOOR[k])o.push(v[0]*s,v[1],v[2],v[3]*s,v[4],v[5],v[6],v[7],v[8],k==='B'&&s<0?1-v[9]:v[9],v[10],-1,-1);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.STATIC_DRAW);return{a:VAO(b),n:DOOR[k].length}}));
  const a=GD.open*1.42,K=EY[2]>9.56?[1.05,.80,.56]:[1.25,.98,.70];setR(from===4?4:0);[['fdoor',0,.085],['w',2,-1]].forEach(([t,ty,rg],k)=>{use(ty);if(u.hasM)gl.uniform1i(u.hasM,0);U1('rgh',rg);U1('sway',0);U1('scr',0);bindT(0,TX[t]);gl.vertexAttrib4f(5,...K.map(q=>Math.sqrt(q/4)),1);[1,-1].forEach((s,i)=>{const q=a*s,c=Math.cos(q),n=Math.sin(q);gl.uniformMatrix4fv(u.M,false,new Float32Array([c,0,-n,0,0,1,0,0,n,0,c,0,-2.5*s,.006,9.56,1]));gl.bindVertexArray(DV[i][k].a);gl.drawArrays(gl.TRIANGLES,0,DV[i][k].n)})});setR(from)}
function scene(VP,from,mir,plane,szk,rw,rh){SCN++;CP=null;CUBE=null;look_(VP);bindT(2,TX.light);bindT(3,mir||cap?TX.w:B.mir.t);SCF=()=>{gl.uniform1i(u.T,0);gl.uniform1i(u.TM,1);gl.uniform1i(u.LM,2);gl.uniform1i(u.MIR,3);gl.uniform1i(u.ENV,4);gl.uniformMatrix4fv(u.VP,false,VP);U3('eye',EY);U1('mir',mir?-1:1);U1('plane',plane);U1('time',T);gl.uniform2f(u.res,rw,rh);U1('mb',mir||cap?0:Math.log2(B.h/O.h)-.4);U3('hot',hot);U1('hotk',cap?0:hotk)};
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);gl.clearColor(.006,.003,.004,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);world(0,from,mir,plane);people(VP,from,mir,plane);if(!mir)sipArm(VP,plane);frontdoor(from);if(!mir&&!cap){score(from);plates(from)}
  gl.enable(gl.BLEND);gl.depthMask(false);if(!mir){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);world(1,from,mir,plane);if(SIP){const k=T-SIP.t0;gl.enable(gl.BLEND);gl.blendColor(0,0,0,.86-.44*(ease(3.3,4.2,k)-ease(5.5,6.2,k)));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);sipGlass(2);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);sipGlass(false)}}gl.blendFunc(gl.ONE,gl.ONE);if(!mir)sipGlass(true);world(2,from,mir,plane);lightsprites(from);if(!mir||!HOUSE.lite)particles(VP,from,mir,plane,szk);
  if(!mir&&!cap&&mark&&!path_.length&&HOUSE.live){const m=[];quadv(m,[mark[0],gy(Math.max(mark[1],10))*(mark[1]>10?1:0)+.03,mark[1]],[.36,0,0],[0,0,.36],[1.2,.75,.35]);setR(from);dyn(m,3,'ring')}gl.depthMask(true);gl.disable(gl.BLEND)}
function capture(r){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);for(let i=0;i<6;i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,IF,CS,CS,0,gl.RGBA,TP,null);const f=gl.createFramebuffer();const dr=depth(f,CS,CS);cap=true;const dirs=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];EY=PC[r];const Pm=persp(1,1,.1,900);
  dirs.forEach(([d,up],i)=>{RT=cross(d,up);UP=up;gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,0);gl.viewport(0,0,CS,CS);scene(mul(Pm,viewM(RT,UP,d.map(v=>-v),EY)),r,false,r===4?GY:0,CS/2,CS,CS)});cap=false;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,gl.CLAMP_TO_EDGE);if(cubes[r])gl.deleteTexture(cubes[r]);cubes[r]=t;gl.deleteFramebuffer(f);gl.deleteRenderbuffer(dr)}
HOUSE.capture=()=>{const o=DOORS.map(d=>d.open);place(T,0);for(let r=0;r<5;r++)capture(r);for(let r=0;r<5;r++)capture(r)};
const post=(P,t,to,w,h,fn)=>{gl.useProgram(P.p);gl.bindFramebuffer(gl.FRAMEBUFFER,to);gl.viewport(0,0,w,h);bindT(0,t);gl.uniform1i(P.u.T,0);fn();gl.bindVertexArray(FS);gl.drawArrays(gl.TRIANGLES,0,3)};
let acc=0,cnt=0,wait=30,ups=0,tried=null,lock=false,good=0,FR=0,PVP=null,stl=0;const LC=[0,0,0,0,0];
HOUSE.step=move;
HOUSE.frame=(dt,t)=>{HOUSE.T=T=t;move(dt);siptime();
  // keep it smooth: lower the picture size on slow devices
  if(HOUSE.auto!==false&&HOUSE.settled&&(wait=HOUSE.moved===HOUSE.room?wait-1:(HOUSE.moved=HOUSE.room,30))<0&&!(cnt>=39&&(path_.length||pf||HOUSE.push)&&acc/cnt<.07)){acc+=dt;if(++cnt>=40){const a=acc/cnt;acc=cnt=0;/* a smaller picture that brings no speed is only blur: put it back */if(tried&&HOUSE.q<tried.q&&a>tried.a*.93){HOUSE.q=tried.q;lock=true;buffers()}tried=null;const less=q=>{tried={a,q:HOUSE.q};HOUSE.q=q;buffers()};if(a>.030){good=0;wait=20;if(!HOUSE.lite){HOUSE.lite=true;buffers()}else if(a>.036&&HOUSE.q>.8&&!lock)less(Math.max(.8,HOUSE.q*.88));else if(a>.042&&HOUSE.wet)HOUSE.wet=false;else if(a>.046&&HOUSE.q>.7&&!lock)less(.7);else if(a>.05&&HOUSE.q>.6&&!lock)less(.6)}else if(a<.021&&HOUSE.q<1&&++good>4&&ups<4){good=0;ups++;HOUSE.q=Math.min(1,HOUSE.q*1.12);buffers()}try{localStorage.setItem('mq-pace',JSON.stringify({q:HOUSE.q,l:HOUSE.lite,w:HOUSE.wet,t:Date.now(),s:cv.width+'x'+cv.height}))}catch{}}}
  {const w=Math.abs(cam.z-9.6)<(cam.z>9.6?7.6:5.4)&&Math.abs(cam.x)<4.5||HOUSE.gateway?1:0;GD.open+=(w-GD.open)*(1-Math.exp(-dt*(w?1.7:1.3)));if(GD.open<.004)GD.open=0}for(const d of DOORS){const q=Math.hypot(cam.x-d.x,cam.z-d.z),w=(q<4.6||HOUSE.peek===d.r)?1:0;d.open+=(w-d.open)*(1-Math.exp(-dt*2.4));if(d.open<.004)d.open=0}
  const on=HOUSE.play?1:0;cur+=(on-cur)*(1-Math.exp(-dt*1.5));dimm+=((on?.022:1)-dimm)*(1-Math.exp(-dt*1.6));
  // the light of the film on the room follows slowly, so a cut to white does not flash, and a white scene is shown a little calmer
  {const k=1-Math.exp(-dt*3.2);for(let i=0;i<3;i++)SLS[i]+=(HOUSE.sl[i]-SLS[i])*k;const w=Math.min(1,(HOUSE.sl[0]+HOUSE.sl[1]+HOUSE.sl[2])/3);sgain+=((.90-.24*w)-sgain)*(1-Math.exp(-dt*5))}place(t,cur);fire();
  if(T-hotAt>5){const b=R[HOUSE.room],a=cam.a+Math.sin(T*.35)*.7,l=5;hotTo[0]=clamp(cam.x+Math.sin(a)*l*2,b[0],b[1]);hotTo[2]=clamp(cam.z-Math.cos(a)*l*2,HOUSE.room===4?FZ:b[2],b[3]);hotTo[1]=2.4+Math.sin(T*.5)*1.4}for(let i=0;i<3;i++)hot[i]+=(hotTo[i]-hot[i])*(1-Math.exp(-dt*5));hotk+=(1-hotk)*(1-Math.exp(-dt*2));
  if(HOUSE.room===3||HOUSE.room===0&&DOORS[2].open>.1){if(t-siteT>.09){siteT=t;for(let k=0;k<6;k++){siteI=(siteI+1)%6;const v=SITES[HOUSE.at('t',siteI)].tv;if(!v||v.readyState<2){paintSite(siteI);break}}}
    /* videos: at most two walls get a new picture per frame, and only the ones in view run */
    let n=0;for(let k=0;k<6&&n<2;k++){tvI=(tvI+1)%6;const v=SITES[HOUSE.at('t',tvI)].tv;if(!v)continue;const[x,z]=TVP[tvI],q=Math.atan2(x-cam.x,cam.z-z),df=Math.abs(mod(q-cam.a+PI,2*PI)-PI),on=HOUSE.room===3&&(df<1.15||Math.hypot(x-cam.x,z-cam.z)<3);if(on&&v.paused&&!v.asked){v.asked=1;v.play().catch(()=>{}).finally(()=>v.asked=0)}else if(!on&&!v.paused)v.pause();if(v.readyState>1&&!v.paused&&v.currentTime!==v.last&&t-(v.at||0)>.03){v.last=v.currentTime;v.at=t;paintSite(tvI);n++}}}
  const y=cam.y+(path_.length||HOUSE.push||pf?Math.sin(bob)*.022:0)+(HOUSE.live?0:Math.sin(t*.4)*.05),x=cam.x+(HOUSE.live?0:Math.sin(t*.13)*.8),sp=Math.sin(cam.p),cp=Math.cos(cam.p),A=cam.a-(HOUSE.live?0:Math.sin(t*.13)*.028),sa=Math.sin(A),ca=Math.cos(A);EY=[x+sa*SIPL,y-SIPL*.12,cam.z-ca*SIPL];RT=[ca,0,sa];UP=[-sa*sp,cp,ca*sp];const f=1/Math.tan(fov/2),PM=persp(f,W/H,.08,900),VM=viewM(RT,UP,[-sa*cp,-sp,ca*cp],EY),VP=mul(PM,VM),plane=cam.z>10?GY:0;FR=(FR+1)%32;const jx=(halt(FR+1,2)-.5)/B.w,jy=(halt(FR+1,3)-.5)/B.h;PM[8]=-2*jx;PM[9]=-2*jy;const JVP=mul(PM,VM);{const n=[x,y,cam.z,A,cam.p];let m=0;n.forEach((v,i)=>{m+=Math.abs(v-LC[i]);LC[i]=v});stl=m<2e-4?Math.min(1,stl+.12):0}
  ex+=(EXPO[HOUSE.room]*(HOUSE.room===2&&on?.95:1)-ex)*(1-Math.exp(-dt*1.6));
  if(HOUSE.room!==2&&HOUSE.wet&&!(HOUSE.lite&&HOUSE.room===4&&FR&1&&stl<1&&!O.rst)){gl.bindFramebuffer(gl.FRAMEBUFFER,B.mir.f);gl.viewport(0,0,B.mir.w,B.mir.h);scene(VP,HOUSE.room,true,plane,B.mir.h*f/2,B.mir.w,B.mir.h);bindT(3,B.mir.t);gl.generateMipmap(gl.TEXTURE_2D)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,B.main.f);gl.viewport(0,0,B.w,B.h);scene(JVP,HOUSE.room,false,plane,B.h*f/2,B.w,B.h);
  gl.disable(gl.DEPTH_TEST);if(B.ao){const[a,b]=B.ao;post(AO,B.dt,a.f,a.w,a.h,()=>{gl.uniform2f(AO.u.px,1/a.w,1/a.h);gl.uniform2f(AO.u.pr,W/H/f,1/f);gl.uniform1f(AO.u.near,.08);gl.uniform1f(AO.u.far,900);gl.uniform1f(AO.u.time,T%10)});post(AB,a.t,b.f,b.w,b.h,()=>gl.uniform2f(AB.u.px,1/b.w,1/b.h))}
  const hp=O.hs[O.i],hn=O.hs[O.i^=1];const SM=HOUSE.lite?TAAL:TAA;post(SM,B.main.t,hn.f,O.w,O.h,()=>{const q=SM.u;bindT(1,hp.t);bindT(2,B.ao?B.ao[1].t:TX.w);bindT(3,B.dt);gl.uniform1i(q.H,1);gl.uniform1i(q.A,2);gl.uniform1i(q.D,3);gl.uniformMatrix4fv(q.iVP,false,inv4(VP));gl.uniformMatrix4fv(q.pVP,false,PVP||VP);gl.uniform2f(q.jit,jx,jy);gl.uniform2f(q.rs,B.w,B.h);gl.uniform2f(q.ns,O.w,O.h);gl.uniform1f(q.rst,O.rst||!PVP?1:0);gl.uniform1f(q.aok,B.ao?.85:0);gl.uniform1f(q.ex,ex);gl.uniform1f(q.still,stl)});O.rst=0;PVP=VP;
  let s=hn;O.bl.forEach((b,i)=>{post(DOWN,s.t,b.f,b.w,b.h,()=>{gl.uniform2f(DOWN.u.px,(i||!O.lt?.5:1)/s.w,(i||!O.lt?.5:1)/s.h);gl.uniform1f(DOWN.u.th,i?0:1.5/ex)});s=b});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=6;i>0;i--){const a=O.bl[i],b=O.bl[i-1];post(UPS,a.t,b.f,b.w,b.h,()=>{gl.uniform2f(UPS.u.px,1/a.w,1/a.h);gl.uniform1f(UPS.u.k,i===6?.6:.85)})}gl.disable(gl.BLEND);
  post(FIN,hn.t,null,O.w,O.h,()=>{bindT(1,O.bl[0].t);gl.uniform1f(FIN.u.aok,HOUSE.lite?.3:.22);gl.uniform1i(FIN.u.B,1);gl.uniform1f(FIN.u.ex,ex);gl.uniform1f(FIN.u.time,T%10);gl.uniform1f(FIN.u.blm,.24);gl.uniform2f(FIN.u.res,O.w,O.h)})};

/* ---------- loading ---------- */
const NAMES=['trav','ath','sofa','pouf','tifb','porto','stone','silk','grass','coffer','chk','medal','wallf','wallu','plain','wood','carpet','runner','rug','pleat','lacq','door','ceil','col','lcol','bmar','wmar','lime','pave','hedge'];
const pics=new Map(),pic1=s=>{if(!pics.has(s))pics.set(s,img(s));return pics.get(s)};
const frames=k=>SEQ[k].map(s=>{const a=LIST[k][HOUSE.at(k,s)];return pic1(a.wall||a.src).then(m=>{if(m)tex(k+s,pow(m,512,512),false)})});
// walk into hall n: hang the next pictures, then stand at the door again
HOUSE.hang=async(k,n)=>{HOUSE.halls[k]=n;if(k==='t'){signs();SEQ.t.forEach(paintSite)}else{if(k==='f')signs();await Promise.all(frames(k))}};
HOUSE.jump=r=>{const t=[[0,5.4,0,.13],[-10.2,-4,-PI/2,.02],[10.6,-4,PI/2,.1],[0,-13.2,0,.06],[0,19,0,.16]][r];path_=[];end=null;seat=null;cam.x=t[0];cam.z=t[1];cam.y=1.65;cam.a=t[2];cam.p=t[3];setRoom();O.rst=1};
const fit=i=>tiny&&i?pow(i,i.width>>1,i.height>>1):i;
HOUSE.load=async()=>{let n=0;const jobs=[];const J=(p)=>{jobs.push(p.then(()=>HOUSE.onload(++n/jobs.length)))};
  for(const k of NAMES){J(img(`tex/${k}.webp`).then(i=>i&&tex(k,fit(i),true)));J(img(`tex/${k}_m.webp`).then(i=>{if(i){tex(k+'_m',fit(i),true);MAT[k]=TX[k+'_m']}}))}
  for(const k of['dome','lay','palm','leaf','box','trees','tifg'])J(img(`tex/${k}.webp`).then(i=>i&&tex(k,i,k==='lay')));
  J(img('light.webp').then(i=>i&&tex('light',tiny?pow(i,2048,1024):i,null)));J(Promise.all([fetch('palace.json').then(q=>q.json()),fetch('palace.txt').then(q=>q.text())]).then(([m,t])=>unpack(m,t)));
  [...frames('p'),...frames('f')].forEach(J);
  await Promise.all(jobs);signs();SEQ.t.forEach(paintSite);HOUSE.capture();if(!HOUSE.live){if(W<H){cam.p=-.03}else if(W>H*1.2)cam.a=-.15}for(const p of PK)if(p.k==='gate'&&p.room===4)p.t='Go inside';HOUSE.ready=true};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();HOUSE.lost=true});
}
