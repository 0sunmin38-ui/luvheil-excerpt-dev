/* 방 그림: 320×264. props: id, 누르는 자리(hit: x,y,w,h), y = 앞뒤를 가르는 바닥선, draw(g,t) */
(function(root){
'use strict';
const {R}=root.Sprites;
const sheet=(name,S,n=24)=>{const im=new Image();im.src='assets/spin-'+name+'.png?v=62';return{im,S,n}};
const SPIN={bike:sheet('bike',192,36),chalice:sheet('chalice',192,36),bouquet:sheet('bouquet',192,36),rings:sheet('rings',192,36)};

// 2배로 촘촘하게 구운 그림 (assets/, _bake/paddock3d.js · room3d.js 에서 만든다)
const art=n=>Object.assign(new Image(),{src:'assets/'+n+'.png?v=62'});

/* ---------- Cloud 9: 패독 뒷골목 ---------- */
const paddock={
  bg:art('bg-cloud9'),paint(){},
  props:[
   {id:'tools',hit:[0,104,33,30]},
   {id:'tyres',hit:[262,126,58,48]},
   {id:'vending',hit:[227,52,51,101]},
   {id:'board',hit:[95,54,24,32]},
   {id:'bike',hit:[8,102,127,72],spin:'bike'},
   {id:'alley',hit:[131,20,64,95]}],
  over(g,t){for(let i=0;i<14;i++){const x=(i*37+t*5)%90+118,y=60+((i*53-t*7)%110+110)%110;R(g,`rgba(255,236,200,${.35+.3*Math.sin(t*2+i)})`,Math.round(x*2)/2,Math.round(y*2)/2,.5,.5)}}};

/* ---------- Zoey: 로렌조의 침실 (그림은 _bake/room3d.js 한 장, 여기서는 움직이는 것만) ---------- */
const bedroom={
  bg:art('bg-joy'),paint(){},
  props:[ // 겹치는 곳은 앞에 적은 것이 먼저 눌린다
   {id:'cake',hit:[260,108,29,20]},
   {id:'table',hit:[81,139,46,38]},
   {id:'chalice',hit:[103,70,15,22],spin:'chalice'},
   {id:'clock',hit:[198,70,14,21]},
   {id:'sofa',hit:[0,101,118,65]},
   {id:'shelf',hit:[0,26,38,92]},
   {id:'window',hit:[24,8,98,95]},
   {id:'picture',hit:[220,26,88,37]},
   {id:'bed',hit:[234,77,86,102]},
   {id:'fire',hit:[95,91,132,68]}],
  over(g,t){
    // 눈: 창 안쪽에만
    for(let i=0;i<54;i++){const y=23+(i*17+t*(5+i%5*1.6))%90,x=48+((i*13+Math.sin(t*.7+i)*2.4+t*1.2)%50+50)%50,s=i%4?.5:1;if((x>72&&x<76.5)||(y>44&&y<49)||(y>76.5&&y<81.5)||y>101)continue;g.fillStyle='#f4f8ff';g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,s,s)}
    // 난롯불
    const f=(a,w,h,c)=>{g.fillStyle=c;for(let i=0;i<w*2;i++){const u=i/(w*2)*2-1,n=Math.max(.5,Math.round(h*2*(1-u*u)*(.62+.24*Math.sin(t*8+i*.4+a)+.14*Math.sin(t*13+i*.9)))/2);g.fillRect(160-w/2+i/2,145.5-n,.5,n)}};
    f(0,34,25,'#e0522f');f(2,25,18,'#ff9440');f(4,15,12,'#ffd866');f(5,7,6,'#fff4c4');
    // 촛불
    [[213.3,76.5],[219.5,80.5],[275.2,109.5]].forEach(([x,y],i)=>{const h=2.5+Math.round(Math.sin(t*7+i*2)*.9)/2;g.fillStyle='#ffb04a';g.fillRect(x-.5,y-h,1,h);g.fillStyle='#fff0b0';g.fillRect(x-.5,y-1,1,1)});
    const glow=(x,y,r,a,c='255,190,110')=>{const q=g.createRadialGradient(x,y,1,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
    g.save();g.globalCompositeOperation='screen';glow(160,140,96,.24+.05*Math.sin(t*7)+.03*Math.sin(t*11.3),'255,150,76');glow(275,110,18,.4+.06*Math.sin(t*9));glow(215,78,16,.3+.05*Math.sin(t*8));
    glow(234,100,34,.16);g.restore()}};

/* ---------- 昀: 동해가 보이는 겨울 펜션 (그림은 _bake/pension3d.js 한 장, 여기서는 움직이는 것만) ---------- */
const pension={
  bg:art('bg-yun'),paint(){},
  props:[ // 겹치는 곳은 앞에 적은 것이 먼저 눌린다
   {id:'flowers',hit:[27,96,37,40],spin:'bouquet'},
   {id:'scarf',hit:[65,109,20,24]},
   {id:'cat',hit:[251,101,38,70]},
   {id:'ring',hit:[291,111,28,18],spin:'rings'},
   {id:'pool',hit:[112,110,138,36]},
   {id:'sea',hit:[55,26,196,84]}],
  over(g,t){
    // 바다에 부서지는 아침 햇빛
    for(let i=0;i<26;i++){const k=Math.sin(t*(1.1+i%5*.23)+i*2.4);if(k<.25)continue;const u=(i*31%26)/26,y=74+u*34,x=114+Math.sin(i*7.1)*(2+u*11);if(x<107)continue;g.fillStyle=k>.7?'#fffdf0':'#ffeebe';g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,k>.7?2:1,.5)}
    // 온수 풀에서 오르는 김
    for(let i=0;i<18;i++){const k=(t*.09+i*.077*3.7)%1,x=138+(i*41%108)+Math.sin(t*.5+i*1.9)*4+k*5,y=126-k*34,r=9+k*17,a=.17*Math.sin(k*Math.PI);const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,Math.min(r*2,129-y+r))}
    // 창밖에만 내리는 눈
    for(let i=0;i<46;i++){const y=26+(i*19+t*(6+i%5*1.7))%102,x=55+((i*47+Math.sin(t*.7+i)*3-t*2)%208+208)%208,s=i%3?.5:1;if((x>98.5&&x<107)||(x>212.5&&x<221)||(y>94&&x<108)||(x>250&&y>98))continue;g.fillStyle='rgba(255,255,255,.92)';g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,s,s)}
    // 고양이가 눈을 깜빡인다
    if(t%4.6<.14||(t%13>6&&t%13<6.13)){g.fillStyle='#2b2b36';g.fillRect(259.5,114,4.5,4);g.fillRect(268,114,4.5,4);g.fillStyle='#5a5a6a';g.fillRect(260,116,3.5,.5);g.fillRect(268.5,116,3.5,.5)}}};

root.Rooms={cloud9:paddock,joy:bedroom,yun:pension};root.Spin=SPIN;
})(window);
