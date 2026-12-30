/* 昀 네 고양이: 웅크리고 앉은 장모 삼색 아기 고양이. 사진을 쓰지 않고, 몸을 덩어리로 나눠 털을 한 올씩 그린다.
   좌표는 방 배경의 픽셀, 바닥(앉는 자리)은 y 70 */
import {canvas,pixelate} from './paddock.js';
export const CAT={w:104,h:84};
export function hair(Z=6){
  const c=canvas(CAT.w*Z,CAT.h*Z),g=c.getContext('2d');let s=4711;const r=()=>(s=(s*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*r();g.scale(Z,Z);
  const nz=(x,y)=>Math.sin(x*.55+y*.21)*.5+Math.sin(x*.23-y*.47+1.7)*.5+Math.sin(x*1.1+y*.9)*.25;
  const W=[244,234,220],K=[66,54,50],B=[104,82,68],O=[214,146,90],D=[172,108,66],inE=(x,y,a,b,p,q)=>((x-a)/p)**2+((y-b)/q)**2+nz(x,y)*.30<1;
  // 삼색 얼룩은 경계를 섞는다: 검정에는 밤색 줄, 주황에는 짙은 줄
  const dk=(x,y)=>nz(x*1.7,y*2.1)+rr(-.4,.4)>.55?B:K,og=(x,y)=>nz(x*1.7,y*2.1)+rr(-.4,.4)>.5?D:O;
  const HX=35,HY=37,NX=31,NY=44;
  const head=(x,y)=>{const u=x+rr(-1.2,1.2),v=y+rr(-1.2,1.2);if(v>45+Math.abs(u-NX)*.10&&u<48)return W;if(Math.abs(u-NX-(44-v)*.10)<1.3+Math.max(0,v-36)*.55)return W;if(u<NX)return inE(u,v,20,30,7,7)?dk(x,y):og(x,y);return inE(u,v,46,43,5,5)||inE(u,v,39,27,4,5)?og(x,y):dk(x,y)};
  const body=(x,y)=>{const u=x+rr(-1.8,1.8),v=y+rr(-1.8,1.8);if(u<41&&v>50)return W;return inE(u,v,66,38,9,8)||inE(u,v,83,54,8,9)||inE(u,v,54,60,8,6)?og(x,y):inE(u,v,70,62,7,5)?W:dk(x,y)};
  const L=[-.52,-.62,.59];
  const lump=(X,Y,A,Bb,n,len,wid,dir,col,o={})=>{const P=[];for(let i=0;i<n;i++){const t=r()*6.2832,q=Math.sqrt(r()),ca=Math.cos(o.t||0),sa=Math.sin(o.t||0),u=Math.cos(t)*q,v=Math.sin(t)*q;P.push([X+u*A*ca-v*Bb*sa,Y+u*A*sa+v*Bb*ca,u,v,q])}
    P.sort((a,b)=>o.key?o.key(b[0],b[1])-o.key(a[0],a[1]):b[1]-a[1]);
    for(const[x,y,nx,ny,q]of P){const li=Math.max(0,nx*L[0]+ny*L[1]+Math.sqrt(Math.max(0,1-q*q))*L[2]),C=col(x,y),dark=C===K||C===B,k=(o.amb||.52)+.60*li+rr(-.12,.12),a=dir(x,y)+rr(-.30,.30),l=len*rr(.55,1.3),w=wid*rr(.7,1.2),b=rr(-.35,.35);
      const f=C.map((v,i)=>Math.max(0,Math.min(255,v*k+(dark?[22,17,14][i]*li*1.5:0)+(k<.8&&C===W?[8,3,4][i]:0))));
      const ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l,mx=x+Math.cos(a+b)*l*.55,my=y+Math.sin(a+b)*l*.55,px=-Math.sin(a)*w/2,py=Math.cos(a)*w/2;
      g.fillStyle=`rgb(${f.map(v=>v|0)})`;g.beginPath();g.moveTo(x+px,y+py);g.quadraticCurveTo(mx+px,my+py,ex,ey);g.quadraticCurveTo(mx-px,my-py,x-px,y-py);g.fill()}};
  // 동그랗게 웅크린 몸: 등에서 엉덩이로 흐르는 긴 털
  const flow=(x,y)=>Math.atan2((y-34)*1.1+7,(x-48)*.9);
  lump(64,50,25,17,3000,8.5,1.25,flow,body,{amb:.50,key:(x,y)=>(x-48)**2+(y-34)**2*1.3});
  lump(74,56,15,12,1300,7.5,1.2,(x,y)=>Math.atan2(y-46,x-66),body,{amb:.54,key:(x,y)=>(x-66)**2+(y-46)**2});
  // 가슴 솜털, 접어 넣은 앞발
  lump(37,58,13,9.5,1100,7.5,1.25,(x,y)=>Math.PI/2+(x-36)*-.055,(x,y)=>x>46+nz(x,y)*3?body(x,y):W,{amb:.62});
  lump(28,67,6,3.6,260,2.4,.9,()=>Math.PI*.9,()=>W,{amb:.66});lump(40.5,68,6.4,3.6,280,2.4,.9,()=>Math.PI*.9,(x,y)=>x>44?og(x,y):W,{amb:.66});
  // 몸 앞으로 감은 꼬리
  const T=[[91,58,5.5],[90,64,6.5],[83,68,6.8],[74,70,6.6],[65,70.5,6],[57,70,4.8],[51,69,3]];
  for(let i=0;i<T.length-1;i++){const p=T[i],q=T[i+1],a=Math.atan2(q[1]-p[1],q[0]-p[0]);for(let j=0;j<3;j++){const t=j/3,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,R=p[2]+(q[2]-p[2])*t;lump(x,y,R,R*.8,120,6.5,1.15,(u,v)=>a+((u-x)*-Math.sin(a)+(v-y)*Math.cos(a))/R*.7,(u,v)=>u<56?W:u<68?og(u,v):dk(u,v),{amb:.50})}}
  // 귀: 아기 고양이답게 크고 넓적하게
  const m=(a,b,t)=>a+(b-a)*t,ear=(x0,y0,tx,ty,x1,y1,col)=>{const cx=(x0+x1)/2,cy=(y0+y1)/2;g.fillStyle=`rgb(${K.map(v=>v*.9|0)})`;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(m(x0,tx,.5)-1,m(y0,ty,.5),tx,ty);g.quadraticCurveTo(m(x1,tx,.5)+1,m(y1,ty,.5),x1,y1);g.fill();g.fillStyle='#b98a80';g.beginPath();g.moveTo(m(x0,cx,.3),m(y0,cy,.3));g.lineTo(m(tx,cx,.2),m(ty,cy,.2));g.lineTo(m(x1,cx,.3),m(y1,cy,.3));g.fill();
    for(let i=0;i<110;i++){const t=r(),e=r()<.5,ax=e?m(x0,tx,t):m(x1,tx,t),ay=e?m(y0,ty,t):m(y1,ty,t),a=Math.atan2(ty-cy,tx-cx)+rr(-.5,.5),l=rr(1.6,3.6),k=rr(.7,1.15),C=col(ax,ay);g.strokeStyle=`rgb(${C.map(v=>Math.min(255,v*k+6)|0)})`;g.lineWidth=.9;g.beginPath();g.moveTo(ax,ay);g.lineTo(ax+Math.cos(a)*l,ay+Math.sin(a)*l);g.stroke()}
    for(let i=0;i<36;i++){const bx=m(x0,x1,rr(.2,.8)),by=m(y0,y1,.5)+1,a=Math.atan2(ty-by,tx-bx)+rr(-.45,.45),l=rr(4,9);g.strokeStyle=`rgba(${W.map(v=>v*rr(.8,1)|0)},.9)`;g.lineWidth=.7;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+Math.cos(a)*l,by+Math.sin(a)*l);g.stroke()}};
  ear(17.5,33,16,14,30,24.5,og);ear(38,24,51.5,14.5,51.5,35,dk);
  // 크고 둥근 머리: 코에서 바깥으로 퍼지는 솜털
  const hd=(x,y)=>Math.atan2(y-NY,x-NX),ky=(x,y)=>(x-NX)**2+(y-NY)**2;
  lump(HX,HY,18,14.5,1700,6,1.1,hd,head,{amb:.56,key:ky});lump(HX-.5,HY,15,12,1700,3.4,.9,hd,head,{amb:.60,key:ky});
  lump(NX+3.4,47.6,4,3,220,2.2,.8,()=>.5,()=>W,{amb:.68});lump(NX-3,47.4,3.7,3,220,2.2,.8,()=>Math.PI-.5,()=>W,{amb:.68});lump(NX,50.6,2.7,1.7,100,1.6,.8,()=>Math.PI/2,()=>W,{amb:.60});
  return c}
export function catArt(){
  const b=hair(6),c=canvas(CAT.w,CAT.h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(b,0,0,CAT.w,CAT.h);
  const d=g.getImageData(0,0,CAT.w,CAT.h),a=d.data,o=a.slice(),on=(x,y)=>x>=0&&y>=0&&x<CAT.w&&y<CAT.h&&o[(y*CAT.w+x)*4+3]>120;
  for(let y=0;y<CAT.h;y++)for(let x=0;x<CAT.w;x++){const i=(y*CAT.w+x)*4;if(!on(x,y)){a[i+3]=0;continue}a[i+3]=255;if(!on(x-1,y)||!on(x+1,y)||!on(x,y-1)||!on(x,y+1))for(let k=0;k<3;k++)a[i+k]=a[i+k]*.66+[34,24,30][k]*.24}
  g.putImageData(d,0,0);pixelate(c,52,5);
  // 눈 · 코 · 입은 도트로 직접 찍는다. 아기 고양이라 눈동자가 크다
  const R=(q,x,y,w=1,h=1)=>{g.fillStyle=q;g.fillRect(x,y,w,h)};
  // 8×7 눈: 윗눈꺼풀은 짙고 살짝 내려오고, 아래는 둥글다. 눈동자는 크게, 반짝임은 하나. f = 바깥쪽 방향, rim = 눈 밑의 밝은 털
  const eye=(x,y,f,rim)=>{const X=(a,w)=>f>0?x+a:x+8-a-w,E=(q,a,b,w,h)=>R(q,X(a,w),y+b,w,h);
    g.globalAlpha=.55;E(rim,1,7,6);E(rim,2,-1,4);E(rim,-1,3,1,3);g.globalAlpha=1;
    E('#1d1613',1,0,6);E('#1d1613',0,1,8,4);E('#1d1613',1,5,6);E('#1d1613',2,6,4);E('#1d1613',7,0,1); // 눈꼬리가 바깥으로 살짝 올라간다
    E('#8a9450',1,2,6,1);E('#a5af60',1,3,6,2);E('#c2ca7e',2,5,4);
    R('#120e0e',x+2,y+1,4,4);R('#120e0e',x+3,y+5,2);R('#fffef8',x+2,y+1,2,2)};
  eye(19,36,-1,'#f0d2ac');eye(35,36,1,'#c9a886');
  R('#d08a80',30,44,3);R('#b56c66',31,45);R('#7a564e',31,46);R('#7a564e',29,47,2);R('#7a564e',32,47,2);
  g.strokeStyle='rgba(255,250,240,.75)';g.lineWidth=.7;for(const[x,y,u,v]of[[27,47,13,44],[27,48.5,12,49.5],[36,47,52,45],[36,48.5,53,50.5]]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,(y+v)/2-1.2,u,v);g.stroke()}
  return c}
