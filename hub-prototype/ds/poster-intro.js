/* =====================================================================
   poster-intro.js · 페어 포스터의 움직임 (넓은 화면 · 휴대폰 공용)
   ① 등장: 점 그림이 가운데서 바깥으로 번지고, 큰 글자 둘이 위아래에서 들어오고, D-day 숫자가 굴러 들어온다.
      홈에서 들어올 때와 새로고침 때는 늘, 페어에서 페어로 다시 갈 때는 짧게. 움직이는 동안에도 창 · 아이콘은 누를 수 있다
   ② 물결: 포스터 빈 곳을 누르면 그 자리에서 물결이 천천히 퍼지고, 지나는 자리마다 점 그림의 원래 색이 드러났다가 돌아간다. 가까운 꽃잎도 밀려난다 (petals.js)
   움직임 줄이기를 켠 기기에서는 ①은 짧게, ②는 없음.
     start(id,fromHome)  포스터를 화면에 막 올렸을 때 (index.html render)
     drawn()             점 그림을 새로 찍을 때마다 (index.html pdGlyph). 그림이 늦게 오면 그때부터 번진다
   ===================================================================== */
window.PosterIntro=(()=>{
  const MS=1100,SOFT_EDGE=.28,RISE=24,SHORT=250,WAIT=600,LATE=700; // LATE: 창 · 정보 상자는 그림이 보인 뒤에
  const all=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)');
  const ease=t=>1-(1-t)**2,clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},seen=new Set();
  const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const copy=cv=>{const c=mk(cv.width,cv.height);c.getContext('2d').drawImage(cv,0,0);return c};
  let now=null; // 등장 중인 포스터 {cv, full, t0, src, th, ...}. 끝나면 null
  let sea=null; // 퍼지는 중인 물결들 {src, col, waves}. 다 잦아들면 null

  const from=(els,frame,duration,delay=0)=>{const easing=getComputedStyle(document.documentElement).getPropertyValue('--soft').trim()||'ease-out';
    return els.map(e=>e.animate([{...frame,offset:0}],{duration,delay,easing,fill:'backwards'}))}; // offset:0 = 시작 모습. 끝 모습은 CSS 그대로 (offset 이 없으면 끝 모습으로 읽혀 거꾸로 움직인다)

  /* ---------- ① 등장 ---------- */
  function start(id,fromHome){
    const cv=document.querySelector('.pd-desk canvas');if(!cv)return;
    const full=(fromHome||!seen.has(id))&&!calm.matches;seen.add(id);now={cv,full};sea=null;
    if(fromHome)from(all('.pd-desk'),{opacity:0},SHORT); // 홈의 밝은 바탕에서 포스터 색으로 이어지게
    if(!full){from(all('.pd-desk :is(.big,.line,.tag,.pd-info,.pd-app),.pd-desk svg,.pd-icons'),{opacity:0},SHORT);return}
    const hold=[
      ...from(all('.pd-desk .big.t'),{opacity:0,transform:`translateY(-${RISE}px)`},650),
      ...from(all('.pd-desk .big.b'),{opacity:0,transform:`translateY(${RISE}px)`},650,100),
      ...from(all('.pd-desk :is(.line,.tag),.pd-desk svg'),{opacity:0},450,150),
      ...from(all('.pd-desk :is(.pd-info,.pd-app),.pd-icons,#pdLayer .pd-win:not(.closed)'),{opacity:0},SHORT,LATE)];
    // 점 그림을 찍는 동안 화면이 잠깐 멈추므로, 글자는 기다렸다가 그림과 같이 출발한다. 그림이 늦으면 글자부터
    let gone=false;hold.forEach(a=>a.pause());
    now.go=()=>{if(gone)return;gone=true;hold.forEach(a=>a.play());if(cv.isConnected)PairDay.enter(LATE)};setTimeout(now.go,WAIT);
  }

  function drawn(){
    sea=null; // 새로 찍힌 그림 위에서는 물결을 잇지 않는다
    const s=now;if(!s)return;const cv=s.cv;if(!cv.isConnected){now=null;return}
    if(!s.full){now=null;from([cv],{opacity:0},SHORT);return}
    // 다 찍힌 그림을 따로 떠 두고, 점 한 칸 크기의 가리개만 매 프레임 바꾼다. 번지는 중에 다시 찍히면(화면 크기가 바뀜) 새 그림으로 이어 간다
    s.src=copy(cv);
    const cell=4,c=Math.ceil(cv.clientWidth/cell),r=Math.ceil(cv.clientHeight/cell);
    s.mask=mk(c,r);s.im=s.mask.getContext('2d').createImageData(c,r);s.th=new Float32Array(c*r);
    let n=9;for(let j=0;j<r;j++)for(let i=0;i<c;i++){n=n*16807%2147483647; // 칸이 나타나는 차례 0~1: 가운데에서 먼 만큼 + 조금 흩어지게
      s.th[j*c+i]=Math.min(1,Math.hypot((i+.5)/c-.5,(j+.5)/r-.5)/.62)*.82+n/2147483647*.18}
    paint(s,s.t||0);
    if(!s.on){s.on=true;requestAnimationFrame(function tick(t){
      if(now!==s||!cv.isConnected)return;
      if(s.t0==null){s.t0=t;s.go()}
      s.t=t-s.t0;if(paint(s,s.t))requestAnimationFrame(tick);else{now=null;setTimeout(warm,300,cv)}})}
  }
  function paint(s,t){ // 아직 남았으면 true
    const{cv,src}=s,g=cv.getContext('2d'),p=clamp(t/MS);
    g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(src,0,0);
    if(p<1){const e=ease(p)*(1+SOFT_EDGE);for(let i=0;i<s.th.length;i++)s.im.data[i*4+3]=clamp((e-s.th[i])/SOFT_EDGE)*255;
      s.mask.getContext('2d').putImageData(s.im,0,0);g.globalCompositeOperation='destination-in';g.imageSmoothingEnabled=false;g.drawImage(s.mask,0,0,cv.width,cv.height)}
    g.restore();return p<1;
  }

  /* ---------- ② 물결: 여러 번 누르면 겹쳐 퍼진다 (셋까지) ---------- */
  const LONG=2200;
  const plain=(g,im)=>{g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(im,0,0);g.globalCompositeOperation='source-over'};
  /* 원래 색으로 찍은 점 그림: 점은 그대로 두고 글자색만 바꾼다. 색은 점을 찍을 때 읽은 칸 색(cv._tone, pair-art.js).
     어두운 정도는 이미 글자의 빽빽함이 나타내므로, 색은 바탕에 묻히지 않게 밝혀서 쓴다 */
  function bright(im){
    const c=copy(im),g=c.getContext('2d'),t=g.getImageData(0,0,c.width,c.height),d=t.data;
    for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const M=Math.max(d[i],d[i+1],d[i+2]),m=Math.min(d[i],d[i+1],d[i+2]),l=(M+m)/510,L=.72+.16*l,C=Math.min(.72,(M-m)/255*1.4)*(1-Math.abs(2*L-1)); // 파스텔: 원래 색보다 옅고 밝게. 쨍하면 점 그림이 묻힌다
      for(let j=0;j<3;j++)d[i+j]=255*(L+C*(M===m?0:(d[i+j]-m)/(M-m)-.5))}
    g.putImageData(t,0,0);return c;
  }
  function colored(cv){
    const n=cv._tone;if(!n)return null;if(cv._col?.of===n)return cv._col.im;
    const im=copy(cv),g=im.getContext('2d'),k=cv.width/cv.clientWidth;
    g.globalCompositeOperation='source-atop';g.drawImage(bright(n.im),n.x*k,n.y*k,n.w*k,n.h*k);
    cv._col={of:n,im};return im;
  }
  function push(g,from,X,Y,r0,r1,n,by){ // 고리 r0~r1 안의 점을 바깥으로 부드럽게 민다
    for(let i=0;i<n;i++){
      const a=r0+(r1-r0)*i/n,b=r0+(r1-r0)*(i+1)/n;if(b<=0)continue;const m=Math.max(1,(Math.max(0,a)+b)/2),z=1+Math.min(by*Math.sin(Math.PI*(i+.5)/n)**2,m*.3)/m;
      g.save();g.beginPath();g.arc(X,Y,b,0,7);if(a>0)g.arc(X,Y,a,0,7);g.clip('evenodd');g.clearRect(X-b,Y-b,b*2,b*2);
      g.translate(X,Y);g.scale(z,z);g.translate(-X,-Y);g.drawImage(from,0,0);g.restore()}
  }
  function frame(g,s,k){ // 물결이 지나는 자리만 원래 색을 드러내고(뒤로 길게 끌리며 돌아간다), 앞머리의 점을 살짝 민다
    const W=g.canvas.width,H=g.canvas.height,D=Math.hypot(W,H),TAIL=Math.min(720*k,D*.62),mix=s.mix||=mk(W,H),veil=s.veil||=mk(W,H),x=mix.getContext('2d'),v=veil.getContext('2d');
    plain(x,s.src);
    for(const w of s.waves){
      w.r=(1-(1-w.p)**1.5)*(D*.55+TAIL*.6);w.a=smooth(w.p/.08)*(1-smooth((w.p-.5)/.5));if(!s.col||w.r<1)continue;
      const back=(w.r-TAIL)/w.r,from=Math.max(0,back),G=v.createRadialGradient(w.X,w.Y,0,w.X,w.Y,w.r);
      for(let n=0;n<=12;n++){const at=from+(1-from)*n/12,u=(at-back)/(1-back);G.addColorStop(clamp(at),`rgb(0 0 0 / ${w.a*smooth(u/.45)*(1-smooth((u-.8)/.2))})`)}
      plain(v,s.col);v.globalCompositeOperation='destination-in';v.fillStyle=G;v.fillRect(0,0,W,H);x.drawImage(veil,0,0)}
    plain(g,mix);
    s.waves.forEach((w,i)=>{if(i)plain(x,g.canvas);push(g,mix,w.X,w.Y,w.r-280*k,w.r,20,13*k*w.a)});
  }
  let warmed=false;
  function warm(cv){ // 처음 누를 때 멈칫하지 않게: 원래 색 그림을 미리 만들고, 안 보이는 작은 판에 한 번 그려 그래픽 장치를 깨워 둔다
    if(!cv.isConnected)return;colored(cv);if(warmed)return;warmed=true;const c=mk(400,400),g=c.getContext('2d');g.fillRect(0,0,400,400);
    const s={src:copy(c),col:copy(c),waves:[{X:200,Y:200,p:.2}]};frame(g,s,1);mk(1,1).getContext('2d').drawImage(c,0,0);
  }
  function ripple(x,y){
    const cv=document.querySelector('.pd-desk canvas');if(!cv||calm.matches||now?.on||!cv.width||cv.width===300)return; // 300 = 아직 안 찍힌 빈 캔버스
    Petals.puff(x,y);if(sea?.waves.length>2)return;
    const b=cv.getBoundingClientRect(),k=cv.width/cv.clientWidth,wave={X:(x-b.left)*k,Y:(y-b.top)*k,p:0};
    if(sea){sea.waves.push(wave);return}
    const s=sea={src:copy(cv),col:colored(cv),waves:[wave]},g=cv.getContext('2d');
    requestAnimationFrame(function tick(t){
      if(sea!==s||!cv.isConnected)return;
      s.waves=s.waves.filter(w=>{w.t0??=t;return(w.p=(t-w.t0)/LONG)<1});
      g.save();g.setTransform(1,0,0,1,0,0);if(s.waves.length)frame(g,s,k);else plain(g,s.src);g.restore();
      if(s.waves.length)requestAnimationFrame(tick);else sea=null});
  }
  document.addEventListener('click',e=>{if(e.target.closest?.('.pd-desk')&&!e.target.closest('button,a'))ripple(e.clientX,e.clientY)});
  return{start,drawn};
})();
