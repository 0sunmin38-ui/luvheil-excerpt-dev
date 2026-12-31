/* =====================================================================
   hub-mobile.js · 허브의 휴대폰 화면 동작 (820px 이하). 모양은 hub-mobile.css, 대화는 talk.js 와 짝
   넓은 화면의 창(#pdLayer)과는 따로, #mLayer 에 자기 창을 만든다.
   설계: docs/superpowers/specs/2026-12-22-hub-mobile-design.md

   창 상태  off · mini(작게, 여러 개. 어디나 잡고 끈다) · open(크게, 한 번에 하나. 사진 → 미리보기처럼 안에서 연 것은 그 위에)
   뒤로 가기  창을 크게 열 때마다 history 에 {d:깊이} 를 쌓는다. 뒤로 한 번 = 맨 위 창 하나가 열기 전 상태로.
             다른 화면으로 갈 때는 쌓인 것을 먼저 걷고 나서 간다(go) → 뒤로 가기가 헛돌지 않는다
   본 스크립트의 PAIRS · pairOf · parse · phone · toast · pdUrl · setAbout · setSubnav 등을 부를 때 쓴다(이 파일이 먼저 실린다).
   ===================================================================== */
window.HubMobile=(()=>{
  const q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  // 손동작 기준 (설계 문서의 "손동작" 표)
  const SWIPE_V=.25,SWIPE_PART=.35,GAP=14,THROW_V=.7,CLOSE_DY=90,CLOSE_V=.5;
  const DOCK={memo:'folder',booth:'booth',photos:'photos',kakao:'talk'};
  let layer=null,p=null,home=false,scoped; // p = 지금 보는 페어. 홈이면 모든 페어를 모은 «폴더»
  let z=10,stack=[],pending=null;const wins=new Set();

  /* ---------- 자리 ---------- */
  const G=()=>({W:innerWidth,H:innerHeight,top:(parseFloat(getComputedStyle(q('.m-safe',layer)).paddingTop)||0)+10,dockTop:q('#dock').getBoundingClientRect().top});
  const put=(w,r)=>Object.assign(w.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
  const fullR=()=>{const g=G();return{x:10,y:g.top,w:g.W-20,h:g.dockTop-10-g.top}};
  const midR=h=>{const g=G(),w=Math.min(320,g.W-50);h=Math.min(h,g.dockTop-g.top-20);return{x:(g.W-w)/2,y:g.top+(g.dockTop-g.top-h)/2,w,h}};
  const openR=w=>w._mid?midR(w._mid()):fullR(); // _mid 가 있으면 내용만큼만
  const SLOT=[[.03,.27],[.33,.36],[.06,.5],[.42,.2],[.2,.42],[.5,.3]]; // 처음 작게 놓을 자리: 비어 있는 칸부터
  function miniR(w){
    const g=G(),[mw,mh]=w._mini();
    if(!w._pos){const used=[...wins].filter(x=>x!==w&&stateOf(x)==='mini').map(x=>x._slot);w._slot=SLOT.findIndex((_,i)=>!used.includes(i));
      if(w._slot<0)w._slot=wins.size%SLOT.length;const s=SLOT[w._slot];w._pos={x:s[0]*g.W,y:s[1]*g.H}}
    w._pos.x=Math.max(44-mw,Math.min(g.W-44,w._pos.x));w._pos.y=Math.max(g.top,Math.min(g.dockTop-40,w._pos.y));
    return{x:w._pos.x,y:w._pos.y,w:mw,h:mh};
  }

  /* ---------- 창 ---------- */
  const stateOf=w=>w.dataset.st;
  function make(app,title,body,cls=''){
    mount();const w=document.createElement('section');w.className=`pd-win closed ${cls}`;w.dataset.app='m-'+app;w._app=app;w.dataset.st='off';w.setAttribute('aria-label',title||app);
    w.innerHTML=`<div class="pd-bar"><span class="pd-dots"><button type="button" data-x aria-label="닫기"><i></i></button><button type="button" data-min aria-label="작게"><i></i></button><button type="button" data-max aria-label="크게"><i></i></button></span><span class="pd-ttl">${esc(title)}</span></div><div class="pd-body">${body}</div>`;
    layer.append(w);wins.add(w);grab(w);return w;
  }
  const setTitle=(w,t)=>{q('.pd-ttl',w).textContent=t;w.setAttribute('aria-label',t)};
  function setState(w,s){
    const was=stateOf(w);w.dataset.st=s;w.style.transform='';
    if(s==='off'){if(!w.classList.contains('out'))pdAim(w,false);w.classList.add('closed');
      if(w._temp)setTimeout(()=>{if(stateOf(w)==='off'){w.remove();wins.delete(w)}},260);else w._pos=null}
    else{
      const r=s==='mini'?miniR(w):openR(w);
      if(was==='off'){w.classList.add('drag');put(w,r);void w.offsetWidth;w.classList.remove('drag');
        pdAim(w,true);clearTimeout(w._aim);w._aim=setTimeout(()=>{if(stateOf(w)!=='off')w.style.transformOrigin=''},460)}else put(w,r); // 닫혀 있던 창은 누른 곳에서 나온다. 다 커지면 기준점을 가운데로 (작은 창을 집을 때 커지는 기준)
      w.classList.remove('closed');w.classList.toggle('mini',s==='mini');w.style.zIndex=s==='open'?300+stack.length:++z}
    w._draw?.();sync();
    if(w._app==='talk'&&s==='off')window.HubTalk?.closed();
  }
  // 독의 점 · 클로버 쉬게 하기(큰 창이 화면을 덮는 동안)
  function sync(){
    if(!layer)return;const view=parse().view,on=a=>[...wins].some(w=>w._app===a&&stateOf(w)!=='off');
    qa('.hub-dock-item[data-open]').forEach(b=>b.classList.toggle('on',on(DOCK[b.dataset.open])));q('#pdHome').classList.toggle('on',view==='home');
    q('#cloverStageFrame')?.contentWindow?.postMessage({type:'clover:cover',value:[...wins].some(w=>stateOf(w)==='open'&&!w._mid)},FrameMsg.to);
  }

  /* ---------- 열고 닫기 = 뒤로 가기 ---------- */
  const at=w=>stack.findIndex(e=>e.w===w);
  const undo=()=>{const e=stack.pop();setState(e.w,e.prev)};
  function open(w,nested){
    pops();if(stack.at(-1)?.w===w)return;
    const had=stack.length;if(!nested)while(stack.length)undo();
    stack.push({w,prev:stateOf(w)});
    if(had&&!nested){if(had>1){history.go(1-had);setTimeout(()=>history.replaceState({d:1},''),60)}else history.replaceState({d:1},'')}
    else if(!had&&history.state?.d)history.replaceState({d:1},''); // 넓은 화면에 다녀와서 창만 비고 기록은 남은 때: 그 칸을 다시 쓴다 (뒤로 가기가 헛돌지 않게)
    else history.pushState({d:stack.length},'');
    setState(w,'open');
  }
  function close(w){const i=at(w);if(i<0)return setState(w,'off');stack[i].prev='off';history.go(i-stack.length)}
  function mini(w){const i=at(w);if(i<0)return;stack[i].prev='mini';history.go(-stack.length)} // 언제나 바탕으로 돌아가 작은 창이 놓인 것을 보여 준다
  function go(hash){pops();if(stack.length){pending=hash;history.go(-stack.length)}else if(location.hash!==hash)location.hash=hash}
  addEventListener('popstate',e=>{
    if(!layer||!phone())return;const d=e.state?.d||0;
    while(stack.length>d)undo();
    if(pending!=null){const h=pending;pending=null;if(location.hash!==h)location.hash=h;return}
    if(d>stack.length)history.go(stack.length-d); // 앞으로 가기로 빈 칸에 온 경우: 제자리로
  });
  function pops(){if(subnavState==='open'){subnavState='closed';setSubnav('closed',parse())}if(!about.classList.contains('min'))setAbout(true)}

  /* ---------- 끌기: 작은 창은 어디를 잡아도 옮겨진다. 아래로 던지거나 독까지 끌면 꺼진다. 큰 창은 제목줄을 내리면 닫힌다 ---------- */
  function grab(w){
    let s=null;
    w.addEventListener('pointerdown',e=>{if(s||!e.isPrimary||w._out)return;const m=stateOf(w)==='mini';
      if(!m&&(!e.target.closest('.pd-bar')||e.target.closest('button')))return;
      s={id:e.pointerId,x:e.clientX,y:e.clientY,m,p:m&&{...w._pos},pts:[]};if(m)w.style.zIndex=++z});
    w.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
      if(!s.on){if(Math.hypot(dx,dy)<6)return;s.on=true;w.setPointerCapture(e.pointerId);w.classList.add('drag');if(s.m)w.classList.add('held')}
      s.pts.push([e.timeStamp,e.clientX,e.clientY]);while(s.pts.length>2&&e.timeStamp-s.pts[0][0]>90)s.pts.shift();
      if(s.m){const y=s.p.y+dy;w._pos={x:s.p.x+dx,y};const r=miniR(w);r.y=Math.max(r.y,y);put(w,r);s.low=e.clientY>G().dockTop-6;w.classList.toggle('drop',s.low)}
      else{s.dy=Math.max(0,dy);w.style.transform=`translateY(${s.dy}px)`}});
    const end=e=>{if(!s||e.pointerId!==s.id)return;const g=s;s=null;w.classList.remove('drag','held','drop');if(!g.on)return;w._mv=Date.now();
      const a=g.pts[0],b=g.pts.at(-1),t=b[0]-a[0],ok=e.type!=='pointercancel',still=e.timeStamp-b[0]>80||!t,vx=still?0:(b[1]-a[1])/t,vy=still?0:(b[2]-a[2])/t;
      if(!g.m){w.style.transform='';if(ok&&(g.dy>CLOSE_DY||g.dy>20&&vy>CLOSE_V))close(w);return}
      if(ok&&(g.low||vy>THROW_V&&vy>Math.abs(vx)*1.5&&e.clientY-g.y>30)){
        w._out=true;w.classList.add('out');w.style.top=innerHeight+20+'px';
        setTimeout(()=>{w._out=false;setState(w,'off');setTimeout(()=>w.classList.remove('out'),260)},240)}
      else put(w,miniR(w))};
    w.addEventListener('pointerup',end);w.addEventListener('pointercancel',end);
  }

  /* ---------- 사진 넘기기: 앞 · 지금 · 다음 세 장이 나란히 손가락을 따라 밀린다.
     넘기기로 정해지면 자리를 먼저 바꾸고 남은 거리만 미끄러지므로, 움직이는 중에 다시 잡아도 이어진다 ---------- */
  const SHOT=`<div class="pd-shot"><div class="pd-track">${'<div class="pd-slide"><div class="blur"></div><div class="img"></div></div>'.repeat(3)}</div><div class="pd-flash"></div></div>`;
  const ars={}; // 사진 비율
  const xOf=tr=>{const t=getComputedStyle(tr).transform;return t==='none'?0:new DOMMatrix(t).m41};
  const settle=tr=>{tr.style.transition=calm.matches?'none':'transform .34s cubic-bezier(.22,1,.36,1)';tr.style.transform='translateX(0)'};
  function fill(w,e,src){
    if(e._src!==src){e._src=src;e.style.setProperty('--i',pdUrl(src))}
    const done=()=>{if(e._src!==src)return;const a=ars[src],r=openR(w),b=q('.pd-strip',w)?(r.w-16)/(r.h-180):(r.w-16)/(r.h-60);
      e.classList.toggle('fit',stateOf(w)!=='mini'&&Math.min(b/a,a/b)<.8);if(src===w._src&&stateOf(w)==='mini')put(w,miniR(w))};
    if(ars[src])done();else{const i=new Image();i.onload=()=>{ars[src]=i.naturalWidth/i.naturalHeight;done()};i.src=src}
  }
  function show(w,l,i,dir=0){
    const n=l.length,tr=q('.pd-track',w),S=w._sl||(w._sl=qa('.pd-slide',w));i=(i%n+n)%n;
    if(dir>0)S.push(S.shift());if(dir<0)S.unshift(S.pop());w._src=l[i].src;
    S.forEach((e,k)=>{e.style.transform=`translateX(calc(${(k-1)*100}% + ${(k-1)*GAP}px))`;fill(w,e,l[(i+k-1+n)%n].src)});
    if(!dir){tr.style.transition='none';tr.style.transform='';return}
    const from=xOf(tr)+dir*(tr.offsetWidth+GAP);tr.style.transition='none';tr.style.transform=`translateX(${from}px)`;void tr.offsetWidth;settle(tr);
  }
  const photoMini=(w,base)=>{const a=ars[w._src]||.69,mw=a>1.15?base*1.3:base;return[Math.round(mw),Math.round(mw/a)+30]};
  function swipe(w,step){
    const e=q('.pd-shot',w),tr=q('.pd-track',w);let g=null;
    e.addEventListener('pointerdown',v=>{if(g||stateOf(w)!=='open'||!v.isPrimary)return;g={id:v.pointerId,x:v.clientX,y:v.clientY,pts:[]}});
    e.addEventListener('pointermove',v=>{if(!g||v.pointerId!==g.id)return;const dx=v.clientX-g.x,dy=v.clientY-g.y;
      if(!g.on){if(Math.hypot(dx,dy)<6)return;if(Math.abs(dy)>Math.abs(dx)){g=null;return}g.on=true;g.x0=v.clientX;g.base=xOf(tr);tr.style.transition='none';e.setPointerCapture(v.pointerId)}
      g.pts.push([v.timeStamp,v.clientX]);while(g.pts.length>2&&v.timeStamp-g.pts[0][0]>90)g.pts.shift();
      const x=g.base+v.clientX-g.x0;tr.style.transform=`translateX(${w._one?x*.3:x}px)`}); // 한 장뿐이면 뻑뻑하게
    const end=v=>{if(!g||v.pointerId!==g.id)return;const s=g;g=null;if(!s.on)return;
      const a=s.pts[0],b=s.pts.at(-1),old=v.timeStamp-b[0]>80,sp=old||b[0]===a[0]?0:(b[1]-a[1])/(b[0]-a[0]),x=xOf(tr);
      const d=v.type==='pointercancel'||w._one?0:Math.abs(sp)>SWIPE_V?(sp*(b[1]-s.x0)>0?-Math.sign(sp):0):Math.abs(x)>tr.offsetWidth*SWIPE_PART?-Math.sign(x):0;
      d?step(d):settle(tr)};
    e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end);
  }
  // 작은 사진 단추는 보일 때만 불러온다
  let io=null;
  const lazy=w=>{io=io||new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.style.setProperty('--i',pdUrl(e.target.dataset.bg));io.unobserve(e.target)}}),{rootMargin:'120px'});qa('[data-bg]',w).forEach(b=>io.observe(b))};

  /* ---------- 창마다 내용 (처음 열 때 만든다) ---------- */
  const W={}; // booth · folder · photos · talk
  const of=(x,gift)=>x.images.filter(i=>i.src&&!!i.gift===gift);

  function booth(){
    if(W.booth)return W.booth;
    let pics=of(p,false);if(!pics.length)pics=[{src:p.cover||PAIRS[0].cover}]; // 사진이 없는 페어: 표지
    const w=W.booth=make('booth','Photo Booth',`${SHOT}<div class="pd-strip">${pics.map((x,i)=>`<button type="button" data-i="${i}" data-bg="${esc(x.src)}" aria-label="사진 ${i+1}"></button>`).join('')}</div>
      <div class="pd-tools"><button type="button" class="pd-all">전체 보기</button><button type="button" class="pd-snap" aria-label="찍기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.4"/></svg></button><span class="pd-count"></span></div>`);
    const strip=q('.pd-strip',w);let bi=0;w._one=pics.length<2;
    const to=(i,dir=0)=>{bi=w._bi=(i+pics.length)%pics.length;show(w,pics,bi,dir);q('.pd-count',w).textContent=`${bi+1} / ${pics.length}`;
      [...strip.children].forEach((b,k)=>b.classList.toggle('cur',k===bi));const b=strip.children[bi];strip.scrollTo({left:b.offsetLeft-strip.clientWidth/2+24,behavior:'smooth'})};
    w._mini=()=>photoMini(w,innerWidth*.4);w._draw=()=>to(bi);w._pick=i=>{const d=i-bi;to(i,Math.abs(d)===1?d:0)};w._to=i=>to(i);
    lazy(w);swipe(w,d=>to(bi+d,d));to(0);return w;
  }

  function game(){ // 도트 방. 작게 두면 게임 대신 그 방 그림만 보인다
    if(W.game)return W.game;
    const w=W.game=make('game','room.exe',`<iframe src="${pdGameSrc(p.id)}" title="room.exe"></iframe>`,'pd-game');
    q('.pd-body',w).style.setProperty('--i',pdUrl(`game/assets/bg-${p.id}.png`));w._mini=()=>[160,150];return w;
  }

  let fp=null,fk=''; // 폴더 창이 보는 페어 · 그 안의 자리('' · prompts · log)
  const root=()=>home&&fp===p,items=()=>fk==='prompts'?fp.prompts:fp.posts;
  function folder(){
    if(W.folder)return W.folder;
    const w=W.folder=make('folder',p.name,'');
    w._mid=()=>fk?44+22+48*Math.max(2,items().length)+8:Math.max(136,44+(root()?Math.ceil(PAIRS.length/3):1)*92);
    w._mini=()=>fk?[150,30+12+32*Math.min(5,Math.max(2,items().length))]:[212,112];
    q('.pd-bar',w).insertAdjacentHTML('beforeend','<button type="button" class="pd-act up" data-up></button>');return w;
  }
  function folderTo(k,x=fp||p){
    const w=folder(),fold=(attr,name,n)=>`<button type="button" class="pd-fold" ${attr}><span class="ic"></span><span>${esc(name)}${n==null?'':`<small>${n}</small>`}</span></button>`;
    fp=x;fk=k;setTitle(w,k?PD_SUB[k]:fp.name);
    const up=q('.up',w);up.hidden=!k&&(!home||root());up.textContent=k?fp.name:p.name;
    q('.pd-body',w).innerHTML=root()?`<div class="pd-folders">${PAIRS.map(x=>fold(`data-pair="${esc(x.id)}" style="--p2:${esc(x.pal[1])}"`,x.name)).join('')}</div>`
      :!k?`<div class="pd-folders" style="--p2:${esc(fp.pal[1])}">${fold('data-f="prompts"','프롬프트',fp.prompts.length)}${fold('data-f="photos"','사진',fp.images.filter(i=>i.src).length)}${fold('data-f="log"','로그',fp.posts.length)}</div>`
      :items().length?`<div class="pd-rows">${items().map((n,i)=>`<button type="button" class="row${k==='log'&&readSet.has(fp.id+n.id)?' read':''}" data-n="${i}"><span>${esc(n.title)}</span><time>${esc(n.date||'').replaceAll('-','.')}</time></button>`).join('')}</div>`
      :`<div class="pd-empty">${k==='log'?'아직 로그가 없어요':'아직 프롬프트가 없어요'}</div>`;
    if(stateOf(w)==='open')put(w,openR(w));
  }

  let pk='';
  function photosTo(gift,x=p){
    const w=W.photos||(W.photos=Object.assign(make('photos','사진',''),{_mini:()=>[150,180]})),key=x.id+gift;if(pk===key)return w;pk=key;w._of=x;w._gift=!!gift;
    const a=of(x,false),b=of(x,true),l=w._l=gift?b:a;setTitle(w,home&&x!==p?x.name:'사진');
    q('.pd-body',w).innerHTML=`<div class="pd-seg"><button type="button" class="${gift?'':'on'}" data-s="0">사진 ${a.length}</button><button type="button" class="${gift?'on':''}" data-s="1">선물 ${b.length}</button></div>`
      +(l.length?`<div class="pd-pgrid">${l.map((i,k)=>`<button type="button" data-v="${k}" data-bg="${esc(i.src)}" aria-label="사진 ${k+1}"></button>`).join('')}</div>`:`<div class="pd-empty">${gift?'아직 선물이 없어요':'아직 사진이 없어요'}</div>`);
    lazy(w);return w;
  }
  const alive=f=>[...wins].find(w=>stateOf(w)!=='off'&&f(w));
  // 미리보기: 사진마다 창 하나. from = 목록이 나온 사진 창 {pair, gift} (새로고침 뒤 목록을 다시 만든다)
  function viewWin(l,i,from){
    let w=alive(x=>x._view&&x._src===l[i].src);
    if(!w){w=make('photos','',SHOT,'pd-prev');w._temp=w._view=true;w._from=from;w._mini=()=>photoMini(w,innerWidth*.3);w._one=l.length<2;let k=i;
      const to=(n,dir=0)=>{k=(n+l.length)%l.length;setTitle(w,`${k+1} / ${l.length}`);show(w,l,k,dir)};
      w._draw=()=>show(w,l,k);to(i);swipe(w,d=>to(k+d,d))}
    return w;
  }
  const view=(l,i,from)=>open(viewWin(l,i,from),true);
  function noteWin(n,pid){ // 프롬프트
    let w=alive(x=>x._note===n.id);
    if(!w){w=make('folder',n.title,`<h3>${esc(n.title)}</h3>${esc(n.body||'').replace(/\n/g,'<br>')}`,'pd-pnote');q('.pd-body',w).classList.add('pn-body');
      q('.pd-bar',w).insertAdjacentHTML('beforeend',actBtn('copy','본문 복사','data-copy'));
      Object.assign(w,{_text:n.body||'',_note:n.id,_pid:pid,_temp:true,_mid:()=>420,_mini:()=>[136,150]})}
    return w;
  }
  const note=(n,pid)=>open(noteWin(n,pid),true);
  function postWin(pid,poid){ // 로그 글: 종이는 메모와 같고, 길어서 화면을 다 쓴다. 본문은 글 파일에서 읽는다
    const x=pairOf(pid),po=x?.posts.find(n=>n.id===poid);if(!po||!layer)return null;const key=pid+'/'+poid;
    let w=alive(v=>v._post===key);
    if(!w){w=make('folder',po.title,'','pd-pnote pd-post');const b=q('.pd-body',w);b.classList.add('pn-body');
      q('.pd-bar',w).insertAdjacentHTML('beforeend',actBtn('link','글 링크 복사','data-link'));
      Object.assign(w,{_temp:true,_mini:()=>[150,170]});
      ReadPos.watch(b,()=>stateOf(w)==='open'?w._post:null);postFill(w,x,po)}
    markRead(pid+poid);if(W.folder&&fk==='log')folderTo('log');return w;
  }
  function postFill(w,x,po){ // 글 넣기. 이전 글 · 다음 글은 창을 새로 열지 않고 이 창의 내용만 바꾼다 (뒤로 가기는 그대로 목록으로)
    const key=w._post=x.id+'/'+po.id,b=q('.pd-body',w);setTitle(w,po.title);
    b.innerHTML=`<h3>${esc(po.title)}</h3><time class="pn-date">${esc(po.date)}</time><div class="post-body" aria-busy="true"></div>${postNav(x,po.id)}`;b.scrollTop=0;
    HubData.post(x.id,po.id).then(d=>{if(w._post!==key)return;loadPostFont(d);
      q('.post-body',w).outerHTML=PostFormat.renderPost(d,{defaults:SITE.type,pair:{a:x.a,b:x.b},style:PostFormat.typeVars(d.type,SITE.type)});ReadPos.resume(b,key)},
      ()=>{if(w._post===key)q('.post-body',w).outerHTML='<p class="pd-empty">글을 불러오지 못했어요</p>'});
  }
  const reading=()=>stack.at(-1)?.w._post; // 지금 크게 열어 읽는 글 '페어/글'
  function post(pid,poid,nested){const w=postWin(pid,poid);if(w)open(w,nested)}

  /* ---------- Talk: 화면만 여기서 만들고, 대화는 talk.js 가 넣는다. 줄여 놔도 계속 들어온다 ---------- */
  function talkUI(){
    if(W.talk)return W.talk._ui;
    const w=W.talk=make('talk','Talk','<div class="kk-view kk-friends"></div><div class="kk-view kk-room" hidden><div class="kk-msgs" role="log" aria-live="polite"></div><div class="kk-input" aria-hidden="true"><span>보기만 할 수 있는 채팅방이에요</span></div></div>','pd-kakao');
    q('.pd-bar',w).insertAdjacentHTML('beforeend','<button type="button" class="pd-act" data-klist>목록</button>');
    const msgs=q('.kk-msgs',w),end=()=>{msgs.scrollTop=msgs.scrollHeight};
    w._mini=()=>[186,136];w._draw=()=>{if(stateOf(w)==='off')return;requestAnimationFrame(end);setTimeout(end,440);HubTalk.step()}; // 창이 커지고 작아지는 동안에도 마지막 말이 보이게
    return w._ui={win:w,friends:q('.kk-friends',w),room:q('.kk-room',w),msgs,shown:()=>stateOf(w)!=='off',stick:()=>stateOf(w)==='mini',
      mode:name=>{w.classList.toggle('inroom',!!name);setTitle(w,name||'Talk')}};
  }
  function talk(id){ // id 가 없으면: 페어 화면은 그 페어 방, 홈은 목록부터
    const u=talkUI();
    if(id)HubTalk.enter(id);else if(!HubTalk.cur())home||u.shown()?HubTalk.leave():HubTalk.enter(p.id);
    open(u.win);
  }

  /* ---------- 알림 밀기: 처음 움직인 쪽(위 또는 옆)으로 방향을 고정한다. 짧게 튕겨도 지워지고, 아래로는 뻑뻑하게 조금만 ---------- */
  function swipeCard(card,{hold,rest,gone}){
    let s=null;const at=(ax,v)=>`translate${ax}(${v}px)`;
    card.addEventListener('pointerdown',e=>{if(!phone()||s||!e.isPrimary)return;s={id:e.pointerId,x:e.clientX,y:e.clientY,pts:[]};card._swiped=false;hold();card.style.transition='none'});
    card.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
      if(!s.ax){if(Math.hypot(dx,dy)<7)return;s.ax=Math.abs(dx)>Math.abs(dy)?'X':'Y';s.o=s.ax==='X'?dx:dy;card._swiped=true;card.setPointerCapture(e.pointerId)}
      let v=(s.ax==='X'?dx:dy)-s.o;if(s.ax==='Y'&&v>0)v=14*(1-Math.exp(-v/60));s.v=v;s.pts.push([e.timeStamp,v]);while(s.pts.length>2&&e.timeStamp-s.pts[0][0]>90)s.pts.shift();
      card.style.transform=at(s.ax,v);card.style.opacity=s.ax==='X'?Math.max(.3,1-Math.abs(v)/320):1});
    const end=e=>{if(!s||e.pointerId!==s.id)return;const g=s;s=null;card.style.transition='';if(!g.ax){rest();return}
      const a=g.pts[0],b=g.pts.at(-1),sp=e.timeStamp-b[0]>80||a[0]===b[0]?0:(b[1]-a[1])/(b[0]-a[0]),v=g.v,X=g.ax==='X';
      const out=e.type!=='pointercancel'&&(X?(Math.abs(v)>90||Math.abs(sp)>.35&&sp*v>0):(v<-28||sp<-.3));
      if(out){card.style.transform=X?at('X',Math.sign(v)*(innerWidth+20)):at('Y',-(card.offsetHeight+60));card.style.opacity=X?0:1;setTimeout(gone,200)}
      else{card.style.transform='';card.style.opacity='';rest()}};
    card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
  }

  /* ---------- 누르기 ---------- */
  function dock(k){
    if(k==='memo'){if(!W.folder||stateOf(W.folder)!=='mini')folderTo('',p);open(W.folder)} // 작게 둔 폴더는 보던 자리 그대로
    else if(k==='booth')open(booth());else if(k==='photos')open(photosTo(false));else if(k==='kakao')talk();
  }
  function icon(k){if(k==='game')open(game());else if(k==='booth')open(booth());else if(k==='photos')open(photosTo(false));else{folderTo(k,p);open(W.folder)}}
  // 독 · 바탕화면 아이콘은 넓은 화면의 처리보다 먼저 받는다. 뜬 판(도구 · About)이 있으면 바깥 누르기는 닫기만
  document.addEventListener('click',e=>{
    if(!layer||!phone())return;const t=s=>e.target.closest(s);let b;
    if(b=t('.hub-dock-item[data-open]')){e.stopImmediatePropagation();dock(b.dataset.open);return}
    if(t('#pdHome')){e.stopImmediatePropagation();e.preventDefault();go('#/');return}
    if(t('#dock,.subnav,.about,.kk-noti'))return;
    if(subnavState==='open'||!about.classList.contains('min')){e.stopImmediatePropagation();e.preventDefault();pops();return}
    if(b=t('[data-go]')){e.stopImmediatePropagation();icon(b.dataset.go)}
  },true);
  function tap(e){
    const t=s=>e.target.closest(s),w=t('.pd-win');let b;if(!w||w._mv&&Date.now()-w._mv<300)return; // 끌고 난 뒤의 click 은 버린다
    if(t('[data-x]'))return close(w);
    if(stateOf(w)==='mini')return open(w);
    if(stateOf(w)!=='open')return;
    if(t('[data-min]'))return mini(w);
    if(t('[data-klist]'))return HubTalk.leave();if(b=t('[data-kk]'))return HubTalk.enter(b.dataset.kk);
    if(b=t('[data-copy]'))return copyText(w._text,b);
    if(b=t('[data-link]'))return copyPostLink(...w._post.split('/'),b);
    if(b=t('.po-nav [data-post]')){const x=pairOf(b.dataset.pair),po=x?.posts.find(n=>n.id===b.dataset.post);if(po){postFill(w,x,po);markRead(x.id+po.id);if(W.folder&&fk==='log')folderTo('log')}return}
    if(t('[data-up]'))return folderTo('',fk?fp:p);
    if(b=t('[data-pair]'))return folderTo('',pairOf(b.dataset.pair));
    if(b=t('[data-f]'))return b.dataset.f==='photos'?open(photosTo(false,fp)):folderTo(b.dataset.f);
    if(b=t('[data-i]'))return w._pick(+b.dataset.i);
    if(t('.pd-all'))return open(photosTo(false));
    if(t('.pd-snap')){const f=q('.pd-flash',w);f.classList.remove('go');void f.offsetWidth;f.classList.add('go');return}
    if(b=t('[data-s]'))return photosTo(b.dataset.s==='1',w._of);
    if(b=t('[data-v]'))return view(w._l,+b.dataset.v,{pair:w._of?.id||'',gift:!!w._gift});
    if(b=t('[data-n]')){const n=items()[+b.dataset.n];return fk==='log'?post(fp.id,n.id,true):note(n,fp.id)}
  }
  addEventListener('keydown',e=>{if(e.key==='Escape'&&phone()&&stack.length&&subnavState!=='open'&&about.classList.contains('min'))history.back()});
  {let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{if(!layer||!phone())return;
    wins.forEach(w=>{if(stateOf(w)==='mini')put(w,miniR(w));if(stateOf(w)==='open')put(w,openR(w))})},120)})}

  /* ---------- 화면이 바뀔 때 (본 스크립트 pdScope): 페어 화면이면 그 페어만, 아니면 모두. 창은 새로 시작한다 ---------- */
  function reset(){if(scoped!==undefined)window.HubTalk?.stop();stack=[];wins.forEach(w=>w.remove());wins.clear();for(const k in W)delete W[k];pk='';fk='';fp=null;scoped=undefined}
  function mount(){if(layer)return;layer=document.createElement('div');layer.id='mLayer';layer.innerHTML='<i class="m-safe"></i>';document.body.append(layer);layer.addEventListener('click',tap);
    document.addEventListener('touchstart',()=>{},{passive:true})} // 아이폰 사파리는 이게 있어야 :active(누르는 느낌)가 보인다
  function scope(r){
    mount();
    const id=r.view==='pair'?r.pair.id:'';
    if(id!==scoped){scoped=id;reset();scoped=id;home=!id;
      p=id?r.pair:{id:'',name:'폴더',pal:['#5D8A6E','#A8CFB5','#EFE6A8','#3F6650'],images:PAIRS.flatMap(x=>x.images),prompts:[],posts:[]};
      p.pal.forEach((c,i)=>layer.style.setProperty('--p'+(i+1),c))}
    sync();if(r.page==='gallery')open(photosTo(false));
  }
  /* ---------- 새로고침해도 창 그대로 (index.html 의 winSave / winRestore 가 sessionStorage 에 넣고 꺼낸다) ----------
     창마다: 종류 · 내용 · 상태(mini/open) · 작은 창 자리 · 겹친 순서 · 크게 연 순서(뒤로 가기 단계) · 스크롤 */
  const pairX=id=>id?pairOf(id)||p:p; // '' = 홈의 «폴더»(모든 페어)
  function snapshot(){
    if(!layer)return null;
    const desc=w=>w===W.booth?{k:'booth',bi:w._bi||0}:w===W.folder?{k:'folder',fp:fp?fp.id:'',fk}:w===W.photos?{k:'photos',pair:w._of?.id||'',gift:!!w._gift}
      :w===W.game?{k:'game'}:w===W.talk?{k:'talk',room:window.HubTalk?.cur()||null}:w._view?{k:'view',from:w._from||null,src:w._src}:w._note?{k:'note',pid:w._pid,id:w._note}:w._post?{k:'post',key:w._post}:null;
    return{items:[...wins].filter(w=>stateOf(w)!=='off').map(w=>{const d=desc(w);if(!d)return null;const i=at(w),b=q('.pd-body',w);
      return Object.assign(d,{st:stateOf(w),pos:w._pos||null,z:+w.style.zIndex||0,si:i,prev:i>=0?stack[i].prev:null,scroll:b?b.scrollTop:0})}).filter(Boolean)};
  }
  function build(s){
    if(s.k==='booth'){const w=booth();if(s.bi)w._to(s.bi);return w}
    if(s.k==='game')return home?null:game();
    if(s.k==='folder'){folderTo(s.fk||'',pairX(s.fp));return W.folder}
    if(s.k==='photos')return photosTo(!!s.gift,pairX(s.pair));
    if(s.k==='view'&&s.from){const l=of(pairX(s.from.pair),!!s.from.gift),i=l.findIndex(e=>e.src===s.src);return i<0?null:viewWin(l,i,s.from)}
    if(s.k==='note'){const n=pairOf(s.pid)?.prompts.find(n=>n.id===s.id);return n?noteWin(n,s.pid):null}
    if(s.k==='post'){const[a,b]=String(s.key).split('/');return postWin(a,b)}
    if(s.k==='talk'&&window.HubTalk){const u=talkUI();if(s.room)HubTalk.enter(s.room);return u.win}
    return null;
  }
  function restore(snap){
    if(!layer||!snap||!Array.isArray(snap.items))return;
    const made=[...snap.items].sort((a,b)=>a.z-b.z).map(s=>({s,w:build(s)})).filter(x=>x.w);
    made.filter(x=>x.s.st==='mini').forEach(({s,w})=>{w._pos=s.pos||null;setState(w,'mini')});
    const opens=made.filter(x=>x.s.st==='open').sort((a,b)=>a.s.si-b.s.si),d=history.state?.d||0;
    if(opens.length){
      // 브라우저 기록이 저장할 때의 뒤로 가기 단계와 맞으면 그대로 쌓는다 → 뒤로 가기가 전처럼 한 창씩 닫는다
      if(d===opens.length)opens.forEach(({s,w})=>{stack.push({w,prev:s.prev||'off'});setState(w,'open')});
      else{const top=opens.at(-1).w;if(d>0){stack.push({w:top,prev:'off'});history.replaceState({d:1},'');setState(top,'open')}else open(top)}
    }
    made.forEach(({s,w})=>{const b=q('.pd-body',w);if(b&&s.scroll>0){let n=0;const go=()=>{b.scrollTop=s.scroll;if(b.scrollTop<s.scroll-2&&++n<30)setTimeout(go,100)};go()}});
    sync();
  }
  return{scope,reset,sync,go,post,reading,talk,talkUI,swipeCard,snapshot,restore};
})();
