/* Zoey 방 그림: 로렌조의 침실. 방을 입체 모형(거리 함수)으로 만들어 난로 · 스탠드 · 달빛으로 비추고, 640×528 도트로 찍는다.
   단위는 미터. 벽 = z 0, 카메라 쪽 = +z. 2배 크기로 찍은 뒤 2×2 를 한 도트로 고르고(가장 많은 물건의 색), 물건 경계에 외곽선을 넣는다 */
import {canvas,kit,pixelate} from './paddock.js';
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
export const W=640,H=528,EYE=[0,1.55,7.5],PX=100,HORIZON=145;
export const project=(x,y,z)=>{const s=PX*EYE[2]/(EYE[2]-z);return[320+x*s,HORIZON+(EYE[1]-y)*s]};

/* ---------- 평평한 그림들: 창밖 · 그림 · 벽지 · 러그 (1024×1024 한 장) ---------- */
function atlas(){
  const c=canvas(1024,1024),g=c.getContext('2d'),k=kit(g),r=rng(23);
  // 창밖 (0,0,256,420)
  g.save();g.beginPath();g.rect(0,0,256,420);g.clip();k.v(0,0,256,420,'#141f48','#28407c','#5470b4','#a3aede');
  for(let i=0;i<120;i++)k.r(['#eef3ff','#a4b6ec'][i%2],r()*256,r()*200,1.6,1.6);k.glow('#fff3cf',186,74,80,.7);k.e('#fff8e2',186,74,21);k.e('#eadfc4',193,79,5);k.e('#eadfc4',180,66,3.4);k.e('#eadfc4',184,84,2.4);
  const hill=(q,y,a,f,o)=>{g.beginPath();g.moveTo(0,420);for(let x=0;x<=256;x+=3)g.lineTo(x,y+Math.sin(x*f+o)*a+Math.sin(x*f*2.3+o)*a*.4);g.lineTo(256,420);g.fillStyle=q;g.fill()};hill('#7488c4',236,14,.024,1);
  for(const[x,y,w]of[[-6,250,44],[42,232,36],[82,256,48],[134,236,40],[178,258,44],[220,242,46]]){k.r('#28315f',x,y,w,130);k.p('#1f274e',x-5,y+2,x+w/2,y-26,x+w+5,y+2);k.l('#f4f8ff',6,x-5,y+1,x+w/2,y-26,x+w+5,y+1);for(let v=y+14;v<y+90;v+=20)for(let u=x+7;u<x+w-8;u+=13)if(r()>.35){k.glow('#ffcf70',u+3,v+4,10,.5);k.r('#ffdc86',u,v,6,9);k.r('#7a4a3a',u+2.6,v,1,9)}}
  k.r('#28315f',55,196,9,24);k.r('#f4f8ff',53,193,13,5);hill('#c6d5f6',336,10,.03,2.4);hill('#eef4ff',372,8,.022,.4);
  const fir=(x,y,h)=>{for(let i=0;i<5;i++){const w=h*(.13+i*.085),Y=y-h+i*h*.19;k.p('#20405a',x,Y,x+w,Y+h*.28,x-w,Y+h*.28);k.p('#f4f9ff',x,Y,x+w*.7,Y+h*.2,x+w*.25,Y+h*.14,x-w*.15,Y+h*.2,x-w*.65,Y+h*.18)}k.r('#2a2434',x-2,y-h*.06,4,h*.1)};fir(24,376,92);fir(60,392,66);fir(228,384,110);fir(196,398,62);
  for(let i=0;i<70;i++)k.e('rgba(255,255,255,.85)',r()*256,r()*400,1.2+r()*1.6);g.restore();
  // 풍경화 (256,0,320,170)
  g.save();g.translate(256,0);g.beginPath();g.rect(0,0,320,170);g.clip();k.v(0,0,320,170,'#46559a','#8f86bc','#f0b49c','#f6d8b0');k.glow('#fff0c8',250,84,60,.8);k.e('#fff4d6',250,84,13);k.p('#8f9ccc',0,104,50,54,96,96,150,44,214,104,270,70,320,100,320,170,0,170);k.p('#f4f8ff',32,72,50,54,70,72,58,68,48,78);k.p('#f4f8ff',126,66,150,44,176,68,158,62,146,74);k.p('#e8effc',0,124,90,108,180,122,320,112,320,170,0,170);for(const[x,h]of[[22,54],[44,40],[272,58],[298,44],[250,34]])for(let i=0;i<4;i++)k.p('#2c4a5e',x,134-h+i*h*.2,x+7+i*3,134-h*.6+i*h*.2,x-7-i*3,134-h*.6+i*h*.2);k.r('#70382f',142,108,38,24);k.p('#fff',134,110,161,88,188,110);k.r('#ffd27a',152,114,9,10);k.p('#c6d4ee',150,132,172,132,196,170,130,170);g.restore();
  // 초상화 (576,0,150,190)
  g.save();g.translate(576,0);g.beginPath();g.rect(0,0,150,190);g.clip();k.v(0,0,150,190,'#54403a','#7a5642','#3a2a2a');k.glow('#c08a5a',50,60,80,.5);k.p('#1c1a2a',4,190,14,138,50,118,100,118,136,138,146,190);k.p('#2e2b42',14,138,50,118,62,150,40,190,8,190);k.p('#f2ebe0',58,116,92,116,75,166);k.p('#8a2a3c',69,124,81,124,84,160,75,172,66,160);k.p('#d8aa8a',62,96,88,96,90,120,75,130,60,120);k.e('#eac4a2',75,74,25,33);k.p('#c89878',75,60,81,84,74,87);k.p('#d8a884',88,56,100,70,96,96,82,106);k.p('#a09ca6',48,72,46,44,60,30,92,30,104,46,102,72,96,56,72,48,54,56);k.p('#c8c4cc',52,50,62,34,84,33,66,44);k.l('#3a2a30',2.4,60,68,70,66);k.l('#3a2a30',2.4,82,66,92,68);k.e('#2a2434',66,73,2.6);k.e('#2a2434',86,73,2.6);k.l('#9a5a50',2,68,95,84,95);g.restore();
  // 벽지 한 칸 (0,512,128,160)
  g.save();g.translate(0,512);k.r('#3b5f86',0,0,128,160);for(let x=0;x<128;x+=32){k.r('#406690',x,0,15,160);k.r('#355679',x+15,0,1.5,160);k.r('#355679',x+31,0,1.5,160)}
  const dam=(x,y)=>{const a='#6490b2',b='#2c4a70',h='#8db4cc';for(const[q,o]of[[b,1.6],[a,0]]){k.e(q,x+o,y+o,7,17);for(const d of[-1,1]){k.l(q,4,x+d*3+o,y+20+o,x+d*17+o,y+13+o,x+d*23+o,y-2+o,x+d*17+o,y-11+o);k.e(q,x+d*15+o,y-12+o,4.6);k.l(q,3.4,x+d*4+o,y-14+o,x+d*12+o,y-27+o);k.e(q,x+d*12+o,y-29+o,3.6);k.l(q,3,x+d*4+o,y+22+o,x+d*13+o,y+31+o);k.e(q,x+d*14+o,y+31+o,3)}k.e(q,x+o,y-27+o,4,8);k.e(q,x+o,y+31+o,3.4,7)}k.e('#3b5f86',x,y+2,3.2,9);k.e(h,x-2,y-7,1.4,4.4);k.e(h,x-1,y-29,1.2,3)};
  dam(64,42);for(const x of[0,128])dam(x,122);g.restore();
  // 러그 (0,700,512,300)
  g.save();g.translate(0,700);g.beginPath();g.rect(0,0,512,300);g.clip();k.r('#22345e',0,0,512,300);k.r('#e0b060',8,8,496,284);k.r('#22345e',12,12,488,276);for(let x=28;x<500;x+=24)for(const y of[28,272]){k.p('#c04a5c',x-10,y,x,y-9,x+10,y,x,y+9);k.p('#f4d49c',x-4,y,x,y-4,x+4,y,x,y+4)}for(let y=52;y<256;y+=22)for(const x of[28,484]){k.p('#c04a5c',x-9,y,x,y-9,x+9,y,x,y+9);k.p('#f4d49c',x-4,y,x,y-4,x+4,y,x,y+4)}k.r('#e0b060',44,44,424,212);k.r('#8c2440',49,49,414,202);
  for(let y=62,j=0;y<244;y+=20,j++)for(let x=66+(j%2)*18;x<452;x+=36){k.l('#5a8a74',2,x-9,y+4,x,y,x+9,y+4);k.e('#d86a74',x,y,4.4);k.e('#ffd8a0',x,y,1.8)}
  const med=(q,a,b)=>{g.fillStyle=q;g.beginPath();for(let i=0;i<=96;i++){const t=i/96*6.2832,m=1+.08*Math.cos(t*12);g.lineTo(256+Math.cos(t)*a*m,150+Math.sin(t)*b*m)}g.fill()};med('#e0b060',118,74);med('#22345e',113,70);med('#e0b060',82,50);med('#b03a54',78,47);med('#f0d8a4',38,23);med('#22345e',33,19);med('#e0b060',12,7);for(let i=0;i<16;i++){const t=i*.3927;k.e('#e08a80',256+Math.cos(t)*97,150+Math.sin(t)*60,5,4)}
  for(const[x,y,a,b]of[[49,49,1,1],[463,49,-1,1],[49,251,1,-1],[463,251,-1,-1]]){k.p('#22345e',x,y,x+a*74,y,x+a*52,y+b*18,x+a*26,y+b*26,x+a*16,y+b*50,x,y+b*66);k.l('#e0b060',3,x+a*74,y,x+a*52,y+b*18,x+a*26,y+b*26,x+a*16,y+b*50,x,y+b*66);k.e('#d86a74',x+a*20,y+b*15,7)}g.restore();
  return c}

export const FS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)out vec4 oC;layout(location=1)out vec4 oN;
uniform sampler2D T;uniform float SS;
#define PI 3.14159265
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n2(p)*.5+n2(p*2.03+7.)*.28+n2(p*4.1+3.)*.15;}
float rid(vec2 p){float a=1.-abs(2.*n2(p)-1.),b=1.-abs(2.*n2(p*1.9+5.)-1.);return a*a*.65+b*b*.35;}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float bx(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float rb(vec3 p,vec3 b,float r){return bx(p,b-r)-r;}
float cy(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cz(vec3 p,float r,float h){return cy(p.xzy,r,h);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float tor(vec3 p,float a,float b){return length(vec2(length(p.xz)-a,p.y))-b;}
float torz(vec3 p,float a,float b){return length(vec2(length(p.xy)-a,p.z))-b;}
float cone(vec3 p,float r0,float r1,float h){float t=clamp(p.y/h,0.,1.);return max((length(p.xz)-mix(r0,r1,t))*.93,max(-p.y,p.y-h));}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smx(float a,float b,float k){return -smn(-a,-b,k);}
// 단추 누빔: 마름모마다 볼록
float tuft(vec2 p){float u=fract(p.x+p.y),v=fract(p.x-p.y);return pow(max(0.,sin(PI*u)*sin(PI*v)),.45);}
float but(vec2 p){vec2 q=vec2(p.x+p.y,p.x-p.y);q=abs(fract(q+.5)-.5);return length(q);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 A(vec2 a,float d,float i){return d<a.x?vec2(d,i):a;}
// 폭신한 베개: 귀퉁이는 얇고 가운데가 부푼다
float pil(vec3 p,vec3 b,float s){vec2 u=clamp(p.xy/b.xy,-1.,1.);float f=(1.-pow(abs(u.x),2.6))*(1.-pow(abs(u.y),2.6));float t=b.z*(.16+.84*pow(max(f,0.),.42));vec2 e=b.xy*(1.-.07*(1.-u.yx*u.yx));vec2 q=abs(p.xy)-e+.03;
  float w=.016*rid(p.xy*7.+s)*smoothstep(0.,.5,f)+.012*rid(vec2(atan(p.y,p.x)*3.,length(p.xy)*4.)+s);float d=max(length(max(q,0.))+min(max(q.x,q.y),0.)-.03,abs(p.z)-t+w);return d*.62;}
const vec3 SO=vec3(-1.78,0.,1.0),BE=vec3(2.52,0.,.34);const float BA=.27;
vec3 toBed(vec3 p){p-=BE;p.xz=R(BA)*p.xz;return p;}

float sofa(vec3 q,out float ma){
  float m=1e3;ma=7.;
  m=rb(q-vec3(0,.25,.02),vec3(.80,.13,.37),.03);
  float bh=.90+.055*cos(clamp(q.x/.8,-1.,1.)*PI)+.01;
  vec3 b=q-vec3(0,.56,-.30);b.yz=R(-.12)*b.yz;
  float tf=tuft(vec2(b.x/.235,(b.y+.02)/.30));
  float bk=smx(rb(b,vec3(.80,.40,.10),.07),q.y-bh,.06);bk-=.034*tf*smoothstep(.40,.52,q.y)*step(0.,b.z);m=min(m,bk*.8);
  float roll=length(vec2(q.y-bh+.01,q.z+.375))-.062;roll=max(roll,abs(q.x)-.80);m=smn(m,roll*.8,.03);
  vec3 c=vec3(abs(q.x)-.365,q.y-.445,q.z-.06);float cu=rb(c,vec3(.35,.085,.335),.06)-.012*(1.-smoothstep(0.,.35,length(c.xz)))+.010*rid(q.xz*5.);m=min(m,cu*.85);
  vec3 a=vec3(abs(q.x)-.86,q.y,q.z-.03);float ar=rb(a-vec3(0,.32,0),vec3(.085,.30,.385),.04);float ro=cz(a-vec3(.02,.63,0),.125,.39)-.012;ar=smn(ar,ro,.05);
  float fr=length(a.xy-vec2(.02,.63));if(a.z>.36&&fr<.125)ar+=.007*sin(fr*95.);m=min(m,ar*.8);
  return m;}
float duvet(vec3 q){
  float y=q.y;vec3 c=q-vec3(0,.37,1.10);
  float side=smoothstep(.52,.30,y);
  float per=q.z*1.+q.x*1.;
  float fold=side*(.030*sin(per*21.+3.*n2(vec2(per*3.,2.)))+.018*sin(per*43.+1.));
  float d=rb(c,vec3(.80,.24,.96),.12)+fold;
  float top=smoothstep(.50,.58,y);
  float qx=tuft(vec2(q.x/.40,q.z/.40));
  d-=top*(.030*qx-.034*rid(vec2(q.x*2.3+q.z*.7,q.z*1.7)+4.)-.012*rid(vec2(q.x*6.,q.z*5.)));
  return d*.6;}
float headH(float x){float u=clamp(abs(x)/.80,0.,1.);return 1.02+.42*pow(cos(u*PI*.5),1.35)+.03*smoothstep(.8,1.,u);}
vec2 bed(vec3 q){
  vec2 r=vec2(1e3,0);
  float hh=headH(q.x);float o=max(q.y-hh,abs(q.x)-.80);float hb=max(o*.75,abs(q.z+.02)-.055)-.012;r=A(r,hb,24.);
  float in_=max(q.y-hh+.095,abs(q.x)-.70);float tf=tuft(vec2(q.x/.26,q.y/.26));float v=max(in_*.75,abs(q.z-.035)-.022-.040*tf);r=A(r,v*.7,25.);
  float rim=length(vec2(max(abs(o+.05)-.012,0.),q.z-.045))-.022;if(q.y>.5)r=A(r,rim*.7,24.);
  vec3 p=vec3(abs(q.x)-.83,q.y,q.z);r=A(r,cy(p-vec3(0,.55,0),.045,.55),24.);r=A(r,tor(p-vec3(0,.95,0),.045,.018),23.);r=A(r,length(p-vec3(0,1.17,0))-.066,23.);r=A(r,ell(q-vec3(0,1.40,.045),vec3(.085,.05,.03)),23.);
  r=A(r,rb(q-vec3(0,.22,1.05),vec3(.77,.10,.98),.02),24.);
  float d=duvet(q);r=A(r,d,26.);
  // 접어 넘긴 시트
  float sh=max(d-.030+.010*sin(q.x*16.+3.*n2(q.xz*4.)),abs(q.z-.62-.03*sin(q.x*5.))-.13);r=A(r,sh*.8,28.);
  // 체크 담요: 이불 모양을 그대로 덮고 가장자리는 삐뚤게
  float e=1.36+.05*sin(q.x*3.1+1.)+.02*sin(q.x*9.);float pl=smx(d-.032-.012*rid(q.xz*3.5+9.),e-q.z,.03);r=A(r,pl*.8,27.);
  vec3 a=q-vec3(-.38,.80,.24);a.yz=R(.62)*a.yz;a.xy=R(.05)*a.xy;r=A(r,pil(a,vec3(.37,.25,.15),1.),28.);
  a=q-vec3(.40,.81,.23);a.yz=R(.58)*a.yz;a.xy=R(-.06)*a.xy;r=A(r,pil(a,vec3(.37,.25,.15),5.),28.);
  a=q-vec3(-.20,.80,.43);a.yz=R(.72)*a.yz;a.xy=R(-.16)*a.xy;r=A(r,pil(a,vec3(.24,.19,.12),9.),29.);
  a=q-vec3(.30,.79,.44);a.yz=R(.70)*a.yz;a.xy=R(.2)*a.xy;r=A(r,pil(a,vec3(.22,.18,.11),12.),30.);
  // 쟁반과 케이크
  vec3 k=q-vec3(-.34,.665,1.06);if(length(k)<.45){r=A(r,cy(k,.185,.008)-.006,23.);r=A(r,cy(k-vec3(0,.022,0),.145,.006)-.004,32.);
    float w=.007*sin(atan(k.z,k.x)*16.);r=A(r,cy(k-vec3(0,.085,0),.112,.052)-.008,31.);r=A(r,(length(vec2(length(k.xz)-.112,k.y-.137+w))-.020)*.8,33.);r=A(r,(length(vec2(length(k.xz)-.118,k.y-.036-w*.6))-.016)*.8,33.);
    float an=atan(k.z,k.x),s=PI/4.,ai=(floor(an/s)+.5)*s;vec3 ch=vec3(cos(ai)*.072,.165,sin(ai)*.072);r=A(r,length(k-ch)-.021,34.);r=A(r,cy(k-vec3(0,.205,0),.009,.062),35.);}else r=A(r,length(k)-.32,31.);
  return r;}
float arch2(vec2 p,float w,float y0,float y1){return max(p.y>y1?length(p-vec2(0,y1))-w:abs(p.x)-w,y0-p.y);}
vec2 fire(vec3 p){
  vec2 r=vec2(1e3,0);
  float op=max(arch2(p.xy,.56,.05,.42)*1.,-1e3);op=max(abs(p.x)-.60,max(.0-p.y,p.y-.60-.17*sqrt(max(0.,1.-pow(p.x/.62,2.)))));
  float body=bx(p-vec3(0,.56,.15),vec3(1.05,.56,.17));body=max(body,-op*.8);r=A(r,body,13.);
  float mo=max(abs(op-.035)-.030,abs(p.z-.33)-.025)-.008;r=A(r,mo*.7,13.);
  vec3 c=vec3(abs(p.x)-.84,p.y,p.z);float fl=.012*pow(abs(cos(c.x*PI/.062)),.6)*step(abs(c.x),.125)*smoothstep(.22,.24,p.y)*smoothstep(.90,.88,p.y);
  r=A(r,(bx(c-vec3(0,.55,.34),vec3(.145,.36,.045))+fl)*.8,13.);r=A(r,rb(c-vec3(0,.125,.35),vec3(.185,.085,.075),.012),13.);r=A(r,rb(c-vec3(0,.97,.35),vec3(.185,.055,.075),.012),13.);r=A(r,torz(c-vec3(0,.97,.425),.030,.009),13.);
  // 가운데 장식: 꽃줄기
  vec2 u=vec2(abs(p.x),p.y-.93);float vi=length(vec2(u.y-.028*sin(u.x*17.),p.z-.325))-.011;vi=max(vi,u.x-.56);r=A(r,vi*.7,13.);r=A(r,ell(p-vec3(0,.93,.33),vec3(.11,.065,.03)),13.);
  float mt=rb(p-vec3(0,1.165,.21),vec3(1.24,.035,.30),.012);mt=min(mt,rb(p-vec3(0,1.105,.20),vec3(1.17,.030,.26),.02));mt=min(mt,bx(p-vec3(0,1.062,.19),vec3(1.11,.018,.22)));r=A(r,mt,13.);
  float dn=max(bx(vec3(mod(p.x+.03,.06)-.03,p.y-1.062,p.z-.415),vec3(.018,.016,.02)),abs(p.x)-1.09);r=A(r,dn,13.);
  r=A(r,rb(p-vec3(0,.03,.38),vec3(1.24,.035,.42),.015),13.);
  r=A(r,cap(p,vec3(-.34,.16,.12),vec3(.30,.17,.16),.062)+.008*sin(p.x*40.+p.y*60.),15.);r=A(r,cap(p,vec3(-.26,.15,.26),vec3(.36,.14,.05),.052)+.008*sin(p.x*47.),15.);r=A(r,cap(p,vec3(-.16,.27,.12),vec3(.24,.24,.20),.050)+.006*sin(p.x*52.),15.);
  vec3 g=vec3(abs(p.x)-.40,p.y-.16,p.z-.30);r=A(r,cy(g,.014,.11),36.);r=A(r,length(g-vec3(0,.13,0))-.030,23.);r=A(r,cap(p,vec3(-.42,.10,.30),vec3(.42,.10,.30),.010),36.);
  return r;}
vec2 mantel(vec3 p){
  vec2 r=vec2(1e3,0);
  // 은빛 성배
  vec3 q=p-vec3(-.96,1.205,.26);float l=length(q.xz);if(length(q-vec3(0,.2,0))<.45){
    float ft=max(l-.082*exp(-q.y*26.)-.013-.012*exp(-pow((q.y-.10)*42.,2.)),max(-q.y,q.y-.17));r=A(r,ft*.6,18.);
    float an=atan(q.z,q.x);float ve=.004*sin(an*7.+q.y*50.)*sin(q.y*70.);float ou=ell(q-vec3(0,.34,0),vec3(.122,.19,.122));float bo=max(max(ou,-(ou+.014)),q.y-.36)-.003;r=A(r,(bo+ve)*.6,18.);r=A(r,tor(q-vec3(0,.36,0),.119,.008),18.);r=A(r,cy(q-vec3(0,.335,0),.112,.003),37.);}else r=A(r,length(q-vec3(0,.2,0))-.3,18.);
  // 회중시계
  q=p-vec3(.86,1.205,.26);if(length(q-vec3(0,.15,0))<.4){r=A(r,rb(q-vec3(0,.022,0),vec3(.10,.022,.06),.01),24.);r=A(r,rb(q-vec3(0,.055,-.02),vec3(.055,.03,.03),.01),24.);vec3 f=q-vec3(0,.165,.01);f.yz=R(-.12)*f.yz;r=A(r,cz(f,.105,.018)-.006,23.);r=A(r,torz(f-vec3(0,0,.022),.105,.013),23.);r=A(r,cz(f-vec3(0,0,.022),.094,.003),19.);r=A(r,cy(f-vec3(0,.13,0),.014,.018),23.);r=A(r,torz(f-vec3(0,.172,0),.024,.006),23.);}else r=A(r,length(q-vec3(0,.15,0))-.27,23.);
  // 촛대
  for(int i=0;i<2;i++){float x=i==0?1.03:1.15,h=i==0?.17:.11;q=p-vec3(x,1.205,.24);if(length(q-vec3(0,.15,0))>.32){r=A(r,length(q-vec3(0,.15,0))-.22,23.);continue;}l=length(q.xz);r=A(r,max(l-.042*exp(-q.y*40.)-.010-.010*exp(-pow((q.y-.05)*70.,2.)),max(-q.y,q.y-.09))*.6,23.);r=A(r,cy(q-vec3(0,.09,0),.030,.004)-.003,23.);r=A(r,cy(q-vec3(0,.09+h*.5,0),.017,h*.5)-.002,38.);r=A(r,cap(q,vec3(0,.09+h,0),vec3(0,.105+h,0),.003),36.);}
  return r;}
vec2 mirror(vec3 p){
  vec2 r=vec2(1e3,0);float a=arch2(p.xy,.70,1.33,1.98);if(a>.3||p.z>.4)return vec2(max(a-.2,p.z-.3),16.);
  r=A(r,max(a,abs(p.z-.02)-.012),17.);
  float s=p.y>1.98?atan(p.x,p.y-1.98)*.70:p.y;float bd=.007*sin(s*95.);
  r=A(r,(length(vec2(a-.012,(p.z-.03)*1.1))-.040)*.8,16.);r=A(r,(length(vec2(a+.040,p.z-.045))-.014-bd)*.7,16.);r=A(r,(length(vec2(a-.062,p.z-.02))-.018)*.8,16.);
  // 꼭대기 조가비와 덩굴
  vec3 q=p-vec3(0,2.735,.05);float an=atan(q.x,q.y+.05);float sh=ell(q,vec3(.13,.085,.035))+.008*cos(an*14.);r=A(r,sh*.6,16.);vec2 u=vec2(abs(q.x)-.21,q.y+.025);r=A(r,torz(vec3(u,q.z+.01),.055,.016),16.);u=vec2(abs(q.x)-.33,q.y+.075);r=A(r,torz(vec3(u,q.z+.01),.036,.013),16.);
  return r;}
vec2 window_(vec3 p){
  vec2 r=vec2(1e3,0);vec3 q=p-vec3(-1.72,1.74,0);
  float o=max(abs(q.x)-.60,abs(q.y)-.98);r=A(r,max(abs(o-.045)-.045,abs(p.z-.01)-.04)-.008,39.);r=A(r,rb(q-vec3(0,-1.02,.07),vec3(.72,.03,.13),.012),39.);
  float mu=min(abs(q.x)-.022,min(abs(q.y-.32),abs(q.y+.33))-.020);r=A(r,max(max(mu,o),abs(p.z+.05)-.025)-.005,39.);
  r=A(r,max(o-.02,abs(p.z+.13)-.01),3.);
  // 창턱과 창살에 쌓인 눈
  float sn=max(p.z-.0,max(o,q.y+.98-.05-.045*n2(vec2(q.x*7.,1.))));sn=min(sn,max(max(abs(p.z+.04)-.03,o),max(-(q.y-.33),q.y-.345-.03*n2(vec2(q.x*9.,3.)))));sn=min(sn,max(max(abs(p.z+.04)-.03,o),max(-(q.y+.32),q.y+.305-.03*n2(vec2(q.x*9.,8.)))));r=A(r,sn*.7,40.);
  // 벨벳 커튼
  float sd=sign(q.x),x=abs(q.x);float t=smoothstep(1.0,.0,abs(p.y-1.18)/.75);t=t*t;float w=mix(.205,.085,t),cx=mix(.70,.80,t);float u=(x-cx)/w;float z=.10+.032*sin(u*11.+sd)+.014*sin(u*23.+p.y*2.);float cu=max((abs(p.z-z)-.018)*.45,(x-cx>0.?x-cx-w:cx-x-w)*.8);cu=max(cu,max(.10-p.y,p.y-2.72));r=A(r,cu,4.);
  if(abs(p.y-1.18)<.2)r=A(r,(max(length(vec2(abs(p.y-1.18-.05*(x-.8)*4.)-.0,max(abs(p.z-.10)-.05,0.)))-.026,abs(x-.80)-.10))*.7,23.);
  float vb=2.50-.10*abs(sin((q.x+.95)*PI/.6333))+.0;float vz=.17+.022*sin(q.x*42.+(p.y-2.5)*(3.*sin(q.x*5.)));float va=max((abs(p.z-vz)-.018)*.5,max((vb-p.y)*.7,max(p.y-2.78,abs(q.x)-.95)));r=A(r,va,4.);r=A(r,max(length(vec2(p.y-vb+.005,p.z-vz))-.016,abs(q.x)-.95)*.5,23.);
  r=A(r,cap(p,vec3(-2.72,2.79,.17),vec3(-.72,2.79,.17),.028),23.);r=A(r,length(vec3(abs(q.x)-1.02,p.y-2.79,p.z-.17))-.050,23.);
  return r;}
vec2 shelf(vec3 p){
  vec2 r=vec2(1e3,0);vec3 q=p-vec3(-2.86,0,.17);
  float b=bx(q-vec3(0,1.18,0),vec3(.42,1.18,.17));float cell=mod(q.y-.12,.372)-.186;float ho=max(max(abs(q.x)-.375,abs(cell)-.168),-q.z-.13);ho=max(ho,max(.12-q.y,q.y-2.34));r=A(r,max(b,-ho),5.);r=A(r,rb(q-vec3(0,2.385,.02),vec3(.46,.035,.20),.015),5.);r=A(r,rb(q-vec3(0,.05,.02),vec3(.45,.05,.19),.015),5.);
  float row=floor((q.y-.12)/.372);if(row>=0.&&row<6.){float fy=q.y-.12-row*.372-.018;float i0=floor(q.x/.052);for(float k=-1.;k<2.;k++){float i=i0+k;float h=h2(vec2(i,row+3.));float hh=.20+.10*h,cx=(i+.5)*.052;if(abs(cx)>.35)continue;if(h2(vec2(i*1.7,row))<.09)continue;vec3 e=vec3(q.x-cx,fy-hh*.5,q.z-.0-.03*h1(i+row*9.));e.xy=R(h2(vec2(i,row*5.))>.88?.13:0.)*e.xy;r=A(r,rb(e,vec3(.0235,hh*.5,.10),.006),6.);}}
  return r;}
vec2 small(vec3 p){
  vec2 r=vec2(1e3,0);vec3 q;float l;
  // 낮은 탁자와 에스프레소
  q=p-vec3(-.86,0,1.72);if(length(q-vec3(0,.35,0))<.75){l=length(q.xz);r=A(r,cy(q-vec3(0,.455,0),.33,.014)-.010,24.);r=A(r,tor(q-vec3(0,.425,0),.30,.016),24.);float st=max(l-.032-.030*exp(-pow((q.y-.22)*13.,2.))-.018*exp(-pow((q.y-.34)*30.,2.)),max(.05-q.y,q.y-.43));r=A(r,st*.7,24.);float an=atan(q.z,q.x)+.5,s=2.*PI/3.;an=mod(an+s*.5,s)-s*.5;vec3 f=vec3(cos(an)*l,q.y,sin(an)*l);r=A(r,cap(f,vec3(.0,.13,0),vec3(.22,.03,0),.022),24.);
    float dl=l-.215-.012*cos(atan(q.z,q.x)*18.);r=A(r,max(dl,abs(q.y-.482)-.002),41.);
    vec3 c=q-vec3(-.05,.485,.03);l=length(c.xz);r=A(r,max(l-.095,abs(c.y-.006-.05*l*l*4.)-.004)*.8,42.);float ou=l-.036-.030*smoothstep(.0,.075,c.y);r=A(r,max(max(ou,-(ou+.008)),max(.012-c.y,c.y-.095))*.8,42.);r=A(r,cy(c-vec3(0,.076,0),.056,.002),43.);r=A(r,torz(c-vec3(.078,.055,0),.024,.007),42.);
    vec3 e=q-vec3(.13,.488,-.04);e.xz=R(.5)*e.xz;r=A(r,bx(e,vec3(.085,.003,.055)),44.);r=A(r,cy(e-vec3(0,.004,0),.013,.003),29.);}else r=A(r,length(q-vec3(0,.35,0))-.6,24.);
  // 협탁과 스탠드
  q=p-vec3(1.45,0,.26);if(length((q-vec3(0,.6,0))*vec3(1.6,1.,1.6))<.95){r=A(r,rb(q-vec3(0,.34,0),vec3(.215,.25,.17),.01),24.);r=A(r,rb(q-vec3(0,.605,.01),vec3(.25,.018,.20),.012),24.);r=A(r,rb(q-vec3(0,.075,.01),vec3(.235,.022,.19),.01),24.);for(int i=0;i<2;i++){vec3 d=q-vec3(0,.225+float(i)*.215,.175);r=A(r,rb(d,vec3(.175,.088,.012),.008),45.);r=A(r,length(d-vec3(0,0,.026))-.017,23.);}vec3 g=vec3(abs(q.x)-.19,q.y-.03,abs(q.z)-.14);r=A(r,cy(g,.018,.03),24.);
    q-=vec3(-.02,.62,0);l=length(q.xz);r=A(r,max(l-.085*exp(-q.y*30.)-.012-.040*exp(-pow((q.y-.12)*19.,2.))-.014*exp(-pow((q.y-.21)*60.,2.)),max(-q.y,q.y-.30))*.6,46.);
    float an=atan(q.z,q.x);vec3 s=q-vec3(0,.27,0);r=A(r,abs(cone(s,.215,.105,.27)+.004*sin(an*26.))-.004,22.);r=A(r,tor(s,.215,.010),4.);r=A(r,tor(s-vec3(0,.27,0),.105,.009),4.);
    vec3 b=q-vec3(.16,.012,.06);b.xz=R(.3)*b.xz;r=A(r,rb(b,vec3(.07,.014,.10),.004),30.);b=q-vec3(.165,.040,.06);b.xz=R(-.1)*b.xz;r=A(r,rb(b,vec3(.062,.013,.09),.004),29.);}else r=A(r,(length((q-vec3(0,.6,0))*vec3(1.6,1.,1.6))-.85)*.6,24.);
  // 벽 등
  q=vec3(abs(p.x)-.93,p.y-1.93,p.z-.12);if(length(q)<.4){r=A(r,ell(q-vec3(0,-.17,-.10),vec3(.045,.075,.025)),23.);r=A(r,cap(q,vec3(0,-.17,-.09),vec3(0,-.13,.02),.010),23.);r=A(r,cap(q,vec3(0,-.13,.02),vec3(0,-.03,.0),.012),23.);r=A(r,abs(cone(q-vec3(0,-.05,0),.088,.052,.15))-.003,47.);r=A(r,tor(q-vec3(0,-.05,0),.088,.006),23.);}else r=A(r,length(q)-.3,23.);
  // 그림 둘
  for(int i=0;i<2;i++){vec3 c=i==0?vec3(1.47,2.07,.02):vec3(2.42,2.16,.02);vec2 h=i==0?vec2(.20,.255):vec2(.44,.235);q=p-c;vec2 d=abs(q.xy)-h;float e=max(d.x,d.y);r=A(r,max(e,abs(q.z)-.01),33.+15.);float bd=.005*sin((q.x+q.y)*110.);r=A(r,(length(vec2(e-.028,q.z-.01))-.034-bd)*.75,16.);r=A(r,(length(vec2(e-.004,q.z-.015))-.010)*.8,16.);}
  return r;}
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0);
  // 벽 (창과 난로 구멍)
  float wh=max(abs(p.x+1.72)-.62,abs(p.y-1.74)-1.);float fh=max(abs(p.x)-.59,p.y-.80);
  float wa=max(p.z,-wh);wa=max(wa,-fh);r=A(r,wa,fh<.05?14.:1.);r=A(r,p.z+.26,fh<.1?14.:1.);
  if(p.z<.2){ // 허리 벽판 · 몰딩
    float w=max(abs(p.z-.0)-.030,p.y-.70);float px=mod(p.x+.31,.62)-.31;float in_=max(abs(px)-.24,abs(p.y-.40)-.19);w=max(w,-max(in_,-(p.z-.012)));w=min(w,max(max(abs(in_-.012)-.012,abs(p.z-.03)-.014),p.y-.7));w=min(w,max(max(in_+.045,abs(p.z-.0)-.034),-1e3));w=min(w,rb(vec3(0,p.y-.715,p.z-.02),vec3(9.,.022,.045),.012));w=min(w,rb(vec3(0,p.y-.07,p.z-.01),vec3(9.,.075,.045),.012));w=max(w,-max(fh,-.5));w=max(w,-wh);r=A(r,w,49.);
    float cr=min(rb(vec3(0,p.y-2.97,p.z-.05),vec3(9.,.06,.09),.03),rb(vec3(0,p.y-2.885,p.z-.02),vec3(9.,.03,.04),.015));r=A(r,cr,39.);}else r=A(r,p.z-.15,1.);
  r=A(r,p.y,2.);
  // 러그
  vec3 q=p-vec3(.0,.0,1.98);float ru=rb(q,vec3(1.42,.016,.86),.012)+.004*n2(p.xz*9.);r=A(r,ru,50.);
  float d;
  d=bx(p-vec3(-1.72,1.4,.1),vec3(1.15,1.5,.25));r=d>.25?A(r,d,4.):U(r,window_(p));
  d=bx(p-vec3(-2.86,1.2,.17),vec3(.5,1.25,.25));r=d>.25?A(r,d,5.):U(r,shelf(p));
  d=bx(p-vec3(0,.6,.3),vec3(1.28,.64,.56));r=d>.25?A(r,d,13.):U(r,fire(p));
  d=bx(p-vec3(0,1.45,.26),vec3(1.22,.36,.16));r=d>.25?A(r,d,18.):U(r,mantel(p));
  d=bx(p-vec3(0,2.05,.05),vec3(.8,.82,.1));r=d>.25?A(r,d,16.):U(r,mirror(p));
  r=U(r,small(p));
  d=bx(p-SO-vec3(0,.5,0),vec3(1.05,.55,.55));if(d>.25)r=A(r,d,7.);else{q=p-SO;float ma,s=sofa(q,ma);r=A(r,s,7.);
    vec3 a=vec3(abs(q.x)-.86,q.y-.05,q.z-.32);r=A(r,cy(a,.032-.12*(.05-a.y)*.5,.075),24.);r=A(r,max(abs(q.y-.145)-.010,max(abs(q.x)-.77,abs(q.z-.385)-.010))-.004,23.);
    float th=max(s-.020-.010*rid(q.xy*6.),max(abs(q.x-.40-.03*sin(q.y*7.))-.165,.40-q.y+.0*q.z));th=max(th,-.32-q.z);r=A(r,th*.8,10.);
    vec3 c=q-vec3(-.42,.70,-.06);c.yz=R(.32)*c.yz;c.xy=R(.30)*c.xy;r=A(r,pil(c,vec3(.21,.21,.11),3.),9.);
    c=q-vec3(.02,.535,.20);c.xz=R(.7)*c.xz;r=A(r,rb(c,vec3(.034,.010,.024),.004),51.);}
  q=toBed(p);d=bx(q-vec3(0,.75,1.02),vec3(.95,.8,1.2));r=d>.25?A(r,d,24.):U(r,bed(q));
  return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0016,-.0016);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec2 march(vec3 o,vec3 d,float mx,int n){float t=0.;vec2 r;for(int i=0;i<n;i++){r=map(o+d*t);if(r.x<.0009*(1.+t*.2)||t>mx)break;t+=r.x*.85;}return vec2(t,t>mx?0.:r.y);}
float shd(vec3 p,vec3 l,float mx,float k){float s=1.,t=.03;for(int i=0;i<34;i++){float h=map(p+l*t).x;s=min(s,.5+.5*h*k/t);if(s<.02||t>mx)break;t+=clamp(h,.015,.22);}s=clamp((s-.0),0.,1.);return s*s*(3.-2.*s);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float h=.035*float(i)*float(i)*.55+.01;s+=(h-map(p+n*h).x)*w;w*=.62;}return clamp(1.-1.9*s,0.,1.);}
vec3 L(vec3 c){return pow(c,vec3(2.2));}
vec3 hx(int c){return L(vec3(float((c>>16)&255),float((c>>8)&255),float(c&255))/255.);}
vec3 tx(vec2 uv,vec4 r){return L(texture(T,(r.xy+clamp(uv,.004,.996)*r.zw)/1024.).rgb);}
float wood(vec2 p){return .5*n2(vec2(p.x*46.+3.*n2(p*vec2(5.,2.)),p.y*2.6))+.5*n2(vec2(p.x*90.,p.y*5.));}
// 색 · 반짝임 · 스스로 빛나는 양
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){
  gl=.0;em=0.;int m=int(id+.5);c=vec3(.5);vec3 q;
  if(m==1){vec2 u=fract(vec2(p.x+.32,-p.y)/vec2(.64,.80));c=L(texture(T,vec2(u.x*128.,512.+u.y*160.)/1024.).rgb);if(p.z<-.02)c=hx(0xd8c8a6);}
  else if(m==2){float w=.17,i=floor(p.x/w);float ln=.9+.5*h1(i);float z=p.z/ln+h1(i+7.),j=floor(z);float f=wood(vec2(p.x+i*3.,p.z+j*7.));c=mix(hx(0x6a3f2c),hx(0x99603f),f);c*=.80+.42*h2(vec2(i,j));float e=min(abs(fract(p.x/w)-.5),.5);float s=smoothstep(.455,.49,abs(fract(p.x/w)-.5));s=max(s,smoothstep(.49,.498,abs(fract(z)-.5)));c*=1.-.62*s;gl=.55;}
  else if(m==3){c=tx(vec2((p.x+2.32)/1.2,(2.72-p.y)/1.96),vec4(0,0,256,420));em=.95;}
  else if(m==4){c=hx(0xa22c48);gl=.10;}
  else if(m==5){c=mix(hx(0x5c3528),hx(0x8a5640),wood(p.xy));gl=.2;}
  else if(m==6){float i=floor((p.x+2.86)/.052),r=floor((p.y-.12)/.372);float h=h2(vec2(i*3.1,r+11.));vec3 k[8]=vec3[8](hx(0xa8384e),hx(0x3f7f6a),hx(0xe6cf9f),hx(0x3f5c98),hx(0xc98a3a),hx(0x7ba0c8),hx(0x7d4c78),hx(0x94503a));c=k[int(h*7.99)];float fy=p.y-.12-r*.372;if(abs(fy-.06)<.007||abs(fy-.165)<.006||(h>.6&&abs(fy-.11)<.022))c=hx(0xf4cf78);gl=.15;}
  else if(m==7){q=p-SO;c=hx(0x4f957c);vec3 b=q-vec3(0,.56,-.30);b.yz=R(-.12)*b.yz;if(q.y>.52&&abs(q.x)<.74&&b.z>.05&&b.z<.2&&but(vec2(b.x/.235,(b.y+.02)/.30))<.085)c=hx(0xe0b860);gl=.16;}
  else if(m==9){q=p-SO-vec3(-.42,.70,-.06);q.yz=R(.32)*q.yz;q.xy=R(.30)*q.xy;c=hx(0xb8344e);float d=abs(q.x)+abs(q.y);if(abs(d-.115)<.010||d<.030)c=hx(0xf2cc78);if(max(abs(q.x),abs(q.y))>.188)c=hx(0xe0b060);gl=.08;}
  else if(m==10){q=p-SO;float s=q.y>.55?q.y:.55-(q.z+.2);float f=fract(s*7.5);c=hx(0xf6e6cc);if(f<.22)c=hx(0xc04a5c);else if(f>.30&&f<.36)c=hx(0x4f8f78);c*=.94+.10*n2(p.xy*vec2(160.,60.));}
  else if(m==13){float v=fbm(p.xy*3.+vec2(0,p.z*3.));float ve=smoothstep(.035,.0,abs(fbm(p.xy*2.2+v*1.6+p.z)-.46));c=mix(hx(0xf0e4d2),hx(0xdccab4),v);c=mix(c,hx(0xb49c94),ve*.55);gl=.35;}
  else if(m==14){vec2 b=vec2(p.x+(abs(p.z+.26)<.02?0.:p.z),p.y);float r=floor(b.y/.075);b.x+=mod(r,2.)*.08;vec2 f=vec2(fract(b.x/.16),fract(b.y/.075));c=hx(0x8a4a3a)*(.7+.5*h2(vec2(floor(b.x/.16),r)));if(f.x<.07||f.y<.13)c=hx(0x3c2422);}
  else if(m==15){c=mix(hx(0x50301f),hx(0x9a6440),n2(p.xy*vec2(9.,60.)));if(n.y<-.1)em=.0;}
  else if(m==16||m==23||m==46){c=hx(0xe2a840);gl=.9;}
  else if(m==17){c=hx(0x9aa8c8);gl=1.;}
  else if(m==18){c=hx(0xa9bede);gl=1.;}
  else if(m==19){q=p-vec3(.86,1.37,.27);c=hx(0xfff8ea);float a=atan(q.x,q.y),l=length(q.xy);if(l>.068&&l<.084&&abs(fract(a/(PI/6.)+.5)-.5)<.13)c=hx(0x5a3a30);if(abs(q.x)<.0055&&q.y>0.&&q.y<.066)c=hx(0x3a2630);vec2 u=R(-1.9)*q.xy;if(abs(u.x)<.006&&u.y>0.&&u.y<.046)c=hx(0x3a2630);}
  else if(m==22){c=hx(0xffe2a6);float y=(p.y-.89)/.27;em=1.05-.45*abs(y-.35);if(abs(fract(atan(p.z-.26,p.x-1.43)*26./PI/2.)-.5)<.10)em*=.80;}
  else if(m==24){c=mix(hx(0x6e3c2a),hx(0xa4643f),wood(abs(n.y)>.6?p.xz:p.xy));gl=.45;}
  else if(m==45){c=mix(hx(0x7c4630),hx(0xb2704a),wood(p.yx));gl=.45;}
  else if(m==25){q=toBed(p);c=hx(0x9c2c50);if(but(vec2(q.x/.26,q.y/.26))<.075)c=hx(0xe8bc68);gl=.14;}
  else if(m==26){c=hx(0xf7ecdf);q=toBed(p);if(but(vec2(q.x/.40,q.z/.40))<.05)c=hx(0xd8bfb8);}
  else if(m==27){q=toBed(p);float dn=max(0.,.62-q.y),a=q.x+sign(q.x)*dn*smoothstep(.70,.82,abs(q.x)),b=q.z+dn;vec2 f=vec2(fract(a/.23),fract(b/.23));float k=step(.5,f.x)+step(.5,f.y);c=k>1.5?hx(0x641c36):k>.5?hx(0x90294a):hx(0xbe4258);if(abs(f.x-.25)<.035||abs(f.y-.25)<.035)c=hx(0xf2dcb4);if(abs(f.x-.75)<.025||abs(f.y-.75)<.025)c=hx(0x4c8474);}
  else if(m==28)c=hx(0xfff6ea);
  else if(m==29)c=hx(0xb4344c);
  else if(m==30)c=hx(0x4676a4);
  else if(m==31){c=hx(0xf6dcc0);q=toBed(p);float y=q.y-.665;if(abs(y-.085)<.011)c=hx(0xc83a50);}
  else if(m==33)c=hx(0xfffaf4);else if(m==34){c=hx(0xd4283c);gl=.8;}else if(m==32||m==42){c=hx(0xf8f6fa);gl=.5;q=p-vec3(-.91,.485,1.75);if(m==42&&(abs(q.y-.084)<.005))c=hx(0xe8b04c);}
  else if(m==35){c=fract(p.y*28.+p.x*9.)<.5?hx(0xfff2d8):hx(0xe05a6a);}
  else if(m==36)c=hx(0x3a3038);else if(m==37){c=hx(0x8c1830);gl=.9;}else if(m==38){c=hx(0xfff4de);em=.25;}
  else if(m==39)c=hx(0xf0e2ca);else if(m==40){c=hx(0xeef4ff);em=.35;}
  else if(m==41)c=hx(0xf6ecda);else if(m==43)c=hx(0x4a2616);else if(m==44)c=hx(0xfff0d2);
  else if(m==47){c=hx(0xffe8b8);em=1.1;}
  else if(m==48){if(p.x<1.9)c=tx(vec2((p.x-1.27)/.40,(2.325-p.y)/.51),vec4(576,0,150,190));else c=tx(vec2((p.x-1.98)/.88,(2.395-p.y)/.47),vec4(256,0,320,170));gl=.05;}
  else if(m==49){c=mix(hx(0x6a3e2e),hx(0x96603f),wood(p.xy));gl=.25;}
  else if(m==50){c=tx(vec2((p.x+1.42)/2.84,(p.z-1.12)/1.72),vec4(0,700,512,300));c*=.9+.2*n2(p.xz*vec2(170.,120.));}
  else if(m==51){c=hx(0xffcc50);gl=1.;}
}
struct Lt{vec3 p;vec3 c;float r;float k;};
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 c,float gl,float id,bool full){
  float o=full?ao(p,n):.8;
  // 바탕: 위에서 푸른 기, 아래에서 따뜻한 기, 그리고 카메라 쪽에서 은은하게
  vec3 am=mix(vec3(.20,.13,.15),vec3(.21,.23,.36),n.y*.5+.5)*1.05;vec3 kd=normalize(vec3(-.35,.75,.9));
  vec3 s=am*o+vec3(.36,.34,.42)*max(dot(n,kd),0.)*mix(.55,1.,o);
  vec3 sp=vec3(0);
  Lt l[6];l[0]=Lt(vec3(0,.42,.70),vec3(1.9,.82,.36)*.98,1.05,9.);l[1]=Lt(vec3(1.43,1.02,.62),vec3(1.,.68,.36)*1.0,.75,8.);l[2]=Lt(vec3(-.93,1.96,.34),vec3(1.,.72,.42)*.62,.70,8.);l[3]=Lt(vec3(.93,1.96,.34),vec3(1.,.72,.42)*.62,.70,8.);l[4]=Lt(vec3(-1.72,2.1,.32),vec3(.40,.56,1.15)*1.15,1.30,6.);l[5]=Lt(vec3(2.05,1.10,1.25),vec3(1.,.66,.34)*.20,.45,8.);
  for(int i=0;i<6;i++){vec3 d=l[i].p-p;float t=length(d);d/=t;float at=1./(1.+t*t/(l[i].r*l[i].r)*1.6);float nl=dot(n,d);float w=(id>25.5&&id<30.5)||id==10.||id==4.?.25:.08;nl=max(0.,(nl+w)/(1.+w));if(at*nl<.004)continue;float sh=full?shd(p+n*.012,d,t-.06,l[i].k):1.;s+=l[i].c*at*nl*sh*1.55;
    vec3 h=normalize(d+v);sp+=l[i].c*at*sh*pow(max(dot(n,h),0.),mix(10.,70.,gl))*gl*(id==16.||id==23.||id==18.||id==46.?2.2:.55);}
  // 벨벳: 가장자리가 밝다
  if(id==4.||id==25.||id==7.)s*=1.+.75*pow(1.-max(dot(n,v),0.),2.5);
  vec3 r=c*s;r+=sp*(id==16.||id==23.||id==46.?c*1.5:id==18.?vec3(.9,1.,1.2):vec3(.6));
  if(id==16.||id==23.||id==46.||id==18.){vec3 f=reflect(-v,n);float e=smoothstep(-.2,.9,f.y)*.35+pow(max(0.,sin(f.x*4.+f.y*3.)),6.)*.30;r+=c*e*vec3(1.05,.95,.95)*o;}
  return r;}
vec3 shade(vec3 ro,vec3 rd,vec2 h,out vec3 n,bool full){
  vec3 p=ro+rd*h.x;n=nor(p);vec3 c;float gl,em;mat(h.y,p,n,c,gl,em);vec3 r=lit(p,n,-rd,c,gl,h.y,full);return mix(r,c*1.08,clamp(em,0.,1.))+c*max(em-1.,0.);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,528.*SS-gl_FragCoord.y)/SS;
  vec3 ro=vec3(0,1.55,7.5),tg=vec3((f.x-320.)/100.,1.55-(f.y-145.)/100.,0.),rd=normalize(tg-ro);
  vec2 h=march(ro+rd*2.,rd,8.5,260);h.x+=2.;vec3 n;vec3 c=shade(ro,rd,h,n,true);vec3 p=ro+rd*h.x;
  if(h.y==17.){ // 거울: 한 번 비춘다. 카메라 뒤쪽 벽은 어둑한 따뜻한 방
    vec3 r2=reflect(rd,vec3(0,0,1)),o=p+vec3(0,0,.03);vec2 g=march(o,r2,7.,90);vec3 bg=mix(L(vec3(.62,.42,.40)),L(vec3(.34,.38,.56)),smoothstep(-.10,.20,r2.y));bg+=vec3(.5,.28,.12)*exp(-length((r2.xy-vec2(.05,.02))*vec2(7.,9.)));
    vec2 w=(r2.xy/abs(r2.z))*4.;vec2 q=abs(w-vec2(-.19,.27))-vec2(.075,.15);if(max(q.x,q.y)<0.){bg=L(vec3(.26,.35,.62));if(abs(w.x+.19)<.007||abs(w.y-.27)<.007)bg=L(vec3(.80,.72,.64));}else if(max(q.x-.045,q.y-.03)<0.&&(q.x>0.||w.y>.42))bg=L(vec3(.50,.17,.27))*(.8+.3*sin(w.x*220.));
    q=abs(w-vec2(.17,.10))-vec2(.075,.27);if(max(q.x,q.y)<0.)bg=mix(L(vec3(1.,.86,.60)),L(vec3(.82,.52,.36)),smoothstep(.36,-.1,w.y));else if(max(q.x-.014,q.y-.014)<0.)bg=L(vec3(.42,.27,.22));q=abs(w-vec2(.285,.10+(w.x-.285)*.25))-vec2(.026,.28);if(max(q.x,q.y)<0.)bg=L(vec3(.50,.32,.26));
    vec3 k=bg;if(g.y>0.&&g.x<7.){vec3 m;k=shade(o,r2,g,m,false);}c=mix(k*.92+vec3(.02,.025,.045),vec3(1.,.96,.95),.0);float st=smoothstep(.05,.0,abs(fract((p.x*.8+p.y*.55)*1.15+.1)-.5)-.055)*.11+smoothstep(.02,.0,abs(fract((p.x*.8+p.y*.55)*1.15+.24)-.5)-.012)*.09;c+=st*vec3(.9,.95,1.1);}
  c*=1.18;c=c*(1.+c*.12)/(1.+c*.52);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  oC=vec4(c,h.y/255.);oN=vec4(n*.5+.5,clamp((h.x-2.)/8.,0.,1.));}`;

/* ---------- 찍기 ---------- */
export function render(FS,atlas,W,H,SS,uni={}){
  const w=W*SS,h=H*SS,c=canvas(w,h),gl=c.getContext('webgl2',{antialias:false});if(!gl)throw Error('WebGL2 없음');
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error('link '+gl.getProgramInfoLog(pr));gl.useProgram(pr);
  const T=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);[0,1].forEach(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)});gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  gl.activeTexture(gl.TEXTURE0);gl.uniform1i(gl.getUniformLocation(pr,'T'),0);gl.uniform1f(gl.getUniformLocation(pr,'SS'),SS);for(const n in uni)gl.uniform1f(gl.getUniformLocation(pr,n),uni[n]);gl.viewport(0,0,w,h);gl.enable(gl.SCISSOR_TEST);const px=new Uint8Array(4);
  for(let y=0;y<h;y+=48)for(let x=0;x<w;x+=160){gl.scissor(x,y,160,48);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}
  const e=gl.getError();if(e)throw Error('GL '+e);
  const res=[0,1].map(i=>{const b=new Uint8Array(w*h*4);gl.readBuffer(gl.COLOR_ATTACHMENT0+i);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);const o=new Uint8Array(w*h*4);for(let y=0;y<h;y++)o.set(b.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);return o});gl.getExtension('WEBGL_lose_context').loseContext();return res}

export const BOX={}; // 물건마다 화면에서 차지하는 자리 (방 도트). 누르는 자리를 잡을 때 쓴다
// 2×2 → 한 도트, 그리고 외곽선. id 0 은 비워 둔다
export function compose([C,N],W,H,SS,grp,BOX={}){
  const w=W*SS,c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true}),im=g.createImageData(W,H),a=im.data,id=new Uint8Array(W*H),nd=new Float32Array(W*H*4),of=[];for(let j=0;j<SS;j++)for(let i=0;i<SS;i++)of.push(j*w+i);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const q=of.map(o=>(y*SS*w+x*SS+o)*4),n={};q.forEach(i=>n[C[i+3]]=(n[C[i+3]]||0)+1);const m=+Object.keys(n).sort((p,r)=>n[r]-n[p])[0],use=q.filter(i=>C[i+3]===m),p=y*W+x;id[p]=m;for(let k=0;k<3;k++)a[p*4+k]=use.reduce((s,i)=>s+C[i+k],0)/use.length;for(let k=0;k<4;k++)nd[p*4+k]=use.reduce((s,i)=>s+N[i+k],0)/use.length;a[p*4+3]=m?255:0;
    const b=BOX[m]=BOX[m]||[x,y,x,y];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
  const s=a.slice();
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const p=y*W+x,z=nd[p*4+3];if(!id[p])continue;let k=1;
    for(const o of[1,-1,W,-W]){const q=p+o,dz=nd[q*4+3]-z;if(!id[q])k=Math.min(k,.36);else if(grp(id[q])!==grp(id[p])&&dz>.8&&grp(id[p])!==255)k=Math.min(k,dz>7?.40:.60);else if(id[q]===id[p]&&dz>5)k=Math.min(k,.55)}
    if(k<1)for(let i=0;i<3;i++)a[p*4+i]=s[p*4+i]*k+[34,16,38][i]*(1-k)*.55}
  g.putImageData(im,0,0);c.ids=id;return c}
export function room3d(){
  const grp=i=>({22:255,47:255,40:39,14:13,28:26,27:26,46:23,45:24,3:39})[i]||i;
  const c=compose(render(FS,atlas(),W,H,2),W,H,2,grp,BOX),g=c.getContext('2d');
  const k=kit(g);for(const[x,y,z,r,al]of[[0,.45,.4,130,.30],[1.43,1.0,.3,70,.42],[-.93,1.95,.12,46,.45],[.93,1.95,.12,46,.45],[1.03,1.5,.24,22,.4],[1.15,1.44,.24,18,.4]]){const[u,v]=project(x,y,z);k.glow('#ffb468',u,v,r,al)}
  {const[u,v]=project(-1.72,1.9,0);k.glow('#86a4ff',u,v,120,.16,130)}
  return c}
export const finish=c=>pixelate(c,128,5);
