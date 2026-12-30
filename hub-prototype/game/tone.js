/* 파스텔 색감: 모든 그림이 이 한 곳을 거친다. 가운데 밝기와 채도를 올리고, 어두운 곳은 살짝만 띄워 선명함을 지킨다.
   k = 세기 (방 1, 캐릭터와 소지품은 또렷해야 해서 더 약하게) */
(function(root){
'use strict';
let T=[82,78,96],plain=false; // T = 어두운 곳을 띄우는 색. 방마다 data.js 의 tint 로 바꾼다
function rgb(r,g,b,k=1){
  // 1) 어두운 곳은 조금만 띄운다 (많이 띄우면 안개 낀 것처럼 뿌옇다)
  const c=[r,g,b].map((v,i)=>255-(255-v)*(255-T[i]*.5*k)/255);
  c[1]+=Math.max(0,Math.min(c[0],c[2])-c[1])*.3*k; // 보랏빛만 조금 덜어 낸다
  // 2) 가운데 밝기를 올리고 3) 색은 오히려 진하게: 밝은데 맑은 색이 파스텔이다
  const l=(c[0]*.3+c[1]*.55+c[2]*.15)/255,room=l<1?(1-Math.max(...c)/255)/(1-l):0,m=l+.72*k*l*(1-l)*(.45+l*.8)*(.12+.88*Math.sqrt(room)),s=l>0?Math.min(m/l,1.25)*(1+.08*k*room):1,d=c.map(v=>(v-255*l)*s);
  // room = 더 밝힐 여유. 이미 밝은 노랑 · 분홍은 거의 그대로 둔다 (불빛과 벚꽃이 하얗게 날아가지 않게)
  // 255 를 넘는 색은 잘라 내지 말고 전체를 옅게 (자르면 노랑이 연두로 틀어진다)
  const f=Math.min(1,...d.map(v=>v>0?255*(1-m)/v:v<0?-255*m/v:1));
  return d.map(v=>Math.round(255*m+v*f))}
function canvas(c,k=1){const g=c.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4)if(a[i+3]){const q=rgb(a[i],a[i+1],a[i+2],k);a[i]=q[0];a[i+1]=q[1];a[i+2]=q[2]}g.putImageData(d,0,0);return c}
const memo=new Map();
function css(v,k=1){if(typeof v!=='string')return v;const id=v+k;if(memo.has(id))return memo.get(id);let m,o=v;
  if(m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v)){const h=m[1].length===3?[...m[1]].map(x=>x+x).join(''):m[1];o=`rgb(${rgb(...[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),k)})`}
  else if(m=/^rgba?\(([^)]+)\)$/.exec(v)){const p=m[1].split(',').map(Number);o=`rgba(${rgb(p[0],p[1],p[2],k)},${p[3]??1})`}
  if(memo.size<4000)memo.set(id,o);return o}
// 이 붓으로 칠하는 색은 저절로 파스텔이 된다 (코드로 그리는 방)
function brush(g){const p=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'fillStyle');Object.defineProperty(g,'fillStyle',{configurable:true,get(){return p.get.call(g)},set(v){p.set.call(g,plain?v:css(v))}});return g}
root.Tone={rgb,canvas,css,brush,tint(t){T=t;memo.clear()},plain(v){plain=v}};
})(window);
