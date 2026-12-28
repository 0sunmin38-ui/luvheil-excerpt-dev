/* =====================================================================
   poster-intro.js · 페어 포스터가 처음 나타날 때: 점 그림이 가운데서 바깥으로 번지고, 큰 글자 둘이 위아래에서 들어온다
   넓은 화면 · 휴대폰 공용. 방문(탭)마다 페어별로 처음 한 번만 보여 주고, 다음부터는 짧게 나타나기만 한다.
   움직이는 동안에도 창 · 아이콘은 누를 수 있다. 움직임 줄이기를 켠 기기에서는 늘 짧게.
     start(id,fromHome)  포스터를 화면에 막 올렸을 때 (index.html render). fromHome = 홈에서 넘어왔다
     drawn()    점 그림을 새로 찍을 때마다 (index.html pdGlyph). 그림이 늦게 오면 그때부터 번진다
   ===================================================================== */
window.PosterIntro=(()=>{
  const MS=800,SOFT_EDGE=.28,RISE=24,SHORT=250,WAIT=600,KEY='hub-poster-seen';
  const all=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)');
  const ease=t=>1-(1-t)**2;
  let now=null; // 지금 포스터 {cv, full, t0, src, th, ...}. 다 번지면 null

  function firstTime(id){
    try{const seen=JSON.parse(sessionStorage.getItem(KEY)||'[]');if(seen.includes(id))return false;sessionStorage.setItem(KEY,JSON.stringify([...seen,id]))}catch{}
    return true;
  }
  const from=(els,frame,duration,delay=0)=>{const easing=getComputedStyle(document.documentElement).getPropertyValue('--soft').trim()||'ease-out';
    return els.map(e=>e.animate([{...frame,offset:0}],{duration,delay,easing,fill:'backwards'}))}; // offset:0 = 시작 모습. 끝 모습은 CSS 그대로 (offset 이 없으면 끝 모습으로 읽혀 거꾸로 움직인다)

  function start(id,fromHome){
    const cv=document.querySelector('.pd-desk canvas');if(!cv)return;
    const full=firstTime(id)&&!calm.matches;now={cv,full};
    if(fromHome)from(all('.pd-desk'),{opacity:0},SHORT); // 홈의 밝은 바탕에서 포스터 색으로 이어지게
    if(!full){from(all('.pd-desk :is(.big,.line,.tag,.pd-info),.pd-desk svg,.pd-icons'),{opacity:0},SHORT);return}
    const hold=[
      ...from(all('.pd-desk .big.t'),{opacity:0,transform:`translateY(-${RISE}px)`},550),
      ...from(all('.pd-desk .big.b'),{opacity:0,transform:`translateY(${RISE}px)`},550,80),
      ...from(all('.pd-desk :is(.line,.tag),.pd-desk svg'),{opacity:0},400,120),
      ...from(all('.pd-desk .pd-info,.pd-icons,#pdLayer .pd-win:not(.closed)'),{opacity:0},SHORT,350)];
    // 점 그림을 찍는 동안 화면이 잠깐 멈추므로, 글자는 기다렸다가 그림과 같이 출발한다. 그림이 늦으면 글자부터
    hold.forEach(a=>a.pause());now.go=()=>hold.splice(0).forEach(a=>a.play());setTimeout(now.go,WAIT);
  }

  function drawn(){
    const s=now;if(!s)return;const cv=s.cv;if(!cv.isConnected){now=null;return}
    if(!s.full){now=null;from([cv],{opacity:0},SHORT);return}
    // 다 찍힌 그림을 따로 떠 두고, 점 한 칸 크기의 가리개만 매 프레임 바꾼다. 번지는 중에 다시 찍히면(화면 크기가 바뀜) 새 그림으로 이어 간다
    const W=cv.width,H=cv.height,mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
    s.src=mk(W,H);s.src.getContext('2d').drawImage(cv,0,0);
    const cell=innerWidth<=820?4:6,c=Math.ceil(cv.clientWidth/cell),r=Math.ceil(cv.clientHeight/cell);
    s.mask=mk(c,r);s.im=s.mask.getContext('2d').createImageData(c,r);s.th=new Float32Array(c*r);
    let n=9;for(let j=0;j<r;j++)for(let i=0;i<c;i++){n=n*16807%2147483647; // 칸이 나타나는 차례 0~1: 가운데에서 먼 만큼 + 조금 흩어지게
      s.th[j*c+i]=Math.min(1,Math.hypot((i+.5)/c-.5,(j+.5)/r-.5)/.62)*.82+n/2147483647*.18}
    paint(s,s.p||0);
    if(!s.on){s.on=true;requestAnimationFrame(function tick(t){
      if(now!==s||!cv.isConnected)return;
      if(s.t0==null){s.t0=t;s.go()}s.p=Math.min(1,(t-s.t0)/MS);paint(s,s.p);
      if(s.p<1)requestAnimationFrame(tick);else now=null})}
  }
  function paint({cv,src,mask,im,th},p){
    const g=cv.getContext('2d'),e=ease(p)*(1+SOFT_EDGE);
    g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(src,0,0);
    if(p<1){
      for(let i=0;i<th.length;i++)im.data[i*4+3]=Math.max(0,Math.min(1,(e-th[i])/SOFT_EDGE))*255;
      mask.getContext('2d').putImageData(im,0,0);g.globalCompositeOperation='destination-in';g.imageSmoothingEnabled=false;g.drawImage(mask,0,0,cv.width,cv.height)}
    g.restore();
  }
  return{start,drawn};
})();
