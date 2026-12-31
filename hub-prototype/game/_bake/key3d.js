/* 몬텔루체의 황동 열쇠, 돌려 보기 그림. 성배(paddock3d.js 의 CHAL)와 같은 방법으로 찍는다. 손잡이 문장: 월계수 잎에 둘러싸인 M */
import {canvas,pixelate} from './paddock.js';
import {render,compose} from './room3d.js';
import {LIB,SPIN,src} from './paddock3d.js';

// 문장의 높낮이 (0,0,512,512): 밝을수록 도드라진 곳
function crest(){const c=canvas(2048,2048),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,2048,2048);g.filter='blur(4px)';g.fillStyle=g.strokeStyle='#fff';
  g.textAlign='center';g.textBaseline='middle';g.font='700 215px Georgia,"Times New Roman",serif';g.fillText('M',256,256);
  for(const s of[1,-1]){g.lineWidth=9;g.beginPath();for(let i=0;i<=20;i++){const a=Math.PI/2-s*(.08+i/20*2.55);g.lineTo(256+Math.cos(a)*172,256+Math.sin(a)*172)}g.stroke();
    for(let i=0;i<8;i++){const a=Math.PI/2-s*(.28+i*.33);for(const o of[1,-1]){g.save();g.translate(256+Math.cos(a)*(172+o*20),256+Math.sin(a)*(172+o*20));g.rotate(a-s*(Math.PI/2)+s*o*.55);g.beginPath();g.ellipse(0,0,34,12,0,0,7);g.fill();g.restore()}}}
  return c}

const KEY=`#define SZ 192.
#define ELEV .16
#define PPU 76.
#define CEN vec3(.02,1.02,0)
#define MET(i) (i==1.||i==2.)
float rel(vec3 q){vec2 u=vec2(q.x*(q.z<0.?-1.:1.),-q.y)/1.02+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;return texture(T,u*512./2048.).r;}
vec2 map(vec3 p){
  p=turn(p);vec2 r=vec2(1e3,0);if(length(p-vec3(0,1.02,0))>1.5)return vec2(length(p-vec3(0,1.02,0))-1.35,0.);
  vec3 q=p-vec3(0,1.60,0);float l=length(q.xy);
  r=A(r,max(l-.50,abs(q.z)-.050-.034*rel(q))*.6,1.);r=A(r,(length(vec2(l-.50,q.z))-.052)*.9,2.);
  r=A(r,cy(p-vec3(0,1.035,0),.125,.030)-.018,2.);r=A(r,cy(p-vec3(0,.935,0),.090,.022)-.016,2.);
  r=A(r,cap(p,vec3(0,1.12,0),vec3(0,.02,0),.066),2.);r=A(r,cy(p-vec3(0,.50,0),.080,.014)-.012,2.);r=A(r,length(p-vec3(0,-.02,0))-.088,2.);
  q=p-vec3(.235,.225,0);float d=rb(q,vec3(.185,.185,.034),.010);d=max(d,-bx(q-vec3(.10,.0,0),vec3(.045,.075,.2)));d=max(d,-bx(q-vec3(.17,.125,0),vec3(.05,.022,.2)));d=max(d,-bx(q-vec3(.17,-.125,0),vec3(.05,.022,.2)));d=max(d,-bx(q-vec3(-.03,-.17,0),vec3(.022,.06,.2)));r=A(r,d*.8,2.);
  return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){p=turn(p);em=0.;gl=.8;c=hx(0xd0a45c);
  float w=sin(p.x*9.+p.y*5.)*sin(p.y*7.-p.z*11.)*.5+.5;c=mix(c,hx(0x8f6a3c),w*.55);
  if(id<1.5){float h=rel(p-vec3(0,1.60,0));c=mix(hx(0x4e3826),hx(0xe2bc74),smoothstep(.15,.75,h));}}`;

export function spinKey(){const S=192,N=36,out=canvas(S*N,S),g=out.getContext('2d'),s=src(SPIN(KEY),LIB),a=crest();
  for(let i=0;i<N;i++)g.drawImage(compose(render(s,a,S,S,3,{ANG:i/N*Math.PI*2+.18}),S,S,3,i=>i),i*S,0);
  return pixelate(out,56,4)}
