import {paddock3d,spinSheet} from './paddock3d.js';
import {room3d,finish,art} from './room3d.js';
import {mirrorView} from './mirror3d.js';
import {pension3d,spinPension} from './pension3d.js';
import {peonies,madonna} from './paintings.js';
import {items} from './items.js';

const put=(name,c)=>{const p=document.createElement('pre');p.dataset.name=name;p.textContent=c.toDataURL('image/png');document.body.append(p)};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

/* ---------- 인물: src/cut/ 의 오려 낸 그림 (cut.swift) ---------- */
const load=n=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('못 읽음 '+n));im.src='src/'+n+'.png'});
const webp=(name,c)=>{const p=document.createElement('pre');p.dataset.name=name;p.textContent=c.toDataURL('image/webp',.92);document.body.append(p)};
async function cutOut(name,src,x,y,w,h,W,filter){const im=await load('cut/'+src),c=canvas(W,Math.round(W*h/w)),g=c.getContext('2d');g.imageSmoothingQuality='high';if(filter)g.filter=filter;g.drawImage(im,x,y,w,h,0,0,c.width,c.height);if(src==='yundo'){if(name==='stand-yundo')g.clearRect(c.width*.89,0,c.width,c.height*.7);
  const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const m=Math.max(a[i],a[i+2]);if(m<120&&a[i+1]>m)a[i+1]=m}g.putImageData(d,0,0)} // 원본의 초록 칠판이 머리끝에 비친 것을 뺀다
  webp(name,c)}
// 초상화: [파일, x, y, 한 변]
const FACES={inah:['inah-3',300,0,724],lorenzo:['lorenzo-coat',120,0,440],'lorenzo-blush':['lorenzo-coat',250,618,520],claudia:['claudia-2',95,15,740],nine:['nine-face',90,0,680],seoyun:['seoyun-2',135,0,740],yundo:['yundo',160,6,262]};
// 대화창 오른쪽에 서는 유저: [파일, x, y, w, h, 저장 폭]
const BUST={claudia:['claudia-2',35,45,905,979,800],inah:['inah-3',360,20,664,1004,600],seoyun:['seoyun-2',0,10,1024,1014,820]};
// 서 있는 모습: [파일, x, y, w, h, 저장 폭, 보정]
const STAND={lorenzo:['lorenzo',0,0,832,1216,832,'saturate(.74) brightness(1.05)'],nine:['nine',0,0,832,1216,832],yundo:['yundo',30,0,462,460,924]};

// ?only=이름,이름 이면 그것만 그린다
const only=(new URLSearchParams(location.search).get('only')||'').split(',').filter(Boolean),job=async(n,f)=>{if(!only.length||only.includes(n))await f()};
const CLOUD9=[82,78,96],YUN=[70,74,88],JOY=[84,70,80],toned=(n,tint,f,a)=>job(n,()=>{Tone.tint(tint);put(n,Tone.canvas(f(),a))});
try{
  for(const k in items)await toned('item-'+k,CLOUD9,items[k],.5);
  await toned('bg-cloud9',CLOUD9,paddock3d,.30);
  await toned('bg-yun',YUN,pension3d,.22);
  await job('bg-joy',async()=>{art.roses=peonies();art.mary=madonna();art.mirror=mirrorView();await toned('bg-joy',JOY,()=>finish(room3d()),.42)});
  for(const k of['bike','chalice'])await job('spin-'+k,()=>put('spin-'+k,spinSheet(k)));for(const k of['rings','bouquet'])await job('spin-'+k,()=>put('spin-'+k,spinPension(k)));
  for(const k in FACES){const[f,x,y,s]=FACES[k];await job('face-'+k,()=>cutOut('face-'+k,f,x,y,s,s,384))}for(const k in BUST)await job('bust-'+k,()=>cutOut('bust-'+k,...BUST[k]));for(const k in STAND)await job('stand-'+k,()=>cutOut('stand-'+k,...STAND[k]))}
catch(e){document.body.append('ERR '+e.stack)}
document.title='done';
