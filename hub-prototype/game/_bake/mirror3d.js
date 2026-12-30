/* 조이 방 거울에 비친 맞은편 벽: 상아색 문, 샹들리에, 벽등, 흰 장미 화병. 따로 입체로 찍어 room3d.js 의 거울 안에 넣는다 */
import {canvas} from './paddock.js';
import {render,atlas} from './room3d.js';
import {src} from './paddock3d.js';
const SCENE=`
vec3 roP(int i){float f=float(i),a=f*2.39996,q=sqrt((f+.5)/11.)*.135;return vec3(cos(a)*q,.40-q*q*3.2+.02*sin(f*4.),sin(a)*q);}
vec2 map(vec3 p){
  vec2 r=vec2(p.z,1.);vec3 m=vec3(abs(p.x),p.yz),q;float d;
  r=A(r,3.06-p.y,8.);r=A(r,min(rb(vec3(0,p.y-2.98,p.z-.05),vec3(9.,.07,.10),.03),rb(vec3(0,p.y-2.87,p.z-.02),vec3(9.,.025,.04),.012)),2.);
  // 허리 벽판
  if(p.y<1.1&&p.z<.3){d=max(abs(p.z)-.03,p.y-.84);float x=mod(p.x+.02,.56)-.28,in_=max(abs(x)-.20,abs(p.y-.46)-.26);d=max(d,-max(in_,.012-p.z));d=min(d,rb(vec3(0,p.y-.86,p.z-.02),vec3(9.,.026,.045),.012));r=A(r,d,13.);}
  // 두 짝 문과 문틀
  if(p.z<.4&&m.x<.9){
    d=rb(p-vec3(0,1.08,.01),vec3(.455,1.10,.035),.004);d=max(d,-max(abs(p.x)-.004,-(p.z-.02)));
    for(int i=0;i<2;i++){vec3 e=m-(i==0?vec3(.235,1.52,.045):vec3(.235,.62,.045));vec2 h=i==0?vec2(.145,.50):vec2(.145,.26);float o=max(abs(e.x)-h.x,abs(e.y)-h.y);d=max(d,-max(o,.004-e.z));d=min(d,max(o+.045,abs(e.z)-.010)-.004);r=A(r,length(vec2(o,e.z))-.011,4.);}
    r=A(r,d,3.);r=A(r,length(m-vec3(.045,1.08,.085))-.024,4.);r=A(r,rb(m-vec3(.045,1.08,.05),vec3(.018,.075,.008),.006),4.);
    float px=abs(m.x-.545);d=rb(vec3(px,p.y-1.1,p.z-.03),vec3(.072,1.13,.05),.008)+.006*step(abs(px-.03),.010);d=min(d,rb(p-vec3(0,2.30,.05),vec3(.66,.075,.065),.01));d=min(d,rb(p-vec3(0,2.40,.07),vec3(.71,.026,.095),.012));r=A(r,d,2.);
    q=p-vec3(0,2.30,.12);float sh=ell(q,vec3(.10,.055,.03))+.006*cos(atan(q.x,q.y+.04)*14.);r=A(r,sh*.6,4.);vec2 u=vec2(m.x-.19,q.y);r=A(r,torz(vec3(u,q.z),.038,.010),4.);u=vec2(m.x-.29,q.y);r=A(r,torz(vec3(u,q.z),.026,.009),4.);}
  // 벽등
  q=vec3(m.x-.98,p.y-2.03,p.z-.13);if(length(q)<.4){r=A(r,ell(q-vec3(0,-.17,-.10),vec3(.045,.085,.025)),4.);r=A(r,cap(q,vec3(0,-.17,-.09),vec3(0,-.13,.02),.010),4.);r=A(r,cap(q,vec3(0,-.13,.02),vec3(0,-.03,0),.012),4.);r=A(r,abs(cone(q-vec3(0,-.05,0),.095,.055,.16))-.003,7.);}else r=A(r,length(q)-.3,4.);
  // 화병 탁자와 흰 장미
  q=m-vec3(.98,0,.34);d=length((q-vec3(0,.9,0))*vec3(1.3,.8,1.3))-.62;if(d>.15)r=A(r,d*.7,11.);else{
    r=A(r,cy(q-vec3(0,.92,0),.20,.016)-.008,12.);r=A(r,max(length(q.xz)-.05-.05*exp(-pow((q.y-.70)*9.,2.)),max(-q.y,q.y-.92))*.7,12.);r=A(r,tor(q-vec3(0,.90,0),.195,.010),4.);
    vec3 v=q-vec3(0,.94,0);float l=length(v.xz),y=v.y;float pr=.045+.060*smoothstep(.0,.13,y)*smoothstep(.29,.13,y)+.035*smoothstep(.20,.30,y);r=A(r,max(l-pr,max(-y,y-.30))*.6,11.);r=A(r,tor(v-vec3(0,.10,0),.100,.007),4.);
    for(int i=0;i<11;i++){vec3 e=v-roP(i);float k=length(e)-.060;if(k>.03){r=A(r,k-.01,9.);continue;}float an=atan(e.z,e.x),le=length(e.xz);r=A(r,(k+.008*sin(le*170.+an*2.))*.6,9.);}
    for(int i=0;i<8;i++){float f=float(i)*.785+.3;vec3 e=v-vec3(cos(f)*.175,.355+.05*sin(f*3.),sin(f)*.175);e.xz=R(f)*e.xz;e.xy=R(.5)*e.xy;r=A(r,ell(e,vec3(.075,.008,.030))*.8,10.);}}
  // 샹들리에
  q=p-vec3(0,2.60,1.55);d=max(length(q.xz)-.50,abs(q.y-.1)-.42);if(d>.15)r=A(r,d,4.);else{
    r=A(r,length(q.xz)-.008,4.);float l=length(q.xz);r=A(r,ell(q-vec3(0,.0,0),vec3(.055,.085,.055)),4.);r=A(r,ell(q-vec3(0,.17,0),vec3(.035,.05,.035)),4.);r=A(r,ell(q-vec3(0,-.13,0),vec3(.040,.05,.040)),5.);
    float s=2.*PI/8.,a=atan(q.z,q.x);a=mod(a+s*.5,s)-s*.5;vec3 e=vec3(cos(a)*l,q.y,sin(a)*l);
    r=A(r,length(vec2(e.y+.05-.10*pow(max(e.x-.03,0.)/.36,2.)+.07*sin(e.x*8.5),e.z))*.7-.007+max(e.x-.38,0.),4.);r=A(r,cy(e-vec3(.375,.045,0),.036,.006)-.003,4.);r=A(r,cy(e-vec3(.375,.105,0),.013,.055),6.);r=A(r,ell(e-vec3(.375,.185,0),vec3(.012,.026,.012)),7.);
    for(int i=0;i<3;i++){float x=.14+.115*float(i);vec3 g=e-vec3(x,-.115-.035*sin(x*9.),0);r=A(r,ell(g,vec3(.013,.026,.013)),5.);}
    r=A(r,(length(vec2(l-.25,q.y+.055))-.007),4.);}
  return r;}
void mat(float id,vec3 p,vec3 n,out vec3 c,out float gl,out float em){
  gl=.1;em=0.;int m=int(id+.5);c=vec3(.5);
  if(m==1){vec2 u=fract(vec2(p.x+.32,-p.y)/vec2(.64,.80));c=tz(u,vec4(0,512,128,160));}
  else if(m==2){c=hx(0xf4eadb);gl=.3;}else if(m==3){c=hx(0xf6ecde);gl=.35;}else if(m==13){c=mix(hx(0x7a4a36),hx(0xa56e4a),wood(p.xy));gl=.3;}
  else if(m==4){c=hx(0xe6ad48);gl=1.;}else if(m==5){c=hx(0xe8f0ff);gl=1.;em=.35;}else if(m==6){c=hx(0xfff4e0);em=.5;}else if(m==7){c=hx(0xffe4ac);em=1.2;}
  else if(m==8)c=hx(0xf2e8dc);else if(m==9){vec3 q=vec3(abs(p.x)-.98,p.y-.94,p.z-.34);float b=1e3;vec3 e;for(int i=0;i<11;i++){vec3 k=q-roP(i);if(length(k)<b){b=length(k);e=k;}}c=mix(hx(0xf3c9bc),hx(0xfffaf2),smoothstep(.0,.05,length(e.xz)));}
  else if(m==10)c=hx(0x5a8a66);else if(m==11){c=hx(0x4f79ac);gl=.9;}else if(m==12){c=mix(hx(0x6a3c2a),hx(0x9a603f),wood(p.xz));gl=.6;}}
void main(){
  vec2 f=vec2(gl_FragCoord.x,512.*SS-gl_FragCoord.y)/SS;vec3 ro=vec3(0,1.80,5.6),rd=normalize(vec3((f.x-256.)/196.,2.02-(f.y-256.)/196.,0.)-ro);
  vec2 h=march(ro,rd,9.,220);vec3 p=ro+rd*h.x,n=nor(p),c;float gl,em;mat(h.y,p,n,c,gl,em);float o=ao(p,n);vec3 v=-rd;
  vec3 kd=normalize(vec3(-.3,.5,.9));vec3 s=mix(vec3(.30,.22,.22),vec3(.30,.32,.42),n.y*.5+.5)*o+vec3(.30,.28,.32)*max(dot(n,kd),0.),sp=vec3(0);
  vec3 l[3];l[0]=vec3(-.98,2.12,.42);l[1]=vec3(.98,2.12,.42);l[2]=vec3(0,2.62,2.05);
  for(int i=0;i<3;i++){vec3 d=l[i]-p;float t=length(d);d/=t;float at=i==2?1.15/(1.+t*t*.30):.75/(1.+t*t*2.4);float sh=shd(p+n*.012,d,t-.25,8.);float nl=max(dot(n,d),0.);s+=vec3(1.,.78,.52)*at*nl*mix(.35,1.,sh)*1.6;sp+=vec3(1.,.82,.6)*at*pow(max(dot(n,normalize(d+v)),0.),mix(8.,60.,gl))*gl;}
  vec3 r=c*s+sp*(h.y==4.?c*2.2:vec3(.55));if(h.y==4.||h.y==5.){vec3 q=reflect(-v,n);r+=c*(.35*smoothstep(-.3,.9,q.y)+.35*pow(max(0.,sin(q.x*5.+q.y*4.)),5.));}
  r=mix(r,c*1.1,clamp(em,0.,1.))+c*max(em-1.,0.);r=r*1.12;r=r*(1.+r*.12)/(1.+r*.50);r=pow(clamp(r,0.,1.),vec3(1./2.2));oC=vec4(r,h.y/255.);oN=vec4(n*.5+.5,.5);}`;
export function mirrorView(){const A=canvas(2048,2048);A.getContext('2d').drawImage(atlas(),0,0);
  const SS=2,N=512,[C]=render(src(SCENE,'vec3 tz(vec2 uv,vec4 r){return L(texture(T,(r.xy+clamp(uv,.004,.996)*r.zw)/2048.).rgb);}\n'),A,N,N,SS),big=canvas(N*SS,N*SS),g=big.getContext('2d'),im=g.createImageData(N*SS,N*SS);
  im.data.set(C);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;g.putImageData(im,0,0);const c=canvas(N,N),o=c.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(big,0,0,N,N);
  // 불빛 번짐
  const gl=(x,y,r,a)=>{const q=o.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,196,120,${a})`);q.addColorStop(1,'rgba(255,196,120,0)');o.globalCompositeOperation='screen';o.fillStyle=q;o.fillRect(0,0,N,N)};gl(64,255,110,.5);gl(448,255,110,.5);gl(256,60,190,.45);return c}
