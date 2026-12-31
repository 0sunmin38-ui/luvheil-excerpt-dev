import {paddock3d,spinSheet} from './paddock3d.js';
import {room3d,finish,art} from './room3d.js';
import {mirrorView} from './mirror3d.js';
import {pension3d,spinPension} from './pension3d.js';
import {peonies,madonna} from './paintings.js';
import {items} from './items.js';
import {spinKey} from './key3d.js';

const put=(name,c)=>{const p=document.createElement('pre');p.dataset.name=name;p.textContent=c.toDataURL('image/png');document.body.append(p)};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

/* ---------- 인물: src/cut/ 의 오려 낸 그림 (cut.swift) ---------- */
const load=n=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('못 읽음 '+n));im.src='src/'+n+'.png'});
const webp=(name,c)=>{const p=document.createElement('pre');p.dataset.name=name;p.textContent=c.toDataURL('image/webp',.92);document.body.append(p)};
// 방 빛에 맞춘 색: 로렌조는 녹빛, 이나는 파란빛을 덜고 밝은 곳을 조금 따뜻하게 (밝기는 그대로). k = 덜어 내는 세기, w = 따뜻한 정도
const TONE={
  lorenzo(r,g,b,k=.6){let e=g-(r+b)/2;if(e>0)g-=e*k;e=(g+b)/2-r;if(e>0){r+=e*k*.6;g-=e*k*.25;b-=e*k*.25}return[r,g,b,.7,12,-1,-7]},
  inah(r,g,b,k=.55){let e=(g+b)/2-r;if(e>0){r+=e*k;g-=e*k*.3;b-=e*k*.3}e=b-(r+g)/2;if(e>0)b-=e*k*.55;e=g-(r+b)/2;if(e>0)g-=e*k*1.3;return[r,g,b,.7,11,1,-6]}};
function tone(g,W,H,f){const im=g.getImageData(0,0,W,H),d=im.data,lum=(r,g,b)=>.3*r+.59*g+.11*b;
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const y=lum(d[i],d[i+1],d[i+2]);let[r,gg,b,w,x,p,q]=f(d[i],d[i+1],d[i+2]);w*=Math.min(1,y/200);r+=x*w;gg+=p*w;b+=q*w;const a=y-lum(r,gg,b);d[i]=r+a;d[i+1]=gg+a;d[i+2]=b+a}
  g.putImageData(im,0,0)}
async function cutOut(name,src,x,y,w,h,W,filter){const im=await load('cut/'+src),c=canvas(W,Math.round(W*h/w)),g=c.getContext('2d');g.imageSmoothingQuality='high';if(filter)g.filter=filter;g.drawImage(im,x,y,w,h,0,0,c.width,c.height);
  const t=TONE[name.split('-')[1]];if(t)tone(g,c.width,c.height,t);webp(name,c)}
// 초상화: [파일, x, y, 한 변]
const FACES={inah:['inah-4',300,0,724],lorenzo:['lorenzo-8',317,35,310],'lorenzo-blush':['lorenzo-coat',250,618,520],claudia:['claudia-2',95,15,740],nine:['nine-6',285,10,470],seoyun:['seoyun-2',135,0,740],yundo:['yundo-4',300,0,450]};
// 대화창 오른쪽에 서는 유저: [파일, x, y, w, h, 저장 폭]
const BUST={claudia:['claudia-2',35,45,905,979,800],inah:['inah-4',360,20,664,1004,600],seoyun:['seoyun-2',0,10,1024,1014,820]};
// 서 있는 모습: [파일, x, y, w, h, 저장 폭, 보정]
const STAND={lorenzo:['lorenzo-8',118,45,710,540,710],nine:['nine-6',62,0,920,765,920],yundo:['yundo-4',78,0,900,760,900]};

// ?only=이름,이름 이면 그것만 그린다
const only=(new URLSearchParams(location.search).get('only')||'').split(',').filter(Boolean),job=async(n,f)=>{if(!only.length||only.includes(n))await f()};
const CLOUD9=[82,78,96],YUN=[70,74,88],JOY=[84,70,80],toned=(n,tint,f,a)=>job(n,()=>{Tone.tint(tint);put(n,Tone.canvas(f(),a))});
try{
  for(const k in items)await toned('item-'+k,CLOUD9,items[k],.5);
  await toned('bg-cloud9',CLOUD9,paddock3d,.30);
  await toned('bg-yun',YUN,pension3d,.22);
  await job('bg-joy',async()=>{art.roses=peonies();art.mary=madonna();art.mirror=mirrorView();await toned('bg-joy',JOY,()=>finish(room3d()),.42)});
  for(const k of['bike','chalice'])await job('spin-'+k,()=>put('spin-'+k,spinSheet(k)));for(const k of['rings','bouquet'])await job('spin-'+k,()=>put('spin-'+k,spinPension(k)));
  await job('spin-key',()=>put('spin-key',spinKey()));
  for(const k in FACES){const[f,x,y,s]=FACES[k];await job('face-'+k,()=>cutOut('face-'+k,f,x,y,s,s,384))}for(const k in BUST)await job('bust-'+k,()=>cutOut('bust-'+k,...BUST[k]));for(const k in STAND)await job('stand-'+k,()=>cutOut('stand-'+k,...STAND[k]))}
catch(e){document.body.append('ERR '+e.stack)}
document.title='done';
