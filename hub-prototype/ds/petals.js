/* =====================================================================
   petals.js · 페어 포스터에 늘 아주 천천히 내리는 점 글자 꽃잎 (넓은 화면 · 휴대폰 공용, 모양은 pair-extra.css)
   배경이라 눈에 띄지 않을 만큼만: 수는 적게, 속도는 느리게, 초당 30번만 그린다. 다른 탭에 가 있으면 멈춘다.
   움직임 줄이기를 켠 기기에서는 내리지 않는다.
     start(pair)   포스터를 화면에 막 올렸을 때 (index.html render)
     puff(x,y)     그 자리에서 바람이 인다: 가까운 꽃잎이 밀려났다가 다시 내린다 (poster-intro.js 물결)
   꽃잎 색 tint(pal) = 페어 색에서 뽑은 밝고 또렷한 두 색 [h,s,l]
   ===================================================================== */
window.Petals=(()=>{
  const GLYPH='✿*·+✿*',FADE=2500,calm=matchMedia('(prefers-reduced-motion:reduce)');
  const R=(a,b)=>a+Math.random()*(b-a);
  let run=null; // 지금 포스터의 꽃잎 {cv, list, W, H}

  function hsl(hex){
    const[r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;
    const h=!d?0:M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[h*60,d?d/(1-Math.abs(2*l-1)):0,l];
  }
  function tint(pal){ // 바탕색(첫 색)을 뺀 나머지에서 가장 선명한 색. 흐린 색뿐이면 조금 진하게
    const[h,s]=pal.slice(1).map(hsl).sort((a,b)=>b[1]-a[1])[0]||[20,1];
    return[[h,Math.max(85,s*100),76],[(h+28)%360,Math.max(80,s*100),82]];
  }

  function start(pair){
    run?.ro.disconnect();run=null;const art=document.querySelector('.pd-desk canvas');if(!art||calm.matches)return;
    const cv=document.createElement('canvas');cv.className='pd-petals';cv.setAttribute('aria-hidden','true');art.after(cv); // 점 그림 바로 위, 글자 · 정보 상자 아래
    const g=cv.getContext('2d'),colors=['#fff',...tint(pair.pal).map(([h,s,l])=>`hsl(${h} ${s}% ${l+6}%)`)];
    const me=run={cv,list:[],W:0,H:0},dpr=Math.min(2,devicePixelRatio||1);
    const born=(p,y)=>{const near=Math.random();return Object.assign(p,{x:R(0,me.W),y,near,v:R(9,14)+near*12,s:11+near*12,a:.45+near*.5,sway:R(10,26),f:R(.25,.5),ph:R(0,6.3),turn:R(-.35,.35),c:GLYPH[Math.random()*GLYPH.length|0],ink:colors[Math.random()*3|0],vx:0,vy:0})};
    me.ro=new ResizeObserver(()=>{
      const w=cv.clientWidth,h=cv.clientHeight;if(!w||w===me.W&&h===me.H)return;const kx=me.W?w/me.W:1;me.W=w;me.H=h;cv.width=w*dpr;cv.height=h*dpr;
      const n=Math.max(14,Math.min(30,Math.round(w*h/28000)));me.list.length=Math.min(me.list.length,n);me.list.forEach(p=>p.x*=kx);
      while(me.list.length<n)me.list.push(born({},R(0,h)))});
    me.ro.observe(cv);
    let last=0,t0=0,info=null,n=0;requestAnimationFrame(function tick(t){
      if(run!==me||!cv.isConnected){me.ro.disconnect();return}
      requestAnimationFrame(tick);if(t-last<30||!me.W)return;
      const dt=Math.min(.1,(t-(last||t))/1000);last=t;t0||=t;const fade=Math.min(1,(t-t0)/FADE);
      g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,me.W,me.H);g.textAlign='center';g.textBaseline='middle';
      if(n++%45===0){const a=document.querySelector('.pd-desk .pd-info')?.getBoundingClientRect(),b=cv.getBoundingClientRect();info=a&&{l:a.left-b.left-14,r:a.right-b.left+14,t:a.top-b.top-14,b:a.bottom-b.top+14}}
      for(const p of me.list){
        const drag=Math.exp(-dt*1.1);p.vx*=drag;p.vy*=drag;p.x+=(p.vx+4)*dt;p.y+=(p.v+p.vy)*dt; // 오른쪽으로 아주 약한 바람
        if(p.y>me.H+20)born(p,-20);if(p.x>me.W+40)p.x=-40;else if(p.x<-40)p.x=me.W+40;
        const s=t/1000*p.f+p.ph,X=p.x+Math.sin(s)*p.sway,over=info&&X>info.l&&X<info.r&&p.y>info.t&&p.y<info.b;p.dim=(p.dim??1)+((over?.12:1)-(p.dim??1))*Math.min(1,dt*3); // D-day 글자와 겹치면 흐려진다
        g.globalAlpha=p.a*fade*p.dim*Math.min(1,Math.max(0,p.y+20)/60,Math.max(0,me.H+20-p.y)/90);g.fillStyle=p.ink;g.font=`${p.s}px Menlo,monospace`;
        g.save();g.translate(X,p.y);g.rotate(Math.sin(s*.8)*.6+p.turn);g.fillText(p.c,0,0);g.restore()}
    });
  }
  function puff(x,y){
    if(!run)return;const b=run.cv.getBoundingClientRect();
    for(const p of run.list){const dx=p.x-(x-b.left),dy=p.y-(y-b.top),d=Math.hypot(dx,dy)||1,k=Math.max(0,1-d/340)*110;p.vx+=dx/d*k;p.vy+=dy/d*k-k*.25}
  }
  return{start,puff};
})();
