/* Cloud 9 배경: 무젤로 패독 뒷골목. room3d.js 와 같은 방법 (입체 모형 → 조명 → 도트). 바이크와 성배의 돌려 보기 그림도 여기서 찍는다
   단위는 미터, 건물 앞면 = z 0, 카메라 쪽 = +z */
import {canvas,kit,pixelate} from './paddock.js';
import {FS as ROOM,render,compose,W,H,project} from './room3d.js';
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const PRIM=ROOM.slice(ROOM.indexOf('#define PI'),ROOM.indexOf('// 폭신한 베개'));

function atlas(){
  const c=canvas(2048,2048),g=c.getContext('2d'),k=kit(g),r=rng(9);
  const T=(q,s,x,y,z,f='900 italic',al='center')=>{g.font=`${f} ${z}px "Helvetica Neue",Arial,sans-serif`;g.textAlign=al;g.fillStyle=q;g.fillText(s,x,y)};
  const area=(x,y,w,h,f)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f();g.restore()};
  // 하늘: 화면 x 150..490, y -120..220 을 1.506 배로
  area(0,0,512,512,()=>{g.scale(512/340,512/340);g.translate(-150,120);
    k.v(150,-120,340,300,'#3f5fa8','#5c7cc0','#8f93cc','#e39bb0','#ffb48c','#ffdf9e');
    k.glow('#fff0b8',372,112,120,.9);
    const cloud=(x,y,w,h,a,b)=>{for(let i=0;i<26;i++){const u=r()*2-1,X=x+u*w,s=(1-u*u)*h*(.5+r()*.6)+1;k.e(a,X,y-s*.35,s*1.7,s)}for(let i=0;i<20;i++){const u=r()*2-1,s=(1-u*u)*h*(.3+r()*.4)+.6;k.e(b,x+u*w*.92,y+h*.28-s*.2,s*2,s*.7)}};
    cloud(215,18,60,11,'#7f86c4','#f0a8b4');cloud(400,2,70,12,'#7886c8','#e8a4ba');cloud(330,46,70,8,'#b38fc0','#ffc09c');cloud(240,66,54,7,'#c48db0','#ffcda0');cloud(440,62,50,8,'#c08fb4','#ffc79c');cloud(300,88,40,4,'#e09a9c','#ffe0ac');cloud(420,96,44,4,'#e09a98','#ffe2ae');
    k.e('#fff6d0',372,112,15);k.e('#fffef0',372,112,11);
    const hill=(q,q2,y,a,f,o)=>{const G=g.createLinearGradient(0,y-a,0,y+34);G.addColorStop(0,q);G.addColorStop(1,q2);g.fillStyle=G;g.beginPath();g.moveTo(150,220);for(let x=150;x<=490;x+=2)g.lineTo(x,y+Math.sin(x*f+o)*a+Math.sin(x*f*2.7+o*2)*a*.35);g.lineTo(490,220);g.fill()};
    hill('#d08aa0','#eeb0a0',128,7,.03,1);hill('#a06f98','#d08c94',138,6,.04,3.2);
    for(const[x,y,w,h]of[[288,128,9,9],[297,125,7,12],[304,117,6,20],[311,126,11,11],[323,129,8,8]]){k.r('#7d5478',x,y,w,h);k.p('#b0607a',x-1,y,x+w/2,y-4,x+w+1,y);k.r('#ffd98a',x+2,y+4,1.6,2.4)}k.p('#6a4a70',302,117,307,108,312,117);
    hill('#5f5a88','#7c6a88',148,5,.05,.6);
    for(const x of[232,241,249,262,338,346,355,392,402,411,424]){const h=20+r()*16,y=152+r()*4;g.fillStyle='#35406a';g.beginPath();g.ellipse(x,y-h/2,3.4,h/2,0,0,7);g.fill();k.l('#f0a08c',1,x+(x<372?2.4:-2.4),y-h+6,x+(x<372?2.4:-2.4),y-5)}
    hill('#41507c','#4c5c7c',162,3,.06,2)});
  // 바닥 (0,512,1024,768): x -3.5..3.5, z 0..5.25
  area(0,512,1024,768,()=>{const M=1024/7,X=x=>(x+3.5)*M,Z=z=>z*M;k.r('#6a6f84',0,0,1024,768);
    for(let i=0;i<60;i++){g.globalAlpha=.10+r()*.10;k.e(r()>.5?'#3c405a':'#9a9cb0',r()*1024,r()*768,40+r()*80,20+r()*50)}g.globalAlpha=1;
    for(let i=0;i<9000;i++)k.r(['rgba(255,240,230,.16)','rgba(24,24,44,.22)','rgba(24,24,44,.14)'][i%3],r()*1024,r()*768,2+r()*2,2+r()*2);
    k.p('#555a70',X(.7),Z(.62),X(1.36),Z(.55),X(1.42),Z(1.15),X(.62),Z(1.2));k.l('#3a3d54',2.5,X(.7),Z(.62),X(1.36),Z(.55),X(1.42),Z(1.15),X(.62),Z(1.2),X(.7),Z(.62));
    const skid=(...p)=>{for(const o of[0,13]){g.strokeStyle='rgba(28,28,44,.5)';g.lineWidth=9;g.beginPath();g.moveTo(X(p[0]),Z(p[1])+o);g.quadraticCurveTo(X(p[2]),Z(p[3])+o,X(p[4]),Z(p[5])+o);g.stroke()}};skid(-3.4,1.25,-1,.9,.4,-.2);skid(3.4,1.2,1.4,2.3,-.6,2.35);
    k.r('#efeaf0',0,Z(.22),1024,14);for(let i=0;i<520;i++)k.r(['#6a6f84','#5d6278'][i%2],r()*1024,Z(.22)+r()*14,2+r()*8,2+r()*3);
    for(let x=-30;x<1024;x+=74){k.p('#f0b84c',x,Z(2.02),x+46,Z(2.02),x+30,Z(2.02)+20,x-16,Z(2.02)+20)}for(let i=0;i<260;i++)k.r(['#6a6f84','#5d6278'][i%2],r()*1024,Z(2.02)+r()*20,2+r()*6,2+r()*3);
    T('#e4e4ee','PIT LANE',X(1.3),Z(3.3),88);k.o('#e4e4ee',7,X(-1.9),Z(3.0),110,64);T('#e4e4ee','9',X(-1.92),Z(3.2),96);for(let i=0;i<900;i++)k.r('#686d82',r()*1024,Z(2.5)+r()*140,2+r()*8,2+r()*3);
    const crack=(x,y,a,n)=>{const p=[x,y];for(let i=0;i<n;i++){a+=(r()-.5)*1.1;x+=Math.cos(a)*15;y+=Math.sin(a)*12;p.push(x,y);if(r()>.7)k.l('#3a3d54',1.6,x,y,x+Math.cos(a+1)*20,y+Math.sin(a+1)*18)}k.l('#33364c',2.6,...p)};crack(30,150,.2,10);crack(760,250,.4,12);crack(420,330,2.7,9);crack(900,70,2.2,7);
    for(const[x,z]of[[-1.9,1.75],[-1.1,1.3]]){g.globalAlpha=.55;k.e('#25263c',X(x),Z(z),34,16);g.globalAlpha=.3;k.o('#a078c0',3,X(x),Z(z),24,10);k.o('#6cc0c0',2.4,X(x),Z(z),15,6);g.globalAlpha=1}
    for(let i=0;i<80;i++){const x=r()*1024,y=r()*740,a=r()*6;k.p(['#e8954a','#c8643c','#f0bc58'][i%3],x,y,x+Math.cos(a)*5,y+Math.sin(a)*4,x+Math.cos(a+.7)*7,y+Math.sin(a+.7)*5,x+Math.cos(a+1.4)*4,y+Math.sin(a+1.4)*3)}});
  // 차고 안쪽 벽 (512,0,512,512): x -3.35..-1.34, y 2.1..0
  area(512,0,512,512,()=>{k.v(0,0,512,512,'#4a5068','#5c627a','#464b60');k.r('#d8433c',0,300,512,7);
    k.r('#7d6a58',40,70,240,150);k.r('#a08a70',44,74,232,142);for(let y=82;y<214;y+=11)for(let x=52;x<274;x+=11)k.r('#6d5a48',x,y,3,3);
    for(const[x,h]of[[66,60],[86,52],[104,46],[121,38],[136,32]]){k.l('#3a3540',9,x+3,98,x+3,92+h);k.l('#dfe5f2',7,x,96,x,90+h);k.o('#dfe5f2',5,x,92,6);k.o('#dfe5f2',4,x,92+h,5)}
    for(const[x,q]of[[160,'#e04a44'],[176,'#ffd05a'],[192,'#4a80d8']]){k.l(q,10,x,90,x,122);k.l('#dfe5f2',4,x,122,x,156)}k.o('#2a2c3a',9,238,120,24);k.o('#6a7088',3,238,120,24);k.l('#dfe5f2',8,64,186,140,186);k.r('#e04a44',140,178,30,16);k.l('#e8b04c',6,186,190,262,190);
    k.r('#23242f',318,66,168,100);k.r('#f4f2ee',324,72,156,88);k.r('#d8433c',324,72,156,20);T('#fff','RAVEN FACTORY',402,88,15);T('#23242f','9',362,150,60);k.l('#4a80d8',4,400,140,420,118,440,128,470,104);for(let i=0;i<4;i++)k.r('#a0a6b8',400,146+i*0,60,3);
    k.r('#7a5a48',330,182,60,44);k.r('#ffe9c8',334,186,52,36);k.r('#7a5a48',404,182,60,44);k.r('#bcd8f0',408,186,52,36);k.e('#e04a44',360,206,9);k.e('#3a4a78',434,206,9)});
  // 간판
  area(1024,0,900,160,()=>{k.v(0,0,900,160,'#3c4258','#262a3c');k.r('#e04a44',0,132,900,20);k.r('#ff9a86',0,132,900,5);k.r('#161824',0,152,900,8);T('#11131e','RAVEN',686,112,104);T('#ffffff','RAVEN',680,106,104);});
  area(1024,160,900,160,()=>{k.v(0,0,900,160,'#6fa2f4','#3f6fd0');k.r('#fff',0,128,900,9);k.r('#2a4c9c',0,146,900,14);const st=(x,y,R)=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const a=i*.62832-1.5708,q=i%2?R*.42:R;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fill()};st(74,68,42);T('#fff','LIBERTY',350,104,100);st(620,68,42);st(720,68,30)});
  // 리버티 셔터 (1024,320,512,512): x 2.2..3.6, y 2.1..0
  area(1024,320,512,512,()=>{k.r('#e8ebf6',0,0,512,512);T('#3f6fd0','LIBERTY',232,150,62);k.p('#d8433c',126,172,350,172,332,252,108,252);T('#fff','20',228,240,78);for(let i=0;i<90;i++)k.r(`rgba(110,90,100,${r()*.22})`,r()*512,380+r()*130,8+r()*40,3)});
  // 일정표 (1536,320,256,336)
  area(1536,320,256,336,()=>{k.r('#d8a878',0,0,256,336);for(let i=0;i<900;i++)k.r(['#c08c5c','#e8bc8c','#b07c50'][i%3],r()*256,r()*336,3,3);
    const pap=(x,y,w,h,q)=>{k.r('rgba(60,30,30,.4)',x+4,y+5,w,h);k.r(q,x,y,w,h)};pap(18,20,104,146,'#fffaf0');k.r('#d8433c',18,20,104,30);T('#fff','FRI',70,43,24);for(let i=0;i<7;i++){k.r('#d8433c',28,62+i*14,14,5);k.r('#5a6078',48,62+i*14,[60,44,64,50,58,36,54][i],5)}
    pap(140,28,98,74,'#f4f8ff');k.l('#3f6fd0',5,148,86,168,54,184,72,202,44,228,60);pap(30,190,84,84,'#ffd76a');k.r('#b8862e',42,210,58,6);k.r('#b8862e',42,226,48,6);k.r('#b8862e',42,242,54,6);
    pap(138,126,96,140,'#4a80d8');k.r('#fff',138,126,96,34);T('#d8433c','GUEST',186,151,24);T('#fff','PASS',186,196,28);k.r('#ffd76a',154,212,64,38);for(const[x,y]of[[70,22],[188,30],[72,192],[186,128]]){k.e('#7a1f2a',x+2,y+3,7);k.e('#f05a50',x,y,7);k.e('#ffc0b0',x-2,y-2,2)}});
  area(1792,320,256,64,()=>{k.r('#fff4dc',0,0,256,64);T('#d8433c','CAFFÈ',128,52,54)});
  area(1792,384,64,200,()=>{k.r('#262a3a',0,0,64,200);k.r('#8fe8d0',8,10,48,24);for(let i=0;i<12;i++)k.r('#c8d0e4',9+(i%3)*17,46+(i/3|0)*15,12,10);k.r('#12141e',10,116,44,8);k.r('#c8d0e4',14,118,36,3);k.r('#ffd05a',12,138,40,30);k.r('#b8862e',26,146,12,14);k.r('#e04a44',14,180,36,8)});
  area(1024,832,128,128,()=>{k.r('#000',0,0,128,128);T('#fff','9',60,112,136)});
  area(1152,832,256,144,()=>{k.r('#123048',0,0,256,144);for(let y=24;y<144;y+=24)k.r('#1c4460',0,y,256,2);k.l('#6ff0d0',6,8,110,40,80,66,92,100,36,130,64,170,44,200,90,246,58);k.l('#ff8070',5,8,128,60,118,110,122,160,104,246,118);k.r('#e8f8ff',10,8,80,10)});
  area(1152,976,256,64,()=>{k.r('#d8433c',0,0,256,64);T('#fff','MUGELLO',128,48,46)});
  area(1152,1056,512,96,()=>{k.r('#000',0,0,512,96);T('#fff','RAVEN',256,84,96)});
  // 성배 무늬 (0,1536,1024,256): 둘레 한 바퀴. 밝을수록 도드라진다
  area(0,1536,1024,256,()=>{k.r('#555',0,0,1024,256);for(const y of[10,236]){k.r('#999',0,y,1024,10);for(let x=0;x<1024;x+=32)k.e('#eee',x+16,y+5,10,8)}
    for(let q=0;q<4;q++){const x=q*256+128;for(const d of[-1,1]){for(let i=0;i<=40;i++){const t=i/40;k.e('#bbb',x+d*(30+t*92),128+Math.sin(t*6.28)*46,6)}for(const[u,v,s]of[[.22,-70,1],[.45,34,-1],[.72,60,1],[.92,-34,-1]]){const X=x+d*(30+u*92),Y=128+v*.9;k.p('#ddd',X,Y-20*s,X+16,Y-4*s,X+10,Y+14*s,X,Y+22*s,X-10,Y+14*s,X-16,Y-4*s);k.l('#777',3,X,Y-14*s,X,Y+18*s)}}
      if(q%2){k.r('#fff',x-7,50,14,156);k.r('#fff',x-38,92,76,14);for(const[a,b]of[[0,46],[0,208],[-42,99],[42,99]])k.e('#fff',x+a,b,13);k.o('#999',5,x,99,30)}
      else for(const[a,b]of[[-20,88],[0,84],[20,88],[-30,110],[-10,108],[10,108],[30,110],[-20,132],[0,130],[20,132],[-10,154],[10,154],[0,176]])k.e('#fff',x+a,b,13)}});
  return c}

/* ---------- 모형 ---------- */
export const LIB=`
vec3 tz(vec2 uv,vec4 r){return L(texture(T,(r.xy+clamp(uv,.004,.996)*r.zw)/2048.).rgb);}
float pg(vec2 p,vec2 v[8]){float d=dot(p-v[0],p-v[0]),s=1.;for(int i=0,j=7;i<8;j=i,i++){vec2 e=v[j]-v[i],w=p-v[i];vec2 b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}
float slab(float d,float z,float w,float k){return smx(d,abs(z)-w,k)*.8;}
// 바이크: x = 앞, y = 위, z = 옆. 바퀴 축은 x ±.71. 검은 레이서: 카울 · 탱크 · 꼬리는 여러 겹, 그 사이로 엔진과 프레임이 보인다
vec2 wheel(vec3 q,float w,float sd){float l=length(q.xy);vec2 r=vec2((length(vec2((l-.232),q.z*.078/w))-.078)*.62,21.);
  r=A(r,max(abs(l-.166)-.018,abs(q.z)-w*.74)-.003,22.);float a=atan(q.y,q.x),s=2.*PI/5.;a=mod(a+s*.5,s)-s*.5;vec2 u=vec2(cos(a),sin(a))*l;float y=abs(u.y)-.030*smoothstep(.05,.15,u.x);r=A(r,max(length(vec2(y,q.z*.55))-.010-.008*(.17-l),max(.03-u.x,u.x-.160))*.75,25.);r=A(r,cz(q,.036,w*.85)-.004,23.);
  // 양쪽 디스크: 구멍 뚫린 바깥 고리 + 금색 받침
  vec3 d=vec3(q.xy,abs(q.z)-w*.95);if(sd>0.||q.z>0.){float R1=sd>0.?.146:.105,R0=R1-.050;float g=max(max(l-R1-.003*sin(atan(q.y,q.x)*16.),R0-l),abs(d.z)-.0035);r=A(r,g*.9,23.);a=atan(q.y,q.x);s=2.*PI/6.;a=mod(a+s*.5,s)-s*.5;u=vec2(cos(a),sin(a))*l;r=A(r,rb(vec3(u.x-R0*.72,u.y,d.z),vec3(R0*.36,.011,.004),.002),24.);}
  return r;}
vec2 bike(vec3 p){
  vec2 r=vec2(1e3,0);float az=abs(p.z),d;vec3 m=vec3(p.xy,az),q;
  r=U(r,wheel(p-vec3(.71,.31,0),.066,1.));r=U(r,wheel(p-vec3(-.71,.31,0),.098,-1.));
  // 앞: 캘리퍼 · 포크 · 흙받기
  q=m-vec3(.612,.375,.088);q.xy=R(.5)*q.xy;r=A(r,rb(q,vec3(.030,.056,.024),.012),24.);r=A(r,cz(vec3(q.x,abs(q.y)-.026,q.z-.024),.012,.004),23.);
  r=A(r,cz(m-vec3(.71,.31,.105),.030,.018)-.005,25.);r=A(r,cap(m,vec3(.705,.32,.112),vec3(.640,.475,.112),.030),25.);r=A(r,cap(m,vec3(.640,.475,.112),vec3(.50,.80,.112),.025),23.);
  q=p-vec3(.71,.31,0);float an=atan(q.y,q.x),l=length(q.xy);d=max(abs(length(vec2(l,q.z*.62))-.338)-.007,az-.088);d=max(d,max(.80-an,an-2.55));vec2 f=vec2(q.x+.105,q.y-.20);d=min(d,max(max(abs(f.x+f.y*.42)-.060,abs(f.y)-.13),abs(az-.088)-.007));r=A(r,d*.75,33.);
  // 뒤: 스윙암 · 체인 · 완충기
  r=A(r,rb(vec3((m-vec3(-.715,.31,.128)).xy,m.z-.128),vec3(.055,.038,.016),.012),25.);float t=clamp((p.x+.72)/.50,0.,1.);r=A(r,rb(vec3(p.x+.47,p.y-mix(.315,.42,t),az-.122),vec3(.26,mix(.026,.050,t),.018),.010)*.85,25.);r=A(r,cz(m-vec3(-.715,.31,.150),.022,.008)-.004,23.);
  r=A(r,max(abs(p.y-mix(.365,.445,t))-.008,max(az-.150,.142-az))+max(abs(p.x+.46)-.25,0.),24.);
  q=p-vec3(-.36,.56,0);q.xy=R(.32)*q.xy;if(length(q)<.3){r=A(r,cy(q,.020,.13),23.);r=A(r,(length(vec2(length(q.xz)-.042,(fract(q.y/.034)-.5)*.034))-.009)*.8+max(abs(q.y)-.095,0.),35.);}
  // 엔진 · 프레임
  d=rb(p-vec3(-.06,.48,0),vec3(.25,.16,.130),.03);r=A(r,d,25.);q=p-vec3(.05,.60,0);q.xy=R(-.35)*q.xy;d=rb(q,vec3(.13,.13,.120),.02)+.007*sin(q.y*150.);r=A(r,d*.75,25.);
  q=m-vec3(-.115,.405,.150);l=length(q.xy);an=atan(q.y,q.x);r=A(r,cz(q,.105,.018)-.008,37.);r=A(r,(length(vec2(l-.088,q.z-.026))-.006),23.);r=A(r,cz(q-vec3(0,0,.024),.056,.010)-.005,25.);{float s=2.*PI/7.,b=mod(an+s*.5,s)-s*.5;r=A(r,length(vec3(cos(b)*l-.100,sin(b)*l,q.z-.028))-.009,23.);}
  q=m-vec3(-.265,.375,.140);r=A(r,cz(q,.050,.016)-.007,25.);r=A(r,cz(q-vec3(0,0,.02),.020,.006)-.003,23.);
  r=A(r,rb(vec3(R(.62)*(m.xy-vec2(-.13,.590)),m.z-.150),vec3(.235,.040,.018),.014),36.);r=A(r,rb(vec3(R(-1.35)*(m.xy-vec2(-.315,.440)),m.z-.140),vec3(.115,.040,.018),.014),36.);r=A(r,cz(m-vec3(-.31,.375,.158),.026,.008)-.004,23.);
  r=A(r,cap(m,vec3(-.27,.63,.09),vec3(-.70,.92,.06),.014),25.);r=A(r,cap(m,vec3(-.33,.50,.09),vec3(-.52,.83,.075),.012),25.);r=A(r,cap(m,vec3(-.20,.62,.165),vec3(.0,.44,.165),.009),25.);
  // 발판
  q=m-vec3(-.365,.455,.160);d=max(abs(q.x*.8+q.y*.35)-.022,abs(q.y)-.085);r=A(r,max(d,abs(q.z)-.007)-.003,23.);r=A(r,cap(m,vec3(-.375,.395,.16),vec3(-.375,.395,.235),.011),23.);r=A(r,cap(m,vec3(-.35,.40,.185),vec3(-.235,.385,.185),.007),23.);
  // 배기: 앞 파이프 넷 · 소음기
  for(int i=0;i<2;i++){float z=.035+.062*float(i);r=A(r,smn(cap(m,vec3(.20,.56,z),vec3(.385,.47,z),.022),cap(m,vec3(.385,.47,z),vec3(.335,.24,z),.022),.03),34.);}
  if(p.z>0.){r=A(r,cap(p,vec3(-.30,.235,.09),vec3(-.415,.310,.195),.034),34.);q=p-vec3(-.580,.405,.205);q.xy=R(-.50)*q.xy;d=max(length(q.yz*vec2(1.,1.2))-.066-.012*smoothstep(.2,-.2,q.x),abs(q.x)-.205)-.006;r=A(r,d*.8,38.);r=A(r,max(length(q.yz*vec2(1.,1.2))-.079,abs(q.x+.196)-.020)-.004,23.);r=A(r,max(length(q.yz)-.045,abs(q.x+.22)-.008),21.);r=A(r,max(length(q.yz*vec2(1.,1.2))-.076,abs(q.x-.155)-.010)-.003,23.);}
  // 아래 카울
  float w=.185-.11*smoothstep(.34,.13,p.y)-.05*smoothstep(.28,.48,p.x)-.03*smoothstep(-.2,-.46,p.x);
  float g=pg(p.xy,vec2[8](vec2(.435,.485),vec2(.375,.235),vec2(.235,.125),vec2(-.40,.150),vec2(-.47,.215),vec2(-.12,.285),vec2(.02,.400),vec2(.10,.520)));d=slab(g-.006,p.z,w,.035);
  q=vec3(R(-.95)*(m.xy-vec2(.245,.345)),m.z-w-.01);d=max(d,-rb(q,vec3(.075,.016,.035),.008));q.y+=.050;d=max(d,-rb(q,vec3(.055,.014,.035),.008));r=A(r,d,32.);
  // 옆 카울: 바깥 겹이 도드라지고, 뒤쪽은 공기 구멍
  w=.232-.115*smoothstep(.34,.74,p.x)-.035*smoothstep(.60,.40,p.y)-.03*smoothstep(.80,.94,p.y);
  g=pg(p.xy,vec2[8](vec2(.70,.800),vec2(.600,.655),vec2(.455,.500),vec2(.080,.480),vec2(-.050,.560),vec2(.030,.700),vec2(-.10,.835),vec2(.40,.900)));d=slab(g-.008,p.z,w,.045);
  float g2=pg(p.xy,vec2[8](vec2(.115,.545),vec2(.030,.590),vec2(.110,.690),vec2(.060,.745),vec2(.140,.765),vec2(.235,.705),vec2(.170,.640),vec2(.165,.570)));d=max(d,-max(g2,w-.050-az));r=A(r,d,20.);
  g=pg(p.xy,vec2[8](vec2(.69,.795),vec2(.52,.700),vec2(.30,.665),vec2(.255,.715),vec2(.10,.795),vec2(-.10,.835),vec2(.10,.875),vec2(.42,.880)));r=A(r,slab(g,p.z,w+.016,.030),31.);
  // 머리: 뾰족한 코, 길게 찢어진 전조등, 공기 흡입구
  w=.200-.135*smoothstep(.36,.86,p.x)-.05*smoothstep(.90,1.02,p.y);g=pg(p.xy,vec2[8](vec2(.850,.830),vec2(.800,.755),vec2(.620,.700),vec2(.400,.790),vec2(.300,.900),vec2(.430,.995),vec2(.620,.980),vec2(.780,.915)));d=slab(g-.008,p.z,w,.070);
  vec3 hl=vec3(R(.42)*(m.xy-vec2(.715,.850)),m.z-w-.002);d=max(d,-(rb(hl,vec3(.092,.020,.022),.010)));d=max(d,-rb(p-vec3(.850,.795,0),vec3(.05,.022,.034),.01));r=A(r,d,20.);r=A(r,rb(hl+vec3(0,0,.016),vec3(.082,.012,.006),.004),27.);
  // 바람막이
  d=ell(p-vec3(.400,.925,0),vec3(.360,.235,.125));d=max(d,-(p.y-.945-(.70-p.x)*.14));d=max(d,(.300-p.x)+(p.y-1.0)*.25);d=max(d,-(d+.012));r=A(r,d*.6,26.);
  // 계기판 · 핸들 · 거울
  r=A(r,rb(p-vec3(.40,.975,0),vec3(.03,.035,.065),.01),25.);r=A(r,cap(m,vec3(.42,.945,.07),vec3(.355,.945,.185),.018),25.);r=A(r,cap(m,vec3(.355,.945,.185),vec3(.300,.925,.325),.022),21.);r=A(r,cap(m,vec3(.298,.925,.330),vec3(.294,.923,.345),.024),22.);r=A(r,cap(m,vec3(.385,.945,.18),vec3(.365,.915,.320),.007),23.);r=A(r,cy(m-vec3(.415,.995,.135),.022,.022)-.004,25.);
  r=A(r,cap(m,vec3(.560,.985,.105),vec3(.490,1.075,.225),.011),25.);q=m-vec3(.470,1.100,.285);q.xz=R(-.35)*q.xz;q.xy=R(-.12)*q.xy;r=A(r,max(ell(q,vec3(.050,.046,.085)),-q.x-.022)*.8,37.);
  // 탱크 · 옆판
  float tk=ell(p-vec3(.095,.895,0),vec3(.300,.175,.178));tk=smx(tk,-(p.y-.775),.05);tk=smx(tk,-.170-p.x+(p.y-.80)*.45,.05);tk=smx(tk,p.x-.345,.06);tk=smx(tk,-(ell(m-vec3(-.075,.825,.205),vec3(.17,.085,.075))),.02);r=A(r,tk*.72,31.);r=A(r,cy(p-vec3(.12,1.070,0),.042,.006)-.004,23.);r=A(r,cy(p-vec3(.12,1.078,0),.022,.005)-.003,25.);
  g=pg(p.xy,vec2[8](vec2(-.36,.690),vec2(-.40,.790),vec2(-.16,.835),vec2(.02,.800),vec2(.10,.745),vec2(-.02,.690),vec2(-.14,.645),vec2(-.24,.660)));r=A(r,slab(g,p.z,.158,.030),20.);
  // 안장 · 꼬리
  float se=pg(p.xy,vec2[8](vec2(-.10,.800),vec2(-.15,.862),vec2(-.27,.850),vec2(-.43,.872),vec2(-.490,.935),vec2(-.53,.86),vec2(-.40,.800),vec2(-.22,.780)));r=A(r,slab(se-.008,p.z,.128,.035),28.);
  float tw=.140-.095*smoothstep(-.42,-.98,p.x);g=pg(p.xy,vec2[8](vec2(-.34,.730),vec2(-.40,.850),vec2(-.53,.965),vec2(-.90,1.085),vec2(-.965,1.045),vec2(-.86,.945),vec2(-.64,.825),vec2(-.48,.745)));d=slab(g-.006,p.z,tw,.030);r=A(r,d,31.);
  g=pg(p.xy,vec2[8](vec2(-.50,.880),vec2(-.525,.945),vec2(-.90,1.065),vec2(-.96,1.050),vec2(-.86,.990),vec2(-.74,.930),vec2(-.62,.885),vec2(-.56,.870)));r=A(r,slab(g,p.z,tw+.012,.020),20.);
  r=A(r,ell(p-vec3(-.670,.975,0),vec3(.185,.070,.092)),28.);r=A(r,rb(p-vec3(-.955,1.035,0),vec3(.012,.014,.040),.006),29.);
  return r;}
float sg(vec2 p,vec2 a,vec2 b,float w0,float w1){vec2 q=p-a,e=b-a;float t=dot(q,e)/dot(e,e);return max(abs(dot(q,normalize(vec2(-e.y,e.x))))-mix(w0,w1,clamp(t,0.,1.)),max(-t,t-1.)*length(e));} // 한쪽으로 가늘어지는 띠
void bikeMat(int m,vec3 p,vec3 n,inout vec3 c,inout float gl,inout float em){
  const int RED=0xf0443c;float s=sign(p.z);vec2 x=p.xy;
  if(m==20||m==31||m==32||m==33){c=hx(m==31?0x454a5a:m==32?0x363a48:0x3c404e);gl=m==33?.5:.85;float r=1e3;bool side=abs(n.z)>.30;
    if(m==20&&side){r=min(r,sg(x,vec2(.50,.545),vec2(.13,.500),.034,.003));r=min(r,sg(x,vec2(.60,.690),vec2(.33,.640),.013,.001));r=min(r,sg(x,vec2(-.90,1.052),vec2(-.52,.905),.020,.006));r=min(r,sg(x,vec2(-.36,.765),vec2(-.04,.735),.012,.002));}
    if(m==20&&p.x>.42&&p.y>.86)r=min(r,abs(abs(p.z)-.055-.09*(.80-p.x))-.011);
    if(m==31&&p.x>-.3){if(side)r=min(r,sg(x,vec2(.64,.800),vec2(.20,.800),.014,.002));if(p.y>.97)r=min(r,abs(abs(p.z)-.060)-.010);}
    if(m==32&&side){r=min(r,sg(x,vec2(.395,.330),vec2(.10,.440),.030,.002));r=min(r,p.y-.165-.03*step(.25,p.x));}
    if(m==33&&side)r=min(r,sg(x,vec2(.60,.55),vec2(.68,.42),.020,.003));
    if(r<0.)c=hx(RED);
    if(side&&m==20){vec2 u=vec2(s*(p.x-.355),-(p.y-.590))/.185+.5;if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))c=mix(c,vec3(1),tz(u,vec4(1024,832,128,128)).r);}
    if(side&&m==32){vec2 u=vec2(s*(p.x+.02),-(p.y-.225))/vec2(.30,.066)+.5;if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))c=mix(c,vec3(1),tz(u,vec4(1152,1056,512,96)).r);}}
  else if(m==21){c=hx(0x33343e);gl=.12;vec2 q=vec2(abs(p.x)-.71,p.y-.31);float l=length(q);if(p.y<.62&&abs(l-.216)<.0055)c=hx(RED);}
  else if(m==22){float a=atan(p.y-.31,p.x>0.?p.x-.71:p.x+.71);c=fract(a*5./(2.*PI)+.2)<.66||p.y>.7?hx(RED):hx(0x3a3d4a);gl=.7;}
  else if(m==23){c=hx(0xb8c0d0);gl=1.;vec2 q=vec2(p.x>0.?p.x-.71:p.x+.71,p.y-.31);float l=length(q),a=atan(q.y,q.x);if(l<.15&&l>.055){float k=p.x>0.?.121:.080;float b=abs(fract(a*16./(2.*PI)+(l>k?.5:0.))-.5);if(abs(abs(l-k)-.010)<.0065&&b<.20)c=hx(0x4c5162);}}
  else if(m==24){c=hx(0xe8b04c);gl=1.;}else if(m==25){c=hx(0x4a4e5e);gl=.55;}
  else if(m==26){c=hx(0x55607a);gl=1.;}else if(m==27){c=hx(0xf2f8ff);em=1.1;}else if(m==28){c=hx(0x2a2c37);gl=.12;}else if(m==29){c=hx(0xff4a44);em=.85;}
  else if(m==34){c=hx(0xc08a5c);gl=1.;}else if(m==35){c=hx(RED);gl=.5;}else if(m==36){c=hx(0x7c8498);gl=.7;}else if(m==37){c=hx(0x343743);gl=.7;}
  else if(m==38){c=hx(0x4a5062);gl=.8;}}
`;
const SCENE=`
const vec3 BP=vec3(-1.36,0.,1.42);const float BR=-.42;
vec3 toBike(vec3 p){p-=BP;p.xz=R(BR)*p.xz;return p;}
float tyreD(vec3 q,float w){float l=length(q.xz);vec2 u=abs(vec2(l-.235,q.y))-vec2(.085,w)+.045;float d=length(max(u,0.))+min(max(u.x,u.y),0.)-.045;float a=atan(q.z,q.x);if(l>.29)d+=.006*smoothstep(.3,.7,sin(a*30.+sign(q.y)*q.y*30.));d=min(d,max(abs(l-.150)-.004,abs(q.y)-w*.6));return d*.8;}
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0);float d;vec3 q;
  r=A(r,max(p.y+.0,-3.4-p.z),1.);
  // 왼쪽 건물 (차고가 뚫려 있다)
  float rb1=bx(p-vec3(-2.89,1.8,-1.4),vec3(2.11,1.8,1.4));float ho=max(max(abs(p.x+2.345)-1.005,p.y-2.10),-1.70-p.z);float corr=.010*clamp(sin(p.x*48.)*2.,-1.,1.);if(p.x>-.80)corr=.010*clamp(sin(p.z*48.)*2.,-1.,1.);
  d=max(rb1+(p.y<2.4?corr*step(-.3,-abs(p.z+.0)-.0):0.),-ho);r=A(r,d*.9,ho<.03?(p.z<-1.66?4.:5.):2.);
  if(p.z<.3&&p.z>-.4&&p.x<-.6){r=A(r,rb(p-vec3(-2.89,2.71,.05),vec3(2.13,.26,.07),.01),6.);
    r=A(r,rb(vec3(abs(p.x+2.345)-1.03,p.y-1.05,p.z-.02),vec3(.035,1.08,.045),.008),9.);r=A(r,rb(p-vec3(-2.345,2.13,.02),vec3(1.06,.045,.05),.01),9.);}
  // 말아 올린 셔터 · 천장등
  if(p.z<.2&&p.x<-1.2){r=A(r,(bx(p-vec3(-2.345,2.03,-.10),vec3(1.,.10,.02))+.008*sin(p.y*150.))*.6,12.);q=p-vec3(-2.3,2.055,-.95);r=A(r,rb(vec3(abs(q.x)-.45,q.yz),vec3(.36,.018,.045),.01),13.);
  // 작업대
  q=p-vec3(-2.62,0,-1.42);d=bx(q-vec3(0,.6,0),vec3(.72,.62,.30));if(d>.2)r=A(r,d,70.);else{r=A(r,rb(q-vec3(0,.90,0),vec3(.68,.025,.26),.01),70.);r=A(r,rb(vec3(abs(q.x)-.62,q.y-.44,abs(q.z)-.2),vec3(.025,.44,.025),.005),9.);r=A(r,rb(q-vec3(0,.3,0),vec3(.62,.015,.22),.005),9.);
    // 헬멧: 파란 별 무늬
    vec3 h=q-vec3(-.36,1.055,.04);float he=ell(h,vec3(.125,.135,.150));he=smx(he,-h.y-.10,.03);r=A(r,he*.8,71.);r=A(r,ell(h-vec3(0,.005,.022),vec3(.112,.060,.142)),76.);
    r=A(r,cy(q-vec3(-.12,1.0,.08),.035,.075)-.006,75.);r=A(r,rb(q-vec3(.02,.965,.06),vec3(.06,.04,.05),.008),24.);r=A(r,rb(q-vec3(.40,1.12,-.04),vec3(.19,.125,.015),.012),72.);r=A(r,rb(q-vec3(.40,.95,-.04),vec3(.05,.03,.04),.01),9.);}
  // 안쪽 상자
  q=p-vec3(-1.66,0,-1.36);d=rb(q-vec3(0,.23,0),vec3(.26,.23,.22),.02);r=A(r,d,74.);r=A(r,rb(q-vec3(.02,.60,0),vec3(.20,.14,.18),.02),77.);r=A(r,rb(vec3(q.x,abs(q.y-.23)-.21,q.z),vec3(.27,.025,.23),.01),9.);}
  // 공구함
  q=p-vec3(-2.76,0,.46);d=bx(q-vec3(0,.55,0),vec3(.34,.6,.26));if(d>.2)r=A(r,d,40.);else{float b=rb(q-vec3(0,.50,0),vec3(.29,.37,.21),.012);b=max(b,-(max(abs(fract((q.y-.16)/.118)-.5)*-.118+.055,max(abs(q.y-.51)-.35,.200-q.z))));r=A(r,b*.8,40.);float hy=(fract((q.y-.16)/.118)-.5)*.118;r=A(r,max(cap(vec3(q.x,hy,q.z),vec3(-.13,.010,.232),vec3(.13,.010,.232),.009),abs(q.y-.51)-.35),43.);
    r=A(r,rb(q-vec3(0,.895,0),vec3(.315,.022,.235),.012),41.);r=A(r,cz(vec3(abs(q.x)-.22,q.y-.065,abs(q.z)-.13),.055,.018)-.008,42.);r=A(r,cap(q,vec3(-.33,.80,-.12),vec3(-.33,.80,.14),.014),43.);
    r=A(r,rb(q-vec3(-.13,.945,-.02),vec3(.11,.028,.08),.015),75.);r=A(r,cy(q-vec3(.09,.985,.02),.030,.065)-.004,74.);vec3 e=q-vec3(.20,.928,.05);e.xz=R(.6)*e.xz;r=A(r,cap(e,vec3(-.09,0,0),vec3(.07,0,0),.011),43.);r=A(r,torz(e.xzy-vec3(.09,0,0),.022,.009),43.);
    // 초콜릿
    r=A(r,rb(q-vec3(.02,.935,.16),vec3(.05,.014,.022),.004),24.);}
  // 일정표
  q=p-vec3(-1.055,1.60,.03);if(p.z<.5&&abs(q.x)<.5){r=A(r,rb(q,vec3(.215,.285,.018),.004),14.);r=A(r,max(rb(q,vec3(.24,.31,.032),.008),-bx(q-vec3(0,0,.05),vec3(.208,.278,.05))),15.);
    vec3 e=q-vec3(0,.50,.06);r=A(r,cap(e,vec3(0,.05,-.10),vec3(0,.05,.05),.012),9.);r=A(r,abs(cone(e-vec3(0,-.03,.05),.10,.035,.09))-.004,9.);r=A(r,ell(e-vec3(0,-.03,.05),vec3(.045,.03,.045)),13.);}
  // 바이크와 스탠드
  q=toBike(p);d=bx(q-vec3(-.08,.60,0),vec3(1.12,.64,.40));if(d>.2)r=A(r,d,20.);else{r=U(r,bike(q));vec3 m=vec3(q.xy,abs(q.z));r=A(r,cap(m,vec3(-.71,.31,.15),vec3(-.60,.05,.20),.014),30.);r=A(r,cap(m,vec3(-.60,.05,.20),vec3(-1.05,.04,.20),.014),30.);r=A(r,cap(m,vec3(-1.05,.04,0),vec3(-1.05,.04,.20),.014),30.);r=A(r,cap(m,vec3(-.71,.31,.15),vec3(-.98,.04,.20),.012),30.);r=A(r,cz(m-vec3(-.60,.045,.22),.042,.012)-.004,42.);}
  // 오른쪽 건물
  d=bx(p-vec3(2.95,1.8,-1.4),vec3(2.0,1.8,1.4));float sh=max(max(abs(p.x-2.95)-.72,p.y-2.02),-.12-p.z);d=max(d,-sh);r=A(r,d,3.);
  if(p.z<.4&&p.x>.6){r=A(r,rb(p-vec3(2.95,2.71,.05),vec3(2.02,.26,.07),.01),7.);r=A(r,(bx(p-vec3(2.95,1.,-.09),vec3(.73,1.04,.02))+.010*cos(p.y*2.*PI/.105))*.7,8.);r=A(r,rb(vec3(abs(p.x-2.95)-.745,p.y-1.02,p.z-.01),vec3(.03,1.05,.04),.008),78.);r=A(r,rb(p-vec3(2.95,2.06,.01),vec3(.78,.035,.045),.008),78.);
    r=A(r,cap(p,vec3(1.03,0.,.05),vec3(1.03,2.45,.05),.032),86.);r=A(r,rb(vec3(p.x-1.03,mod(p.y,.8)-.4,p.z-.04),vec3(.045,.018,.045),.006),86.);}
  r=A(r,rb(p-vec3(-2.1,.03,.04),vec3(0.,0.,0.),0.),0.);
  float ke=min(rb(p-vec3(-1.06,.05,.04),vec3(.27,.06,.06),.015),rb(p-vec3(1.55,.05,.04),vec3(.60,.06,.06),.015));r=A(r,ke,11.);
  // 자판기
  q=p-vec3(1.74,0,.40);d=bx(q-vec3(0,.97,0),vec3(.44,1.,.34));if(d>.2)r=A(r,d,50.);else{float b=rb(q-vec3(0,.99,0),vec3(.41,.93,.30),.03);float ca=rb(q-vec3(-.085,1.17,.26),vec3(.275,.46,.20),.015);b=max(b,-ca);b=max(b,-rb(q-vec3(-.085,.44,.28),vec3(.24,.115,.10),.02));r=A(r,b,50.);
    r=A(r,rb(vec3(abs(q.x)-.30,q.y-.03,abs(q.z)-.2),vec3(.04,.04,.04),.01),42.);
    r=A(r,max(max(abs(ca-.004)-.010,abs(q.z-.302)-.012),-1.)*.9,43.);
    if(ca<.05){vec3 e=q-vec3(-.085,1.17,.0);float row=clamp(floor((e.y+.44)/.22),0.,3.);float cx=clamp(round(e.x/.078),-3.,3.);vec3 o=vec3(e.x-cx*.078,e.y+.44-row*.22-.072,e.z-.17);r=A(r,cy(o,.029,.055)-.004,53.);r=A(r,rb(vec3(e.x,e.y+.44-row*.22-.004,e.z-.16),vec3(.27,.007,.09),.002),54.);r=A(r,max(ca-.0,abs(q.z-.055)-.004),54.);}
    r=A(r,rb(q-vec3(.285,1.17,.298),vec3(.075,.235,.014),.006),55.);r=A(r,rb(q-vec3(0,1.765,.30),vec3(.36,.090,.016),.008),56.);r=A(r,rb(q-vec3(-.085,.50,.275),vec3(.235,.06,.006),.004),52.);vec3 e=q-vec3(-.10,.365,.25);r=A(r,cy(e,.034,.040)-.004,57.);}
  // 타이어 더미
  q=p-vec3(2.45,0,1.02);d=max(length(q.xz)-.34,q.y-.62);if(d>.2)r=A(r,d,60.);else{float i=clamp(floor(q.y/.198),0.,2.);r=A(r,tyreD(q-vec3(.012*sin(i*4.),.099+i*.198,.01*cos(i*3.)),.096),60.);}
  q=p-vec3(1.98,0,1.52);d=max(length(q.xz)-.34,q.y-.42);if(d>.2)r=A(r,d,61.);else{float i=clamp(floor(q.y/.198),0.,1.);r=A(r,tyreD(q-vec3(.014*sin(i*5.),.099+i*.198,0),.096),61.);}
  // 고깔
  q=p-vec3(1.30,0,1.86);if(length(q)>.8)r=A(r,length(q)-.6,62.);else{r=A(r,rb(q-vec3(0,.018,0),vec3(.165,.016,.165),.012),62.);r=A(r,cone(q-vec3(0,.03,0),.115,.026,.44)*.9-.006,62.);}
  // 기름통
  q=p-vec3(1.10,0,.42);q.xz=R(-.25)*q.xz;d=bx(q-vec3(0,.25,0),vec3(.2,.27,.12));if(d>.2)r=A(r,d,73.);else{float b=rb(q-vec3(0,.19,0),vec3(.155,.185,.075),.03);vec2 u=abs(q.xy-vec2(0,.18));b+=.007*smoothstep(.016,.006,abs(u.x-u.y*.9))*step(max(u.x,u.y),.12);r=A(r,b*.85,73.);r=A(r,cap(q,vec3(-.09,.43,0),vec3(.05,.43,0),.016),73.);r=A(r,cap(q,vec3(-.09,.43,0),vec3(-.10,.37,0),.016),73.);r=A(r,cap(q,vec3(.05,.43,0),vec3(.05,.37,0),.016),73.);r=A(r,cap(q,vec3(.10,.36,0),vec3(.135,.42,0),.026),42.);}
  // 골목: 담 · 철망 · 배관 · 실외기 · 창
  if(p.z<-.1&&p.x>-1.&&p.x<1.2){
    r=A(r,rb(p-vec3(.08,.20,-2.65),vec3(1.2,.22,.07),.01),84.);q=p-vec3(.08,.80,-2.65);vec2 u=R(PI*.25)*q.xy;float me=min(abs(mod(u.x,.075)-.0375),abs(mod(u.y,.075)-.0375));me=max(max(length(vec2(me,q.z))-.006,abs(q.y)-.40),abs(q.x)-1.2);r=A(r,me*.8,80.);r=A(r,cap(p,vec3(-1.2,1.21,-2.65),vec3(1.4,1.21,-2.65),.018),80.);r=A(r,cy(vec3(mod(p.x+.2,.58)-.29,p.y-.6,p.z+2.65),.020,.63),80.);r=A(r,rb(p-vec3(.12,.86,-2.60),vec3(.36,.10,.012),.004),81.);
    q=p-vec3(.95,2.05,-1.0);r=A(r,rb(q,vec3(.16,.20,.27),.02),85.);r=A(r,torz(q.zyx-vec3(0,0,-.165),.13,.010),9.);r=A(r,max(torz(q.zyx-vec3(0,0,-.165),.07,.006),-1.),9.);
    r=A(r,rb(p-vec3(-.78,1.72,-1.15),vec3(.03,.30,.24),.01),78.);r=A(r,rb(p-vec3(-.765,1.72,-1.15),vec3(.025,.26,.20),.004),87.);
    r=A(r,cap(p,vec3(-.73,0.,-.55),vec3(-.73,3.4,-.55),.028),86.);r=A(r,rb(p-vec3(.80,.16,-1.55),vec3(.13,.17,.20),.02),74.);r=A(r,rb(p-vec3(.82,.45,-1.60),vec3(.11,.12,.15),.02),77.);}
  else r=A(r,p.z<-.1?(p.x<0.?-.9-p.x:p.x-1.1)+.02:max(p.z+.02,.03),0.);
  // 깃발줄
  {float t=clamp((p.x+.80)/1.76,0.,1.);float y=mix(2.93,2.88,t)-.62*t*(1.-t);vec3 e=vec3(p.x,p.y-y,p.z+.28);if(p.x>-1.&&p.x<1.2){r=A(r,max(length(e.yz)-.006,abs(p.x-.08)-.9)*.8,83.);float i=floor(p.x/.17);float fx=p.x-(i+.5)*.17;float f=max(abs(fx)-.070*(1.+min(e.y,0.)/.17),max(e.y,-.17-e.y));f=max(f,abs(e.z+.02*sin(e.y*20.+i))-.004);r=A(r,f*.6,82.);}else r=A(r,length(e)-.05>.3?max(abs(p.x-.08)-.95,.05):.05,0.);}
  return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){
  gl=.0;em=0.;int m=int(id+.5);c=vec3(.5);vec3 q;
  if(m==1){vec2 u=vec2((p.x+3.5)/7.,p.z/5.25);c=p.z>.01?tz(u,vec4(0,512,1024,768)):hx(0x6a6f84);c*=.84+.34*n2(p.xz*vec2(75.,60.));if(p.z<0.&&p.x<-1.2)c=hx(0x767c92)*(.9+.2*n2(p.xz*30.));gl=.22;
    if(abs(p.z-.10)<.055){c=hx(0x3a3e52);if(fract(p.x/.055)<.4&&abs(p.z-.10)<.038)c=hx(0x14151f);}}
  else if(m==2){c=hx(0x4a5268);gl=.25;if(p.y<.14)c=hx(0x34384a);}
  else if(m==3){c=hx(0xe4e6f2);vec2 b=vec2(p.x>.96?p.x:p.z,p.y);if(fract(b.y/.30)<.035)c=hx(0xa8b0cc);if(p.x>.96&&abs(b.x-1.5)<.004)c=hx(0xa8b0cc);if(p.y<.62&&p.y>.50)c=hx(0x4a7ad8);c*=1.-.22*smoothstep(.45,.0,p.y)*n2(b*vec2(9.,5.));gl=.1;}
  else if(m==4)c=tz(vec2((p.x+3.35)/2.01,(2.1-p.y)/2.1),vec4(512,0,512,512));
  else if(m==5)c=hx(0x5a6078);
  else if(m==6){c=n.z>.5?tz(vec2((p.x+3.6)/2.82,(2.97-p.y)/.52),vec4(1024,0,900,160)):hx(0x2c3044);gl=.2;}
  else if(m==7){c=n.z>.5?tz(vec2((p.x-.95)/2.65,(2.97-p.y)/.52),vec4(1024,160,900,160)):hx(0x3f6fd0);gl=.2;}
  else if(m==8){c=tz(vec2((p.x-2.2)/1.4,(2.1-p.y)/2.1),vec4(1024,320,512,512));gl=.25;}
  else if(m==9){c=hx(0x4a4f64);gl=.5;}
  else if(m==11)c=hx(0xa8a8b8)*(.85+.3*n2(p.xy*40.));
  else if(m==12){c=hx(0x8c94ac);gl=.4;}else if(m==13){c=hx(0xfff2cc);em=1.15;}
  else if(m==14)c=tz(vec2((p.x+1.27)/.43,(1.885-p.y)/.57),vec4(1536,320,256,336));else if(m==15)c=hx(0x8a5a44)*(.8+.4*n2(p.xy*vec2(20.,60.)));
  else if((m>=20&&m<=29)||(m>=31&&m<=38))bikeMat(m,toBike(p),R3(n),c,gl,em);
  else if(m==30||m==73){c=hx(0xe4463e);gl=.5;}
  else if(m==40){c=hx(0xe0443e);gl=.55;q=p-vec3(-2.76,0,.46);vec2 u=(q.xy-vec2(-.21,.80))/vec2(.05,-.05)+.5;if(n.z>.5&&all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))c=mix(hx(0xfff4e4),hx(0x2a2c3a),tz(u,vec4(1024,832,128,128)).r);}
  else if(m==41){c=hx(0x5c647c);gl=.6;}else if(m==42){c=hx(0x2e303c);gl=.2;}else if(m==43){c=hx(0xc8cede);gl=1.;}
  else if(m==50){c=hx(0xe4463e);gl=.45;q=p-vec3(1.74,0,.40);if(q.y<.20)c=hx(0x9c2c34);if(n.z>.4&&abs(q.y-.255)<.012)c=hx(0xffe4cc);}
  else if(m==52){c=hx(0x4a5064);gl=.6;}else if(m==54){c=hx(0xf6eee0);em=.35;}
  else if(m==53){q=p-vec3(1.655,.73,0);float row=floor(q.y/.22),i=round((p.x-1.655)/.078);float h=h2(vec2(i+9.,row+2.));vec3 k[6]=vec3[6](hx(0xf06a5c),hx(0x5a94e8),hx(0xffd46a),hx(0x7cc89a),hx(0xfaf4ea),hx(0xc88a5a));c=k[int(h*5.99)];float y=fract(q.y/.22);if(abs(y-.36)<.05)c=mix(c,vec3(1),.75);if(y>.57)c=hx(0xd8dce8);em=.22;gl=.6;}
  else if(m==55){q=p-vec3(1.74,0,.40);c=tz(vec2((q.x-.21)/.15,(1.405-q.y)/.47),vec4(1792,384,64,200));em=.25;}
  else if(m==56){q=p-vec3(1.74,0,.40);c=tz(vec2((q.x+.36)/.72,(1.855-q.y)/.18),vec4(1792,320,256,64));em=.75;}
  else if(m==57)c=hx(0xe8b878);
  else if(m==60||m==61){vec3 o=m==60?vec3(2.45,0,1.02):vec3(1.98,0,1.52);q=p-o;float l=length(q.xz);c=hx(0x3c3e4a);gl=.15;if(n.y>.5&&abs(l-.215)<.014)c=m==60?hx(0xf0524a):hx(0xffd05a);if(l<.158)c=hx(0x22232c);float y=fract(q.y/.198);if(l>.29&&abs(y-.5)<.05)c=hx(0x4a4c5a);}
  else if(m==62){c=hx(0xff8440);if(p.y>.05&&(abs(p.y-.21)<.045||abs(p.y-.35)<.035))c=hx(0xfff6ee);gl=.2;}
  else if(m==70){c=hx(0xb88860)*(.8+.4*wood(p.zx));}
  else if(m==71){c=hx(0xf6f6fc);q=p-vec3(-2.98,1.055,-1.38);if(abs(q.x)<.035)c=hx(0x4a80e0);if(q.y<-.06)c=hx(0xe4463e);gl=.8;}
  else if(m==76){c=hx(0x36405c);gl=1.;}
  else if(m==72){q=p-vec3(-2.22,1.12,-1.46);c=n.z>.5&&abs(q.x)<.175&&abs(q.y)<.11?tz(vec2(q.x/.35+.5,.5-q.y/.22),vec4(1152,832,256,144)):hx(0x2a2c3a);em=n.z>.5?.8:0.;}
  else if(m==74){c=hx(0x4a80dc);gl=.3;}else if(m==77){c=hx(0x767e98);gl=.3;}else if(m==75){c=hx(0xf0f0f6);gl=.2;}
  else if(m==78){c=hx(0x8c98bc);gl=.4;}
  else if(m==80){c=hx(0x9a92a8);gl=.6;}else if(m==81){c=hx(0xe4463e);if(abs(p.y-.86)>.080)c=hx(0xfff4e4);else if(n.z>.5)c=tz(vec2((p.x+.24)/.72,(.945-p.y)/.17),vec4(1152,976,256,64));}
  else if(m==82){float i=mod(floor(p.x/.17),3.);c=i<.5?hx(0xf0524a):i<1.5?hx(0xfff6ea):hx(0x5a90f0);em=.12;}
  else if(m==83)c=hx(0x4a4058);else if(m==84){vec2 b=vec2(p.x/.2,p.y/.09);b.x+=mod(floor(b.y),2.)*.5;c=hx(0xb87a70)*(.8+.4*h2(floor(b)));if(fract(b.x)<.06||fract(b.y)<.12)c=hx(0xd8b8a8);}
  else if(m==85){c=hx(0xe0e2ee);gl=.2;}else if(m==86){c=hx(0x8a90a8);gl=.6;}else if(m==87){c=hx(0xffdc94);em=.95;if(abs(p.y-1.72)<.012||abs(p.z+1.15)<.012)c=hx(0x6a5060);}
}
vec3 env(vec3 r){vec3 c=mix(L(vec3(.40,.38,.50)),L(vec3(.62,.74,.98)),smoothstep(-.05,.7,r.y));c=mix(c,L(vec3(.20,.21,.30)),smoothstep(.0,-.25,r.y));c+=vec3(1.1,.6,.35)*exp(-8.*(r.y-.1)*(r.y-.1)*4.)*smoothstep(.1,-.9,r.z);c+=vec3(.9,.9,1.)*smoothstep(.86,.93,dot(r,normalize(vec3(-.45,.75,.5))));return c;}
struct Lt{vec3 p;vec3 c;float r;float k;};
const vec3 SUN=vec3(.1457,.3824,-.9124);
float sunS(vec3 p){float s=1.,t=.03;for(int i=0;i<140;i++){float h=map(p+SUN*t).x;s=min(s,.5+.5*h*34./t);if(s<.02||t>6.5)break;t+=clamp(h,.02,.30);}s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
bool metal(float i){return i==22.||i==34.||i==23.||i==24.||i==43.||i==26.||i==76.||i==80.||i==86.||i==41.;}
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 c,float gl,float id,bool full){
  float o=full?ao(p,n):.8;bool in_=p.z<-.02&&p.x<-1.3;
  vec3 am=mix(vec3(.23,.19,.24),vec3(.25,.31,.47),n.y*.5+.5);if(id==1.)am*=.80;if(in_)am*=.42;
  vec3 kd=normalize(vec3(-.45,.75,.80));vec3 s=am*o+vec3(.50,.46,.50)*(id==1.?.42:1.)*max(dot(n,kd),0.)*mix(.5,1.,o)*(in_?.35:1.);vec3 sp=vec3(.6,.62,.7)*pow(max(dot(n,normalize(kd+v)),0.),mix(8.,60.,gl))*gl*(in_?.2:.5);
  float nl=max(dot(n,SUN),0.);if(nl>0.&&p.z>-3.4){float sh=full?sunS(p+n*.012):1.;vec3 sc=vec3(1.,.64,.36)*3.6;s+=sc*nl*sh;sp+=sc*sh*gl*pow(max(dot(n,normalize(SUN+v)),0.),mix(6.,40.,gl))*.7;}
  // 역광 테두리
  s+=vec3(1.,.55,.42)*.55*pow(1.-max(dot(n,v),0.),3.)*max(0.,.35-n.z*.4+n.y*.6)*(in_?.0:1.)*o;
  Lt l[5];l[0]=Lt(vec3(-2.3,1.88,-.90),vec3(1.,.80,.55)*2.0,.95,7.);l[1]=Lt(vec3(-1.055,1.98,.24),vec3(1.,.76,.46)*.9,.45,8.);l[2]=Lt(vec3(1.66,1.2,1.02),vec3(1.,.82,.66)*.62,.55,8.);l[3]=Lt(vec3(-2.22,1.12,-1.2),vec3(.35,.9,1.)*.4,.35,8.);l[4]=Lt(vec3(-.62,1.7,-1.15),vec3(1.,.72,.40)*.5,.5,8.);
  for(int i=0;i<5;i++){vec3 d=l[i].p-p;float t=length(d);d/=t;float at=1./(1.+t*t/(l[i].r*l[i].r)*1.6);float a=max(dot(n,d),0.);if(at*a<.004)continue;float sh=full?shd(p+n*.012,d,t-.12,l[i].k):1.;s+=l[i].c*at*a*sh*1.5;sp+=l[i].c*at*sh*pow(max(dot(n,normalize(d+v)),0.),mix(10.,70.,gl))*gl*.6;}
  vec3 r=c*s+sp;vec3 e=env(reflect(-v,n))*(in_?.45:1.);float fr=pow(1.-max(dot(n,v),0.),4.);
  if(metal(id))r+=c*e*.62*o+e*fr*.3*o;else if(gl>.3)r+=e*(.05+.40*fr)*gl*o;
  return r;}
vec3 sky(vec3 rd){float k=750./max(-rd.z,.05);vec2 u=vec2(320.+rd.x*k,145.-rd.y*k);return tz((u-vec2(150.,-120.))/340.,vec4(0,0,512,512))*1.12;}
vec3 shade(vec3 ro,vec3 rd,vec2 h,out vec3 n,bool full){vec3 p=ro+rd*h.x;if(h.y<.5||p.z<-3.35){n=vec3(0,0,1);return sky(rd);}n=nor(p);vec3 c;float gl,em;mat(h.y,p,n,c,gl,em);vec3 r=lit(p,n,-rd,c,gl,h.y,full);return mix(r,c*1.08,clamp(em,0.,1.))+c*max(em-1.,0.);}
void main(){
  vec2 f=vec2(gl_FragCoord.x,528.*SS-gl_FragCoord.y)/SS;vec3 ro=vec3(0,1.55,7.5),rd=normalize(vec3((f.x-320.)/100.,1.55-(f.y-145.)/100.,0.)-ro);
  vec2 h=march(ro+rd*2.,rd,10.5,300);h.x+=2.;if(h.x>12.4)h.y=0.;vec3 n;vec3 c=shade(ro,rd,h,n,true);vec3 p=ro+rd*h.x;float id=h.y;if(id<.5||p.z<-3.35){id=200.;h.x=12.;}
  if(id==1.&&p.z>.2){vec2 u=(p.xz-vec2(-.28,1.72))/vec2(.62,.19);float m=length(u)+.35*(n2(p.xz*vec2(5.,9.))-.5);vec2 u2=(p.xz-vec2(.72,1.02))/vec2(.36,.10);m=min(m,length(u2)+.35*(n2(p.xz*vec2(6.,9.)+4.)-.5));
    if(m<1.){vec3 w=normalize(vec3((n2(p.xz*vec2(7.,30.))-.5)*.035,1.,(n2(p.xz*vec2(5.,26.)+8.)-.5)*.05)),r2=reflect(rd,w),o=p+vec3(0,.01,0);vec2 g=march(o,r2,9.,140);vec3 m2;if(g.x>8.9)g.y=0.;c=mix(c*.35,shade(o,r2,g,m2,false),.78);c+=smoothstep(.90,1.,m)*vec3(.10,.08,.08);}else if(m<1.12)c*=.72;}
  c*=1.42;c=c*(1.+c*.12)/(1.+c*.46);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  oC=vec4(c,id/255.);oN=vec4(n*.5+.5,clamp((h.x-2.)/10.,0.,1.));}`;
// 돌려 보기: 물건 하나를 받침 없이, 고정된 조명 아래에서 돌린다
export const SPIN=body=>`
uniform float ANG;
vec3 turn(vec3 p){p.xz=R(ANG)*p.xz;return p;}
${body}
vec3 env(vec3 r){vec3 c=mix(L(vec3(.34,.32,.44)),L(vec3(.72,.82,1.)),smoothstep(-.3,.8,r.y));c=mix(c,L(vec3(.24,.20,.32)),smoothstep(-.1,-.7,r.y));c+=vec3(1.15,1.1,1.05)*smoothstep(.80,.90,dot(r,normalize(vec3(-.75,.45,.55))));c+=vec3(1.,.62,.45)*.9*smoothstep(.55,1.,dot(r,normalize(vec3(.92,.10,.10))))*.7;c+=vec3(.7,.8,1.)*.6*smoothstep(.93,.96,dot(r,normalize(vec3(.35,.35,.85))));return c;}
void main(){
  vec2 f=vec2(gl_FragCoord.x,SZ*SS-gl_FragCoord.y)/SS;float e=ELEV;vec3 fw=vec3(0,-sin(e),-cos(e)),up=vec3(0,cos(e),-sin(e));vec3 ro=CEN+vec3(1,0,0)*(f.x-SZ*.5)/PPU-up*(f.y-SZ*.5)/PPU-fw*3.,rd=fw;
  vec2 h=march(ro,rd,6.,260);if(h.y<.5){oC=vec4(0);oN=vec4(.5,.5,1.,1.);return;}
  vec3 p=ro+rd*h.x,n=nor(p),c;float gl,em;mat(h.y,p,n,c,gl,em);float o=ao(p,n);vec3 v=-rd;
  vec3 kd=normalize(vec3(-.6,.8,.65));float sh=mix(.45,1.,shd(p+n*.012,kd,2.,8.));vec3 s=mix(vec3(.26,.22,.28),vec3(.40,.44,.58),n.y*.5+.5)*o+vec3(1.,.95,.92)*1.05*max(dot(n,kd),0.)*sh;s+=vec3(1.,.55,.40)*.7*pow(1.-max(dot(n,v),0.),2.5)*max(n.x,0.);
  vec3 r=c*s,q=env(reflect(-v,n));float fr=pow(1.-max(dot(n,v),0.),4.);bool me=MET(h.y);
  if(me)r=c*s*.32+c*q*.95*mix(.45,1.,o);else r+=q*(.06+.42*fr)*gl*o;r+=vec3(1.)*pow(max(dot(n,normalize(kd+v)),0.),mix(10.,70.,gl))*gl*(me?.8:.5)*sh;
  r=mix(r,c*1.08,clamp(em,0.,1.));r=r*(1.+r*.12)/(1.+r*.42);r=pow(clamp(r,0.,1.),vec3(1./2.2));
  oC=vec4(r,h.y/255.);oN=vec4(n*.5+.5,clamp((h.x-1.5)/3.,0.,1.));}`;
const BIKE=`#define SZ 192.
#define ELEV .20
#define PPU 84.
#define CEN vec3(-.06,.60,0)
#define MET(i) (i==22.||i==23.||i==24.||i==26.||i==34.)
vec2 map(vec3 p){p=turn(p);float d=bx(p-vec3(-.08,.60,0),vec3(1.10,.64,.40));if(d>.2)return vec2(d,0.);return bike(p);}`;
const CHAL=`#define SZ 192.
#define ELEV .30
#define PPU 76.
#define CEN vec3(0,1.06,0)
#define MET(i) (i==1.||i==2.)
float relief(vec3 p,float y0,float y1){float u=atan(p.z,p.x)/(2.*PI)+.5,v=(y1-p.y)/(y1-y0);if(v<0.||v>1.)return 0.;return texture(T,vec2(u*1024.,1536.+v*256.)/2048.).r;}
float bowl(float y){float t=clamp((y-1.06)/.98,0.,1.);return .13+.50*pow(t,.46)-.05*t*t+.045*smoothstep(.9,1.,t);} // 잔의 옆선
vec2 map(vec3 p){
  p=turn(p);vec2 r=vec2(1e3,0);float l=length(p.xz),a=atan(p.z,p.x),y=p.y;if(l>1.1)return vec2(l-.8,0.);
  // 받침: 여덟 꽃잎
  float lob=.045*abs(cos(a*4.));float R0=.56+lob;float ft=max(l-(.115+(R0-.115)*exp(-y*6.2)),max(-y,y-.62));r=A(r,(ft-.006)*.55,1.);r=A(r,(length(vec2(l-R0,y-.035))-.040)*.7,1.);
  float bd=length(vec2(l-(R0-.07),(y-.105)))-.020-.010*cos(a*40.);r=A(r,bd*.6,2.);
  float s=2.*PI/8.,ai=(floor(a/s)+.5)*s;vec3 g=p-vec3(cos(ai)*.34,.195,sin(ai)*.34);r=A(r,ell(g,vec3(.050,.032,.050)),3.);r=A(r,tor(g-vec3(0,-.005,0),.054,.010),2.);
  // 줄기와 마디
  float st=l-.072-.018*cos(a*8.+y*14.)*smoothstep(.45,.6,y);r=A(r,max(st,max(.35-y,y-1.12))*.6,1.);
  float kn=ell(p-vec3(0,.76,0),vec3(.215,.150,.215))-.014*abs(cos(a*6.));r=A(r,kn*.65,1.);s=2.*PI/6.;ai=(floor(a/s)+.5)*s;g=p-vec3(cos(ai)*.215,.76,sin(ai)*.215);r=A(r,length(g)-.052,4.);r=A(r,(length(vec2(length(g)-.056,dot(g,vec3(cos(ai),0,sin(ai)))-.006))-.012)*.8,2.);
  for(int i=0;i<2;i++)r=A(r,tor(p-vec3(0,i==0?.585:.935,0),.105,.026),2.);
  // 잔
  float ou=l-bowl(y);float rel=relief(p,1.30,1.90);float sh=max(max(ou*.72-.030*rel*smoothstep(1.28,1.34,y)*smoothstep(1.92,1.86,y),-(ou+.045)*.72),max(1.06-y,y-2.05));
  float pe=smoothstep(1.34,1.10,y)*.030*abs(cos(a*6.));sh=max(sh-pe,1.05-y);r=A(r,sh*.62,1.);
  r=A(r,tor(p-vec3(0,2.05,0),bowl(2.05)-.018,.026),2.);r=A(r,tor(p-vec3(0,1.30,0),bowl(1.30)+.008,.014),2.);r=A(r,tor(p-vec3(0,1.91,0),bowl(1.91)+.006,.012),2.);
  r=A(r,max(ou+.02,abs(y-1.90)-.01)*.7,5.);r=A(r,max(ou+.03,abs(y-1.09)-.04)*.7,1.);
  return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){p=turn(p);em=0.;gl=1.;int m=int(id+.5);c=hx(0xd4deee);
  if(m==1){float rel=relief(p,1.30,1.90);if(p.y>1.31&&p.y<1.90&&length(p.xz)>bowl(p.y)-.02)c=mix(hx(0x7c8cb4),hx(0xeef4ff),smoothstep(.30,.75,rel));}
  else if(m==2)c=hx(0xf0c878);else if(m==3)c=hx(0x3c6ad0);else if(m==4)c=hx(0xc83458);else if(m==5){c=hx(0x8c1c3a);}}`;
const BMAT=`
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){em=0.;gl=.3;c=vec3(.5);vec3 q=turn(p),m=turn(n);bikeMat(int(id+.5),q,m,c,gl,em);}`;
const HEAD=`#version 300 es
precision highp float;precision highp int;
layout(location=0)out vec4 oC;layout(location=1)out vec4 oN;
uniform sampler2D T;uniform float SS;
`,TOOL=ROOM.slice(ROOM.indexOf('vec3 nor(vec3 p)'),ROOM.indexOf('// 색 · 반짝임')).replace(/vec3 tx\(.*\n/,'');
const col=TOOL.slice(TOOL.indexOf('vec3 L(vec3 c)')),geo=TOOL.slice(0,TOOL.indexOf('vec3 L(vec3 c)'));
export const src=(scene,lib)=>{const i=scene.search(/\n(void mat|vec3 env|BMAT)/);return HEAD+PRIM+col+lib+(scene.includes('BP=')?'vec3 R3(vec3 n);\n':'')+scene.slice(0,i)+'\n'+(scene.includes('BP=')?'vec3 R3(vec3 n){n.xz=R(BR)*n.xz;return n;}\n':'')+geo+scene.slice(i)};

export const BOX={};
let A0;const at=()=>A0=A0||atlas();
export function paddock3d(){
  const grp=i=>({200:255,13:255,56:255,53:54,54:54,14:15,82:83,87:78,80:80,43:43})[i]||(i>=20&&i<30?i:i);
  const c=compose(render(src(SCENE,LIB),at(),W,H,2),W,H,2,grp,BOX),g=c.getContext('2d'),k=kit(g);
  for(const[x,y,z,r,al,q]of[[-2.3,1.95,-.9,95,.34,'#ffd9a0'],[-1.055,2.05,.15,50,.42,'#ffd090'],[1.66,1.25,.6,70,.26,'#ffd8b0'],[-2.22,1.12,-1.4,28,.3,'#70e0f0'],[.35,1.95,-3,120,.30,'#ffb080']]){const[u,v]=project(x,y,z);k.glow(q,u,v,r,al)}
  return pixelate(c,144,5)}
export function spinSheet(kind){const S=192,N=36,out=canvas(S*N,S),g=out.getContext('2d'),body=kind==='bike'?BIKE+BMAT:CHAL,s=src(SPIN(body),LIB);
  for(let i=0;i<N;i++)g.drawImage(compose(render(s,at(),S,S,3,{ANG:i/N*Math.PI*2+(kind==='bike'?.0:.4)}),S,S,3,i=>i),i*S,0);
  return pixelate(out,kind==='bike'?64:72,4)}
