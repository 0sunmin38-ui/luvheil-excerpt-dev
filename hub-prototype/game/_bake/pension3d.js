/* 昀 배경: 동해가 내려다보이는 겨울 펜션. room3d.js · paddock3d.js 와 같은 방법 (입체 모형 → 조명 → 도트). 꽃다발과 반지의 돌려 보기 그림도 여기서 찍는다
   단위는 미터, 통창 = z 0, 방 안 = +z, 테라스 = -z */
import {canvas,kit,pixelate} from './paddock.js';
import {catArt} from './cat.js';
import {render,compose,W,H,project} from './room3d.js';
import {LIB,SPIN,src} from './paddock3d.js';
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;

function atlas(){
  const c=canvas(2048,2048),g=c.getContext('2d'),k=kit(g),r=rng(31);
  // 바다 (0,0,1000,580): 화면 x 60..580, y 0..300
  g.save();g.beginPath();g.rect(0,0,1000,580);g.clip();g.scale(1000/520,580/300);g.translate(-60,0);
  k.v(60,0,520,146,'#5f9fdc','#8fc2ec','#c4e0f0','#ffe9c8','#ffd29a');k.glow('#fff2c4',228,112,120,.95);
  const cloud=(x,y,w,h,a,b)=>{for(let i=0;i<30;i++){const u=r()*2-1,s=(1-u*u)*h*(.5+r()*.6)+.8;k.e(a,x+u*w,y-s*.35,s*1.9,s)}for(let i=0;i<22;i++){const u=r()*2-1,s=(1-u*u)*h*(.3+r()*.4)+.5;k.e(b,x+u*w*.9,y+h*.3-s*.2,s*2.2,s*.6)}};
  cloud(150,42,60,8,'#ffffff','#c9def0');cloud(420,30,80,10,'#ffffff','#c4dcf0');cloud(520,74,50,6,'#fffaf0','#f0d8cc');cloud(320,84,60,5,'#fff6e8','#f4d4bc');cloud(120,96,50,4,'#fff0dc','#ffcfa4');cloud(430,108,70,4,'#fff0dc','#fbc8a4');
  k.e('#fffbe4',228,116,14);k.e('#ffffff',228,116,10.5);
  k.v(60,145,520,155,'#6db4cc','#3f94b4','#2a7a9e','#1f6488');k.r('#e4f2f4',60,145,520,.9);
  for(let i=0;i<620;i++){const y=147+Math.pow(r(),1.6)*150,q=(y-145)/150,w=3+q*22*r()+r()*3;k.r(i%3?`rgba(190,230,238,${.18+r()*.3})`:`rgba(16,70,104,${.15+r()*.25})`,60+r()*520,y,w,.6+q*1.1)}
  for(let i=0;i<300;i++){const y=146+Math.pow(r(),1.3)*110,q=(y-145)/110,x=228+(r()+r()-1)*(10+q*44);k.r(i%3?'rgba(255,238,190,.9)':'rgba(255,255,246,.95)',x,y,1.5+r()*(3+q*7),.7+q*.7)}
  // 방파제 · 두 등대
  k.p('#8d9cae',418,158.5,520,155,520,161,420,162);k.p('#f6faff',418,158.5,520,155,520,156.4,418,159.8);for(let x=424;x<520;x+=6)k.r('#6d7c90',x,160-(x-420)*.03,3,2.4);
  const light=(x,y,h,q,d)=>{k.p(q,x-h*.13,y,x-h*.08,y-h*.72,x+h*.08,y-h*.72,x+h*.13,y);k.p(d,x+h*.02,y,x+h*.02,y-h*.72,x+h*.08,y-h*.72,x+h*.13,y);k.r('#fff',x-h*.12,y-h*.76,h*.24,h*.05);k.r('#5a6a80',x-h*.055,y-h*.90,h*.11,h*.14);k.r('#ffe9a0',x-h*.04,y-h*.88,h*.07,h*.10);k.p(q,x-h*.09,y-h*.90,x,y-h*1.02,x+h*.09,y-h*.90)};
  light(462,158,36,'#e2504a','#b8383c');k.p('#7f90a4',470,152,500,150.5,500,153,470,154);light(500,151,18,'#fbfcff','#c8d4e4');
  // 고깃배 · 갈매기
  k.p('#f4f6fa',300,158,322,157,319,162,303,162);k.r('#3f7fae',303,160.4,16,1.4);k.r('#fff',309,152.4,6,5);k.r('#4a5a70',310,153.6,4,1.8);k.l('#4a5a70',.7,306,157,306,149);k.r('rgba(255,255,255,.8)',296,162,32,.8);
  for(const[x,y,s]of[[372,66,5],[386,74,4],[270,60,4],[404,58,3.4],[176,72,4]]){k.l('#5a6c84',1.1,x-s,y-s*.35,x-s*.4,y-s*.6,x,y,x+s*.4,y-s*.6,x+s,y-s*.35)}
  // 오른쪽 곶: 눈 덮인 바위와 소나무 / 아래 해변의 파도
  k.p('#4f6478',520,170,534,150,552,140,580,132,580,232,540,226,524,200);k.p('#f4f9ff',526,160,536,149,552,139,580,131,580,142,560,150,546,158,534,164);for(let i=0;i<30;i++)k.p(i%2?'#64798c':'#3f5468',528+r()*50,170+r()*50,534+r()*46,166+r()*50,540+r()*40,180+r()*46);
  for(let j=0;j<4;j++){g.strokeStyle=`rgba(255,255,255,${.9-j*.2})`;g.lineWidth=2.4-j*.4;g.beginPath();for(let x=470;x<=580;x+=3){const y=232-(x-470)*.10+Math.sin(x*.14+j)*2+j*-6;x===470?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
  // 벼랑 아래에서 올라온 눈 맞은 소나무
  const pine=(x,y,h,l)=>{k.l('#5a4238',h*.05,x,y,x+l*h*.04,y-h*.5,x+l*h*.10,y-h);for(let i=0;i<7;i++){const t=.34+i*.105,X=x+l*h*.10*t+(i%2?1:-1)*h*(.21-i*.022),Y=y-h*t;k.l('#5a4238',h*.02,x+l*h*.1*t,Y+h*.04,X,Y);for(let j=0;j<7;j++)k.e(['#1f5a58','#2a6e66','#184a4e'][j%3],X+(r()-.5)*h*.24,Y+(r()-.5)*h*.05,h*.075,h*.034);for(let j=0;j<5;j++)k.e(j%2?'#fff':'#dcebf8',X+(r()-.5)*h*.2,Y-h*.025+(r()-.5)*h*.02,h*.062,h*.017)}};
  pine(92,262,112,1);pine(134,268,84,-1);pine(560,206,74,-1);pine(536,214,56,1);pine(508,262,76,-1);pine(70,272,90,1);
  g.restore();
  // 반지 각인 (0,1536,1024,96): 안쪽 한 바퀴. 어두울수록 파인 곳
  k.r('#fff',0,1536,1024,96);g.fillStyle='#000';g.textAlign='center';g.textBaseline='middle';g.font='italic 700 84px Georgia,"Times New Roman",serif';g.letterSpacing='5px';for(const x of[256,768]){g.fillText('semper',x,1578);k.r('#000',x+180,1581,152,6);k.e('#000',x+256,1584,11)}g.letterSpacing='0px';g.textBaseline='alphabetic';
  return c}

const FL=`
// 꽃다발: 아래 끝이 원점, 위로 벌어진다. 키 약 .62
vec3 flP(int i){float f=float(i),a=f*2.39996,q=sqrt((f+.5)/17.)*.132;return vec3(cos(a)*q,.475-q*q*3.4+.012*sin(f*5.),sin(a)*q);}
vec2 bouquet(vec3 p){
  vec2 r=vec2(1e3,0);float a=atan(p.z,p.x),l=length(p.xz);
  // 종이: 두 겹
  for(int k=0;k<2;k++){float o=float(k),h=.43-.015*o+.028*cos(a*4.+o*1.2),R0=mix(.030,.205-.034*o,pow(clamp((p.y-.12)/.32,0.,1.),.85));if(p.y<.12)R0=mix(.066,.030,clamp(p.y/.12,0.,1.));R0+=.010*cos(a*9.)*smoothstep(.12,.34,p.y);float d=max(abs(l-R0)-.004,max(-p.y,p.y-h));r=A(r,d*.6,k==0?45.:47.);}
  // 리본
  r=A(r,(length(vec2(l-.036,(p.y-.125)*.6))-.014)*.8,46.);vec3 q=vec3(abs(p.x)-.048,p.y-.130,p.z-.046);q.xy=R(-.35)*q.xy;r=A(r,(length(vec2(length(q.xy*vec2(1.,1.7))-.034,q.z))-.011)*.55,46.);q=vec3(abs(p.x)-.022-(.125-p.y)*.35,p.y-.075,p.z-.055);r=A(r,rb(q,vec3(.013,.055,.004),.003),46.);
  if(p.y>.2){for(int i=0;i<17;i++){vec3 c=flP(i),e=p-c;float R1=.046+.012*fract(float(i)*.618);int t=i%4;if(length(e)>R1+.05){r=A(r,length(e)-R1-.01,40.+float(t));continue;}
      float an=atan(e.z,e.x),le=length(e.xz);float d;if(t==1||t==3){ // 겹꽃잎 장미
        d=length(e*vec3(1.,1.1,1.))-R1;d+=.007*sin(le*190.+an*2.)*smoothstep(-.02,.02,e.y);d*=.55;}
      else{ // 데이지 · 튤립 꼴
        d=max(abs(e.y+le*le*4.-.012)-.008,le-R1*(1.02+.20*cos(an*7.+float(i))))*.55;d=min(d,ell(e-vec3(0,.012,0),vec3(.019,.014,.019)));}
      r=A(r,d,40.+float(t));}
    for(int i=0;i<6;i++){float f=float(i)*1.047+.35;vec3 c=vec3(cos(f)*.158,.440+.012*sin(f*3.),sin(f)*.158),e=p-c;e.xz=R(f)*e.xz;e.xy=R(.45)*e.xy;r=A(r,ell(e,vec3(.055,.007,.022))*.8,44.);}}
  return r;}
void flMat(int m,vec3 p,inout vec3 c,inout float gl){
  if(m>=40&&m<=43){float b=1e3;vec3 e;for(int i=0;i<17;i++){vec3 q=p-flP(i);if(length(q)<b){b=length(q);e=q;}}float le=length(e.xz);
    if(m==40){c=le<.020?hx(0xf4b83c):hx(0xfffdf6);}else if(m==41){c=mix(hx(0xffb82e),hx(0xffe684),smoothstep(.0,.05,le));}else if(m==42){c=le<.020?hx(0xc87a2c):hx(0xffdc58);}else{c=mix(hx(0xf6c8b0),hx(0xfff4e6),smoothstep(.0,.045,le));}}
  else if(m==44)c=mix(hx(0x4c8c74),hx(0x8cc0a0),fract(p.y*9.));else if(m==45)c=hx(0xf6ead6);else if(m==47)c=hx(0xb9d4dc);else if(m==46){c=hx(0x3f7f9c);gl=.4;}}
float band(vec3 q,float R0,float w,float t){vec2 u=abs(vec2(length(q.xz)-R0,q.y))-vec2(t,w)+.02;return length(max(u,0.))+min(max(u.x,u.y),0.)-.02;}
`;
const SCENE=`
const vec3 SO=vec3(-1.98,0.,.98),CA=vec3(1.86,.76,.62),TA=vec3(2.62,0.,.86),BQ=vec3(-2.16,.485,1.12);
vec3 toBq(vec3 p){p=(p-BQ)/1.40;p.xz=R(.25)*p.xz;p.yz=R(.22)*p.yz;p.xy=R(-.62)*p.xy;p.y+=.02;return p;}
vec2 sofa(vec3 q){
  vec2 r=vec2(1e3,0);float n=.004*n2(q.xy*70.+q.z*60.);vec3 m=vec3(abs(q.x),q.yz);
  float d=rb(q-vec3(0,.21,0),vec3(.98,.13,.44),.05);d=min(d,rb(m-vec3(.90,.34,.0),vec3(.105,.27,.44),.09));d=min(d,rb(q-vec3(0,.44,-.36),vec3(.95,.29,.11),.09));r=A(r,(d-n)*.9,9.);
  float cu=rb(m-vec3(.40,.405,.05),vec3(.392,.085,.36),.07)-.016*(1.-smoothstep(0.,.4,length(m.xz-vec2(.40,.05))));r=A(r,(cu-n)*.85,9.);
  vec3 b=m-vec3(.40,.62,-.20);b.yz=R(-.22)*b.yz;r=A(r,(rb(b,vec3(.385,.185,.085),.08)-.022*(1.-smoothstep(0.,.36,length(b.xy)))-n+.006*rid(b.xy*5.))*.8,9.);
  // 쿠션
  b=q-vec3(-.60,.665,.0);b.yz=R(.30)*b.yz;b.xy=R(.16)*b.xy;vec2 u=clamp(b.xy/.20,-1.,1.);float f=(1.-pow(abs(u.x),2.6))*(1.-pow(abs(u.y),2.6));d=max(max(abs(b.x),abs(b.y))-.20,abs(b.z)-(.016+.075*pow(max(f,0.),.45))+.008*rid(b.xy*8.));r=A(r,d*.6,10.);
  // 목도리: 등받이에 걸쳐 앞으로 늘어뜨렸다
  float w=max(abs(q.x-.47-.025*sin(q.y*9.))-.115,0.);float base=min(rb(q-vec3(0,.44,-.36),vec3(.95,.29,.11),.09),(rb(vec3(abs(q.x)-.40,q.y-.62,q.z+.20)*1.,vec3(.385,.20,.115),.08)-.022));d=max(abs(base-.018)-.011-.004*sin(q.x*70.),max(w,.42-q.y));d=max(d,-(q.z+.42));r=A(r,d*.6,12.);
  r=A(r,cy(vec3(m.x-.86,q.y-.04,abs(q.z)-.34),.022,.045),15.);
  return r;}
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0);float d;vec3 q;
  // 방바닥 · 러그 · 천장 · 양쪽 벽
  r=A(r,max(p.y,-.10-p.z),1.);if(p.z>.1){q=p-vec3(-.1,.0,1.92);d=rb(q,vec3(1.75,.020,.80),.015)-.005*n2(p.xz*60.);r=A(r,d*.9,2.);}else r=A(r,length(max(vec2(.5-p.z,0.),0.))+.0,2.);
  float op=max(abs(p.x)-2.40,p.y-2.56);r=A(r,max(max(p.z,-.16-p.z),-op),p.x<-2.38&&p.y<2.6?4.:3.);
  if(p.x<-2.38&&p.z<.3){float sl=rb(vec3(mod(p.x,.075)-.0375,p.y-1.4,p.z-.02),vec3(.022,1.4,.035),.006);r=A(r,sl*.9,4.);}
  float ce=max(2.72-p.y,-.16-p.z);ce=min(ce,max(2.60-p.y,max(p.z-.0,-.16-p.z)));r=A(r,ce,5.);r=A(r,rb(p-vec3(0,2.70,.46),vec3(9.,.03,.03),.01),6.);r=A(r,rb(p-vec3(0,2.66,.52),vec3(9.,.07,.025),.01),5.);
  // 통창 틀
  if(p.z<.25&&p.z>-.4){vec3 m=vec3(abs(p.x),p.y,p.z+.06);d=max(abs(max(m.x-2.36,abs(p.y-1.29)-1.25))-.035,abs(m.z)-.045)-.005;d=min(d,rb(vec3(m.x-1.18,p.y-1.28,m.z-.01),vec3(.028,1.26,.035),.005));d=min(d,rb(vec3(m.x-1.12,p.y-1.28,m.z+.05),vec3(.028,1.26,.030),.005));r=A(r,d,7.);r=A(r,rb(vec3(m.x-1.18,p.y-1.05,m.z-.065),vec3(.010,.13,.012),.005),15.);}
  else r=A(r,max(abs(p.z+.06)-.12,.05),7.);
  // 얇은 커튼
  {float x=abs(p.x)-2.36;float dz=.16+.040*sin(x*52.+sign(p.x))+.014*sin(x*113.);d=max((abs(p.z-dz)-.012)*.4,max(abs(x)-.30,abs(p.y-1.30)-1.28)*.9);r=A(r,d,8.);}
  // 소파 · 꽃다발
  q=p-SO;d=bx(q-vec3(0,.42,0),vec3(1.04,.46,.50));if(d>.2)r=A(r,d,9.);else r=U(r,sofa(q));
  d=length(p-vec3(-2.05,.80,1.10))-.56;if(d>.15)r=A(r,d,45.);else{vec2 b=bouquet(toBq(p));b.x*=1.40;r=U(r,b);}
  // 창가의 높은 의자: 푹신한 앉는 자리 + 나무 다리 넷 + 고리 (고양이는 나중에 얹는다)
  q=p-vec3(CA.x,0,CA.z);d=max(length(q.xz)-.46,q.y-.80);if(d>.2)r=A(r,d,16.);else{float a=atan(q.z,q.x);float po=length(max(abs(vec2(length(q.xz),q.y-.675))-vec2(.345,.085)+.06,0.))-.06;po-=.007*sqrt(abs(cos(a*9.)));r=A(r,po*.75,16.);vec3 l=vec3(abs(q.x),q.y,abs(q.z));r=A(r,cap(l,vec3(.15,.60,.15),vec3(.205,.02,.205),.022),4.);r=A(r,length(vec2(length(q.xz)-.262,q.y-.24))-.012,4.);}
  // 둥근 탁자 · 반지 상자 · 머그
  q=p-TA;d=max(length(q.xz)-.36,abs(q.y-.40)-.42);if(d>.2)r=A(r,d,14.);else{r=A(r,cy(q-vec3(0,.56,0),.31,.014)-.008,14.);float l=length(q.xz);r=A(r,max(l-.022-.19*exp(-q.y*34.),max(-q.y,q.y-.55))*.6,15.);
    vec3 e=q-vec3(-.115,.582,.10);e.xz=R(-.25)*e.xz;r=A(r,max(rb(e-vec3(0,.040,0),vec3(.100,.040,.075),.012),-rb(e-vec3(0,.090,0),vec3(.082,.030,.058),.005)),17.);r=A(r,rb(e-vec3(0,.058,0),vec3(.084,.012,.060),.008),18.);
    vec3 li=e-vec3(0,.080,-.075);li.yz=R(-.35)*li.yz;r=A(r,max(rb(li-vec3(0,.075,-.012),vec3(.100,.080,.026),.012),-rb(li-vec3(0,.075,.020),vec3(.082,.064,.020),.008)),17.);r=A(r,rb(li-vec3(0,.075,-.002),vec3(.084,.066,.010),.004),18.);
    for(int i=0;i<2;i++){vec3 o=e-vec3(i==0?-.036:.036,.092,.0);o.xz=R(i==0?.3:-.3)*o.xz;r=A(r,(length(vec2(length(o.xy)-.034,o.z*.55))-.0075)*.8,19.);}
    e=q-vec3(.13,.582,-.03);l=length(e.xz);r=A(r,max(max(l-.050,-(l-.043)),abs(e.y-.05)-.05)-.003,48.);r=A(r,cy(e-vec3(0,.082,0),.044,.002),49.);r=A(r,torz(e-vec3(.062,.05,0),.028,.008),48.);}
  // 테라스
  if(p.z<.0){
    float dk=max(p.y-.0,p.z+.14);dk=max(dk,-4.7-p.z);r=A(r,dk,20.);
    vec3 b=p-vec3(.72,.0,-2.56);float ou=bx(b-vec3(0,.10,0),vec3(1.72,.22,2.02));float hole=bx(b-vec3(0,.10,-.14),vec3(1.54,.50,2.02));r=A(r,max(ou,-hole)-.006,21.);r=A(r,bx(b-vec3(0,.10,-.10),vec3(1.56,.155,1.92)),22.);
    r=A(r,rb(b-vec3(-.6,.06,2.17),vec3(.62,.07,.17),.01),21.);
    // 쟁반과 잔 둘
    vec3 t=p-vec3(1.36,.275,-1.75);r=A(r,rb(t,vec3(.26,.022,.15),.018),28.);for(int i=0;i<2;i++){vec3 e=t-vec3(i==0?-.10:.10,.085,.02);r=A(r,cy(e,.040,.052)-.004,48.);r=A(r,torz(e-vec3(.052,0,0),.024,.007),48.);}r=A(r,ell(t-vec3(0,.045,-.06),vec3(.045,.028,.04)),41.);
    // 눈
    float sn=p.y-.13*smoothstep(.30,.75,n2(p.xz*vec2(1.6,1.2)+3.))*smoothstep(-1.02,-1.25,p.x)-.02;sn=max(sn,max(p.z+.32,-4.72-p.z));if(p.x<-.95)r=A(r,sn*.7,24.);
    float s2=length(vec2(max(abs(b.z)-1.95,0.),length(vec2(abs(b.x)-1.63,(b.y-.325)*1.6))))-.062-.022*n2(b.zx*vec2(5.,1.));r=A(r,s2*.55,24.);
    // 유리 난간 (수영장 왼쪽)
    q=p-vec3(-1.75,.55,-4.62);r=A(r,max(length(vec2(q.y-.50,q.z))-.022,abs(q.x)-.72),7.);r=A(r,rb(vec3(mod(p.x+.03,.7)-.35,q.y,q.z),vec3(.012,.5,.012),.004)+max(p.x+1.05,0.),7.);
    // 눈 맞은 나무 화분
    for(int i=0;i<2;i++){q=p-vec3(i==0?-1.62:2.72,0,i==0?-1.35:-1.0);d=max(length(q.xz)-.34,q.y-1.35);if(d>.2){r=A(r,d,25.);continue;}r=A(r,cone(q,.13,.17,.30)-.01,48.);float y=q.y-.28,a=atan(q.z,q.x);float tr=length(q.xz)-.30*(1.-y/1.0)*(.80+.20*fract(-y*4.));tr=max(tr+.045*(n2(vec2(a*5.,y*16.))-.5)+.02*(n2(vec2(a*13.,y*34.))-.5),max(-y,y-1.0));r=A(r,tr*.5,25.);}
    }
  return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){
  gl=.0;em=0.;int m=int(id+.5);c=vec3(.5);vec3 q;
  if(m==1){float w=.15,i=floor(p.x/w),z=p.z/1.1+h1(i+3.),j=floor(z);float f=wood(vec2(p.x+i*3.,p.z+j*5.));c=mix(hx(0x9c6c48),hx(0xcc9a6c),f);c*=.88+.24*h2(vec2(i,j));float s=max(smoothstep(.462,.49,abs(fract(p.x/w)-.5)),smoothstep(.491,.498,abs(fract(z)-.5)));c*=1.-.42*s;gl=.55;}
  else if(m==2){q=p-vec3(-.1,0,1.92);c=hx(0xf4ecde)*(.90+.16*n2(p.xz*vec2(120.,90.)));vec2 e=vec2(1.75,.80)-abs(q.xz);float b=min(e.x,e.y);if(abs(b-.10)<.018||abs(b-.160)<.012)c=hx(0x5f9cb0);}
  else if(m==3)c=hx(0xf2ebe0);
  else if(m==4){c=mix(hx(0x8c5f42),hx(0xbc8a62),wood(p.xy));gl=.2;}
  else if(m==5)c=hx(0xf6f1e8);else if(m==6){c=hx(0xffe2ae);em=1.05;}
  else if(m==7){c=hx(0x4a4e58);gl=.5;}
  else if(m==8){c=hx(0xf6fafc);em=.22;}
  else if(m==9){c=hx(0xf0e6d6);c*=.90+.16*n2(p.xy*vec2(95.,110.)+p.z*80.);}
  else if(m==10){c=hx(0x3f87a0);q=p-SO;gl=.1;if(abs(fract((q.x+q.y)*11.)-.5)<.07||abs(fract((q.x-q.y)*11.)-.5)<.07)c=hx(0x8cc4d0);}
  else if(m==12){q=p-SO;float s=q.y;c=hx(0xe8eaf2);float f=fract(s*5.2);if(f<.34)c=hx(0x7a90b4);else if(abs(f-.56)<.04)c=hx(0x7a90b4);c*=.92+.14*n2(q.xy*vec2(60.,160.));}
  else if(m==14){float v=fbm(p.xz*5.);c=mix(hx(0xfaf6f0),hx(0xdcd4cc),smoothstep(.04,.0,abs(v-.46)));gl=.6;}
  else if(m==15){c=hx(0xe2b45c);gl=1.;}
  else if(m==16){c=hx(0x5c94a4)*(.92+.14*n2(p.xy*90.+p.z*70.));gl=.05;}
  else if(m==17){c=hx(0x2f5f78);gl=.2;}else if(m==18)c=hx(0xf8f0e2);else if(m==19){c=hx(0xe8eef8);gl=1.;em=.15;}
  else if(m==20){float w=.14;float i=floor(p.z/w);c=mix(hx(0x8a6a52),hx(0xb89474),wood(p.zx+i));if(abs(fract(p.z/w)-.5)>.455)c*=.5;c=mix(c,hx(0xf4f8ff),smoothstep(.52,.70,n2(p.xz*vec2(2.6,3.))+.3*n2(p.xz*14.)-.15)*.8);}
  else if(m==21){c=hx(0xb4b8c0)*(.86+.22*n2(p.xz*40.+p.y*30.));if(n.y<.5&&(abs(fract(p.x/.42)-.5)>.485))c*=.7;gl=.15;}
  else if(m==22)c=hx(0x4cc4cc);
  else if(m==24){c=hx(0xf6faff);em=.10;}
  else if(m==25){c=mix(hx(0x1f5a50),hx(0x3f8a70),n2(p.xy*24.+p.z*20.));c=mix(c,hx(0xf8fcff),smoothstep(.30,.55,n.y+.35*n2(p.xz*16.)-.05));}
  else if(m==28){c=mix(hx(0xa87850),hx(0xd0a070),wood(p.zx));}
  else if(m==48){c=hx(0xfafafa);gl=.5;}else if(m==49)c=hx(0x8a5a3c);
  else if(m>=40&&m<=47)flMat(m,m==41&&p.z<0.?flP(1)+vec3(.03,0,0):toBq(p),c,gl);
}
vec3 env(vec3 r){vec3 c=mix(L(vec3(.70,.60,.50)),L(vec3(.92,.90,.86)),smoothstep(-.3,.6,r.y));c+=vec3(.7,.9,1.1)*smoothstep(.2,-.6,r.z)*smoothstep(-.3,.1,r.y);return c;}
const vec3 SUN=vec3(-.2525,.4850,-.8373);
float sunS(vec3 p){float s=1.,t=.03;for(int i=0;i<140;i++){float h=map(p+SUN*t).x;s=min(s,.5+.5*h*42./t);if(s<.02||t>6.5)break;t+=clamp(h,.02,.30);}s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
struct Lt{vec3 p;vec3 c;float r;float k;};
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 c,float gl,float id,bool full){
  float o=full?ao(p,n):.8;bool out_=p.z<-.10;
  vec3 am=out_?mix(vec3(.30,.36,.48),vec3(.52,.62,.82),n.y*.5+.5):mix(vec3(.34,.29,.26),vec3(.34,.35,.40),n.y*.5+.5);
  vec3 kd=normalize(vec3(.35,.70,.90));vec3 s=am*mix(.35,1.,o)+vec3(.46,.42,.40)*max(dot(n,kd),0.)*mix(.5,1.,o);vec3 sp=vec3(.6)*pow(max(dot(n,normalize(kd+v)),0.),mix(8.,60.,gl))*gl*.4;
  // 창에서 들어오는 하늘빛
  if(!out_){vec3 d=vec3(clamp(p.x,-2.2,2.2),1.5,-.1)-p;float t=length(d);d/=t;float a=max(dot(n,d)*.75+.25,0.)/(1.+t*t*.55);s+=vec3(.62,.78,1.)*1.0*a*mix(.3,1.,o);sp+=vec3(.7,.85,1.)*gl*pow(max(dot(n,normalize(d+v)),0.),mix(6.,30.,gl))*.5/(1.+t*t*.4);}
  float nl=max(dot(n,SUN),0.);if(id==8.)nl=.5;if(nl>0.){float sh=id==8.?.8:full?sunS(p+n*.014):1.;vec3 sc=vec3(1.,.80,.54)*(id==8.?.9:2.1);s+=sc*nl*sh;sp+=sc*sh*gl*pow(max(dot(n,normalize(SUN+v)),0.),mix(6.,40.,gl))*.5;}
  s+=vec3(1.,.86,.66)*.60*pow(1.-max(dot(n,v),0.),2.6)*max(0.,.4-n.z*.4+n.y*.6)*o*(out_?.4:1.);
  Lt l[2];l[0]=Lt(vec3(-2.6,2.45,.62),vec3(1.,.74,.44)*1.0,1.0,8.);l[1]=Lt(vec3(2.7,2.45,.62),vec3(1.,.74,.44)*1.0,1.0,8.);
  if(!out_)for(int i=0;i<2;i++){vec3 d=l[i].p-p;float t=length(d);d/=t;float at=1./(1.+t*t*1.4);float a=max(dot(n,d),0.);s+=l[i].c*at*a*1.4*o;}
  vec3 r=c*s+sp;vec3 e=env(reflect(-v,n));float fr=pow(1.-max(dot(n,v),0.),4.);if(id==15.||id==19.)r=c*s*.4+c*e*.8*o;else if(gl>.3)r+=e*(.04+.36*fr)*gl*o;
  return r;}
vec3 sky(vec3 rd){float k=750./max(-rd.z,.05);vec2 u=vec2(320.+rd.x*k,145.-rd.y*k);return tz((u-vec2(60.,0.))/vec2(520.,300.),vec4(0,0,1000,580))*1.10;}
vec3 shade(vec3 ro,vec3 rd,vec2 h,out vec3 n,bool full){vec3 p=ro+rd*h.x;if(h.y<.5){n=vec3(0,0,1);return sky(rd);}n=nor(p);vec3 c;float gl,em;mat(h.y,p,n,c,gl,em);vec3 r=lit(p,n,-rd,c,gl,h.y,full);return mix(r,c*1.08,clamp(em,0.,1.))+c*max(em-1.,0.);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,528.*SS-gl_FragCoord.y)/SS;vec3 ro=vec3(0,1.55,7.5),rd=normalize(vec3((f.x-320.)/100.,1.55-(f.y-145.)/100.,0.)-ro);
  vec2 h=march(ro+rd*2.,rd,11.5,320);h.x+=2.;if(h.x>13.4)h.y=0.;vec3 n;vec3 c=shade(ro,rd,h,n,true);vec3 p=ro+rd*h.x;float id=h.y;if(id<.5){id=200.;h.x=12.;}
  if(id==22.){vec2 u=p.xz;vec3 w=normalize(vec3((n2(u*vec2(6.,16.))-.5)*.10,1.,(n2(u*vec2(5.,14.)+8.)-.5)*.16)),r2=reflect(rd,w),o=p+vec3(0,.012,0);vec2 g=march(o,r2,7.,110);if(g.x>6.9)g.y=0.;vec3 m2;vec3 re=shade(o,r2,g,m2,false);
    float ca=rid(u*vec2(3.2,4.6))*rid(u*vec2(4.1,3.)+7.);vec3 ba=mix(hx(0x2fa4b8),hx(0x74e0dc),smoothstep(-4.4,-.6,p.z))*(.80+.9*ca);float fr=.16+.5*pow(1.-max(dot(-rd,w),0.),3.);c=mix(ba,re,fr);c+=vec3(1.,.9,.7)*pow(max(dot(r2,normalize(vec3(-.12,.14,-1.))),0.),60.)*.8;}
  if(p.z<-.09||id==200.){float s=(f.x*.8+f.y*.55);float st=smoothstep(26.,20.,abs(mod(s,330.)-120.))*.055+smoothstep(6.,4.,abs(mod(s,330.)-164.))*.045;c+=st*vec3(.9,.97,1.);}
  c*=.98;c=c*(1.+c*.12)/(1.+c*.40);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  oC=vec4(c,id/255.);oN=vec4(n*.5+.5,clamp((h.x-2.)/10.,0.,1.));}`;

const BQ=`#define SZ 192.
#define ELEV .42
#define PPU 262.
#define CEN vec3(0,.27,0)
#define MET(i) (i<0.)
vec2 map(vec3 p){p=turn(p);float d=length(p-vec3(0,.27,0))-.36;if(d>.15)return vec2(d,45.);return bouquet(p);}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){em=0.;gl=.08;c=vec3(.5);flMat(int(id+.5),turn(p),c,gl);}`;
const RG=`#define SZ 192.
#define ELEV .50
#define PPU 84.
#define CEN vec3(0,.42,0)
#define MET(i) (i==1.)
vec3 rA(vec3 p){p-=vec3(-.10,.135,.10);return p;}
vec3 rB(vec3 p){p-=vec3(.21,.555,.10);return vec3(dot(p.xy,vec2(.5,.866)),dot(p.xy,vec2(-.866,.5)),p.z);}
vec2 map(vec3 p){p=turn(p);if(length(p)>1.8)return vec2(length(p)-1.4,0.);vec2 r=vec2(1e3,0);r=A(r,band(rA(p),.72,.135,.040),1.);r=A(r,band(rB(p),.56,.115,.036),1.);return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){em=0.;gl=1.;p=turn(p);n=turn(n);c=hx(0xe6ecf6);vec3 a=rA(p),b=rB(p),q=a;float R0=.72,w=.135;if(abs(length(b.xz)-.56)<.06&&abs(b.y)<.13){q=b;R0=.56;w=.115;}
  float l=length(q.xz),u=atan(q.z,q.x)/(2.*PI)+.5;
  if(l<R0-.025&&abs(q.y)<w*.80){float t=texture(T,vec2(1024.*u,1536.+96.*(.5-q.y/(w*1.6)))/2048.).r;c=mix(hx(0x39405a),c,smoothstep(.3,.7,t));}
  if(l>R0+.02&&abs(abs(q.y)-w*.62)<.010)c=hx(0x8c98b4);}`;

export const BOX={};
let A0;const at=()=>A0=A0||atlas();
export function pension3d(){
  const grp=i=>({200:255,6:255,22:255,24:24,41:40,42:40,43:40,44:40,47:40,45:40,46:40})[i]||i;
  const c=compose(render(src(SCENE,LIB+FL),at(),W,H,2),W,H,2,grp,BOX),g=c.getContext('2d'),k=kit(g);
  const G=(x,y,z,r,al,q)=>{const[u,v]=project(x,y,z);k.glow(q,u,v,r,al)};G(-2.7,2.6,.4,120,.22,'#ffd8a0');G(2.7,2.6,.4,120,.22,'#ffd8a0');k.glow('#fff0c8',228,116,90,.30);
  k.glow('#fffbe0',228,116,26,.9);k.e('#fffef2',228,116,9.5);
  pixelate(c,184,5);const h=c.getContext('2d'),R=(q,x,y,w,b)=>{h.fillStyle=q;h.fillRect(x,y,w,b)};
  for(let y=132;y<158;y++){const w=Math.round(5.6+(y-132)*.13),x=462-(w>>1);R('#e2504a',x,y,w,1);R('#b63a40',x+w-2,y,2,1)}R('#fff',458,141,8,3);R('#e2504a',459,122,6,2); // 빨간 등대도
  putCat(c);return c}
// 고양이(cat.js)를 방석에 앉힌다
function putCat(c){
  const g=c.getContext('2d'),X=472,Y=157,s=catArt();
  g.save();g.globalCompositeOperation='multiply';g.filter='blur(2px)';g.fillStyle='rgba(20,50,70,.55)';g.beginPath();g.ellipse(X+56,Y+73,34,5,0,0,7);g.fill();g.restore();g.drawImage(s,X,Y)}
export function spinPension(kind){const S=192,N=36,out=canvas(S*N,S),g=out.getContext('2d'),s=src(SPIN(kind==='rings'?RG:BQ),LIB+FL);
  for(let i=0;i<N;i++)g.drawImage(compose(render(s,at(),S,S,3,{ANG:i/N*Math.PI*2}),S,S,3,i=>kind==='rings'?i:(i>=40&&i<=44?40:i)),i*S,0);
  return pixelate(out,kind==='rings'?56:80,4)}
