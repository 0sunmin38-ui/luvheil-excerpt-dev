/* =====================================================================
   pair-art.js · 페어 포스터의 점 그림 (휴대폰 · 넓은 화면 공용) + 휴대폰 포스터의 글자 자리 · 타원 두 개
   모양과 색은 hub-mobile.css, 여기서는 화면 크기에 맞춘 자리와 그림만 맡는다.
   세 페어 모두 같은 방식으로 찍는다. 페어마다 다른 것은 아래 자리 값뿐이다.
     img  표지 대신 쓸 그림 (없으면 표지). 바탕이 투명하면 흰 부분도 옅은 점으로 남긴다. 1920x1080 가운데에 놓는다
     deg  기울기(°)
     k    크기 배율                            dx   가로 이동 (화면 폭 대비, + 는 오른쪽)
     fill 화면 폭의 몇 배보다 작아지지 않게     sink 아래 끝을 독 위쪽에서 몇 px 내릴지
     rim  위 끝이 제목 밑으로 들어가도 되는 px
     wide 넓은 화면의 자리: deg 기울기 · h 높이(바탕 높이의 배수) · dx dy 가운데에서 옮김(바탕 폭 · 높이 대비)
   설계: docs/superpowers/specs/2026-12-22-hub-mobile-design.md
   ===================================================================== */
window.PairArt=(()=>{
  const BASE={deg:-17,k:1,dx:0,wide:{deg:0,h:1.05,dx:0,dy:0}}; // 새 페어
  const ART={
    cloud9:{deg:0,k:1.04,dx:.03,fill:1,img:'ds/pair-art/cloud9.webp?v=2',wide:{deg:8,h:1.18,dx:.03,dy:.05}},
    joy:{deg:-10,k:1.377,dx:-.045,sink:6,rim:44,wide:{deg:-14,h:1.16,dx:.1,dy:.04}},
    yun:{deg:40,k:1.45,wide:{deg:4,h:.94,dx:.01,dy:.03}},
  };
  const CELL=4,INK=' .·:-=+*#%@',BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; // 글자 단계가 띠처럼 보이지 않게 섞는다
  const q=s=>document.querySelector('.pd-desk '+s),lum=(d,k)=>d[k]*.3+d[k+1]*.59+d[k+2]*.11;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  let cut=null;

  /* 흰 바탕을 걷어낸 그림을 기울이고, 실제로 찍히는 부분만 잰다 (그림이 바뀔 때 한 번) */
  function prepare(img,deg){
    if(cut&&cut.src===img.src&&cut.deg===deg)return cut;
    const w=480,h=Math.round(w*img.naturalHeight/img.naturalWidth),x=canvas(w,h).getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);
    const d=x.getImageData(0,0,w,h).data,clear=d[3]<128;let l=w,t=h,r=0,b=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4;if(d[k+3]>99&&(clear||Math.min(d[k],d[k+1],d[k+2])<215)){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)}}
    if(r<l&&!d.some((v,k)=>k%4===3&&v))return null; // 아무것도 없다: 그림이 아직 준비되지 않았다
    if(r<l){l=t=0;r=w-1;b=h-1} // 온통 흰 그림: 통째로
    const f=img.naturalWidth/w,cw=(r-l+1)*f,ch=(b-t+1)*f,S=900,R=canvas(S,S),y=R.getContext('2d',{willReadFrequently:true}),s=S/Math.hypot(cw,ch);
    y.translate(S/2,S/2);y.rotate(deg*Math.PI/180);y.drawImage(img,l*f,t*f,cw,ch,-cw*s/2,-ch*s/2,cw*s,ch*s);
    const e=y.getImageData(0,0,S,S).data,cx=new Uint32Array(S),cy=new Uint32Array(S);
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(j*S+i)*4;if(e[k+3]>128&&(clear||lum(e,k)<228)){cx[i]++;cy[j]++}}
    const ends=a=>{let p=a.findIndex(v=>v>=6),n=S-1;if(p<0)return[0,S-1];while(a[n]<6)n--;return[p,n]},[x0,x1]=ends(cx),[y0,y1]=ends(cy);
    return cut={src:img.src,deg,clear,R,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }

  /* 글자와 타원 자리. 큰 글자는 화면 폭 · 높이에 맞는 가장 큰 크기 */
  function layout(){
    const desk=document.querySelector('.pd-desk'),cs=getComputedStyle(desk),W=desk.clientWidth,H=desk.clientHeight;
    const dock=H-68-(parseFloat(cs.paddingBottom)||0),y0=(parseFloat(cs.paddingTop)||0)+16,bot=H-dock+14;
    const m=canvas(1,1).getContext('2d');m.font='100px "Times New Roman",serif';
    const size=(e,w,max)=>Math.min(max,100*w/(m.measureText(e.textContent).width*.93)),T=q('.big.t'),B=q('.big.b'),a=size(T,W*.95,H*.22),b=size(B,W*.54,H*.155);
    q('.line.t').style.top=y0+'px';q('.line.b').style.bottom=bot+'px';q('.pd-info').style.bottom=bot+28+'px';
    Object.assign(T.style,{fontSize:a+'px',left:-a*.04+'px',top:y0+24+a*.06+'px'});
    Object.assign(B.style,{fontSize:b+'px',right:-b*.06+'px',bottom:bot+22+b*.2+'px'});
    const icons=document.querySelector('.pd-icons'),low=H-bot-22-b*1.02;icons.style.top=low-icons.offsetHeight-8+'px';
    // 타원 두 개와 그림이 같은 중심(독을 뺀 화면의 정가운데)을 쓴다
    const X=W/2,Y=dock/2,[e1,e2]=q('.orb').children,set=(e,o)=>Object.entries(o).forEach(([k,v])=>e.setAttribute(k,v));
    set(e1,{cx:X,cy:Y,rx:W*.47,ry:H*.225});set(e2,{cx:X,cy:Y,rx:W*.31,ry:Y*.84,transform:`rotate(-9 ${X} ${Y})`});
    return{W,H,dock,top:y0+24+a*.84,low};
  }

  function dots({W,H,dock,top,low},img,art){
    const c=prepare(img,art.deg);if(!c)return 0;const ra=c.w/c.h,mid=dock/2;
    // 넓은 그림은 화면 폭에, 긴 그림은 두 큰 글자 사이 높이에 맞춘다
    const fit=ra>.85?Math.min(W*(ra>1.3?1.03:1.14),(low-top+90)*ra):Math.min(W*.92,2*Math.min(mid-top+26,low-mid+14)*ra);
    const w=Math.min(art.rim!=null?(dock+art.sink-top+art.rim)*ra:1e4,Math.max(W*(art.fill||0),art.k*fit)),h=w/ra;
    const y=art.sink!=null?dock+art.sink-h/2:art.fill?Math.max(mid,Math.min(top-46+h/2,dock+14-h/2)):mid;
    return plot(c,{W,H,w,h,x:W/2+W*art.dx,y,cell:CELL,grid:.17,zones:['.big.t','.big.b','.line.t','.line.b','.pd-info'].map(s=>[s,.36])});
  }

  /* 잘라 둔 그림 c 를 (x,y) 가운데에 w×h 크기로, cell px 마다 글자 하나씩 찍는다. zones = [자리, 그 밑의 점을 얼마나 옅게]. shade = 글자 그림자 색. 찍은 점의 수를 돌려준다 */
  function plot(c,{W,H,w,h,x:X,y:Y,cell,grid,zones,shade}){
    if(W<cell||H<cell)return 0; // 앱 안 브라우저는 처음에 크기가 0 일 때가 있다: 커지면 다시 찍는다
    const cols=Math.floor(W/cell),rows=Math.ceil(H/cell),ox=(W-cols*cell)/2,x=canvas(cols,rows).getContext('2d',{willReadFrequently:true});
    x.imageSmoothingQuality='high';x.drawImage(c.R,c.x,c.y,c.w,c.h,(X-ox-w/2)/cell,(Y-h/2)/cell,w/cell,h/cell);
    const d=x.getImageData(0,0,cols,rows).data;
    const skip=k=>d[k+3]<128||!c.clear&&lum(d,k)/255>.95,low0=c.clear?.2:.12; // 점을 안 찍는 칸
    // 글자 밑의 점은 옅게(가장자리는 서서히) → 글자를 두껍게 하지 않아도 읽힌다
    const cv=q('canvas'),at=zones.map(([s,m])=>{const e=q(s);return[e.offsetLeft,e.offsetTop,e.offsetLeft+e.offsetWidth,e.offsetTop+e.offsetHeight,m]}); // 등장하며 움직이는 중에도 제자리로 잰다
    const soft=(x,y)=>at.reduce((v,[l,t,r,b,m])=>Math.min(v,m+(1-m)*Math.min(1,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b))/30)),1);
    // 그림마다 명암 폭이 달라서 어두운 쪽 5% ~ 밝은 쪽 5% 를 전체 폭으로 편다
    const ls=[];for(let k=0;k<d.length;k+=4)if(d[k+3]>127){const l=lum(d,k)/255;if(l<=.95)ls.push(l)}
    ls.sort((a,b)=>a-b);const lo=ls[ls.length*.05|0],span=(ls[ls.length*.95|0]-lo)||1;
    const dpr=Math.min(devicePixelRatio||1,2),g=cv.getContext('2d');cv.width=W*dpr;cv.height=H*dpr;g.scale(dpr,dpr);
    // 점을 안 찍는 칸을 지운 칸 색 = 물결이 드러내는 원래 색 (poster-intro.js)
    const tone=x.getImageData(0,0,cols,rows),pts=[];for(let k=0;k<d.length;k+=4)tone.data[k+3]=skip(k)?0:255;x.putImageData(tone,0,0);cv._tone={im:x.canvas,x:ox,y:0,w:cols*cell,h:rows*cell};
    for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){const k=(r*cols+i)*4;if(skip(k))continue;const l=lum(d,k)/255;
      const v=Math.min(1,low0+(1-low0)*Math.pow(Math.max(0,Math.min(1,(lo+span-l)/span)),.6)),px=ox+i*cell,py=r*cell;
      pts.push([INK[Math.max(1,Math.min(10,Math.round(v*10+(BAYER[(r&3)*4+(i&3)]/16-.47)*2.2)))],px,py,(.36+.64*v)*soft(px,py)])}
    g.textBaseline='top';g.font=`600 ${cell*1.4}px Menlo,monospace`;
    if(shade){g.fillStyle=shade;for(const[c,x,y,a]of pts){g.globalAlpha=a*.5;g.fillText(c,x+.7,y+.7)}} // 밝은 바탕에서도 글자 모양이 또렷하게
    g.fillStyle='#fff';for(const[c,x,y,a]of pts){g.globalAlpha=a;g.fillText(c,x,y)}
    g.globalAlpha=1;g.fillStyle=`rgba(255,255,255,${grid})`;for(let y=8;y<H;y+=9)for(let x=8;x<W;x+=9)g.fillRect(x,y,1,1);
    return pts.length;
  }

  return{
    src:p=>ART[p.id]?.img||p.cover,
    draw(p,img){
      const cv=q('canvas');if(!p||!cv)return;
      const g=layout();if(!img?.naturalWidth)return;
      const key=[p.id,img.src,g.W,g.H,g.dock].join();if(cv._key===key)return; // 크기가 그대로면 다시 찍지 않는다
      const n=dots(g,img,{...BASE,...ART[p.id]});
      if(!n&&pdGlyph.again()){cut=null;cv._key='';return} // 그림이 아직 준비되지 않아 비었다: 적어 두지 않고 다시 찍는다
      cv._key=key;return true}, // 새로 찍었으면 true
    /* 넓은 화면의 점 그림. 점 간격은 휴대폰과 같은 4px (아주 큰 화면에서는 칸이 6만 개를 넘지 않게 조금 넓힌다) */
    wide(p,img,shade){
      const cv=q('canvas'),W=cv.clientWidth,H=cv.clientHeight,a={...BASE,...ART[p.id]}.wide,c=prepare(img,a.deg);if(!c)return 0;
      const n=plot(c,{W,H,w:H*a.h*c.w/c.h,h:H*a.h,x:W*(.5+a.dx),y:H*(.5+a.dy),cell:Math.max(CELL,Math.sqrt(W*H/6e4)),grid:.2,shade,zones:[['.big.t',.6],['.big.b',.6],['.line.t',.36],['.line.b',.36]]});
      if(!n)cut=null;return n},
    /* 넓은 화면으로 바뀌면 휴대폰에서 준 자리를 거둔다 */
    clear(){const cv=q('canvas');if(!cv||!cv._key)return;cv._key='';['.big.t','.big.b','.line.t','.line.b','.pd-info'].forEach(s=>q(s).removeAttribute('style'));document.querySelector('.pd-icons').removeAttribute('style')},
  };
})();
