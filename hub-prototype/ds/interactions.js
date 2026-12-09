/* =====================================================================
   hub interactions · hub-prototype/index.html 의 동작을 기준으로 뽑은 공용 모음
   - HubUI.init(root)        : root 안 data-속성 부품에 동작을 붙인다. 정리 함수를 돌려준다.
   - HubUI.drawer(el,opt)    : 리더 드로어. {open, close, isOpen}
   - HubUI.lightbox(el,opt)  : 라이트박스. {open(i), close, go(d)}
   - HubUI.disclosure(btn)   : 펼침 메뉴. {set('open'|'closed'|'pinned')}
   - HubUI.toast(text)
   라우터와 함께 쓸 때 (허브처럼 주소로 여닫는 경우)
   - opt.onRequestClose 를 주면 닫기 요청(✕·바깥·Esc·끌어내리기)이 직접 닫지 않고 이 함수를 부른다.
     라우터가 주소를 바꾸고, 주소가 바뀌면 라우터가 close() 를 부르면 된다. 뒤로 가기·링크 공유가 그대로 산다.
   공통 수치 (허브와 같음)
   - 드래그 판정 6px · 좌우 스와이프 50px · 아래로 끌어 닫기 120px · 토스트 1.8초 · 글자 14~22px
   - Esc 는 맨 위 하나만 닫는다: 전체 화면 → 라이트박스 → 드로어 → 펼침 메뉴
   - 닫으면 연 버튼으로 포커스를 돌려준다
   ===================================================================== */
(function(){
const DRAG_SLOP=6, SWIPE_X=50, SWIPE_DOWN=120, TOAST_MS=1800, FS_MIN=14, FS_MAX=22;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow=()=>innerWidth<820;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const store={get:(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};

/* Esc 스택: 나중에 열린 것이 먼저 닫힌다 */
const layers=[];
function pushLayer(fn){layers.push(fn);return()=>{const i=layers.indexOf(fn);if(i>=0)layers.splice(i,1)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&layers.length){e.preventDefault();layers[layers.length-1]()}});

/* 1. 기울이는 카드 [data-tilt] ------------------------------------- */
function tilt(el,sig){
  el.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced())return;
    const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
    el.classList.add('tilting');el.style.transform=`rotateY(${(x-.5)*10}deg) rotateX(${(.5-y)*10}deg) translateZ(10px)`;
    el.style.setProperty('--mx',x*100+'%');el.style.setProperty('--my',y*100+'%')},sig);
  el.addEventListener('pointerleave',()=>{el.classList.remove('tilting');el.style.transform=''},sig);
}

/* 2. 탭 잉크 .tabs > .tab-ink  (data-local 이면 누를 때 직접 바꾼다. 아니면 링크 이동에 맡긴다) */
function tabs(box,sig){
  const ink=$('.tab-ink',box);if(!ink)return;
  const place=t=>{if(!t)return;ink.style.left=t.offsetLeft+'px';ink.style.width=t.offsetWidth+'px'};
  const cur=()=>$('.tab.on',box);
  if(box.hasAttribute('data-local'))box.addEventListener('click',e=>{const t=e.target.closest('.tab');if(!t)return;
    $$('.tab',box).forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-selected',x===t)});place(t)},sig);
  place(cur());document.fonts&&document.fonts.ready.then(()=>place(cur()));
  addEventListener('resize',()=>place(cur()),sig);
}

/* 3. 하나만 고르기 [data-choice] : 'choice' 이벤트로 값을 알린다 (허브는 이걸 받아 목록을 다시 그린다) */
function choice(group,sig){
  group.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!group.contains(b))return;
    $$('button',group).forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
    group.dispatchEvent(new CustomEvent('choice',{bubbles:true,detail:b.dataset.value??b.dataset.f??b.textContent.trim()}))},sig);
}

/* 4. 스위치·슬라이더 */
function sw(el,sig){el.addEventListener('click',()=>el.setAttribute('aria-checked',el.getAttribute('aria-checked')!=='true'),sig)}
function range(el,sig){const f=()=>el.style.setProperty('--v',(el.value-(el.min||0))/((el.max||100)-(el.min||0))*100+'%');f();el.addEventListener('input',f,sig)}

/* 5. 펼침 메뉴 [data-disclosure="#target"] · 상태 3가지 ---------------
   closed / open(바깥 클릭·Esc·안의 링크로 닫힘) / pinned(도구 페이지처럼 늘 펼침, 버튼이 안 먹음) */
function disclosureOf(btn,sig){
  if(btn._hub)return btn._hub;
  const target=$(btn.dataset.disclosure);if(!target)return null;let state='closed',drop=null;
  const set=s=>{state=s;const open=s!=='closed';target.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);btn.classList.toggle('active',s==='pinned');
    if(s==='open'&&!drop)drop=pushLayer(()=>{set('closed');btn.focus()});if(s!=='open'&&drop){drop();drop=null}};
  btn.setAttribute('aria-controls',target.id);set(target.hasAttribute('data-pinned')?'pinned':'closed');
  btn.addEventListener('click',e=>{e.stopPropagation();if(state==='pinned')return;set(state==='open'?'closed':'open')},sig);
  document.addEventListener('click',e=>{if(state==='open'&&!target.contains(e.target))set('closed')},sig);
  target.addEventListener('click',e=>{if(state==='open'&&e.target.closest('a,[data-close-menu]'))set('closed')},sig);
  return btn._hub={set,get state(){return state}};
}

/* 6. 접는 창 [data-minimize] (창에 data-persist="키" 가 있으면 저장, 좁은 화면은 접힌 채 시작) */
function windowOf(win,sig){
  if(win._hub)return win._hub;
  const btn=$('[data-minimize]',win),key=win.dataset.persist;
  const set=min=>{win.classList.toggle('min',min);if(btn){btn.textContent=min?'+':'–';btn.setAttribute('aria-label',min?'펼치기':'접기')}if(key)store.set(key,min?'min':'open')};
  if(key)set(store.get(key)==='min'||narrow());
  btn&&btn.addEventListener('click',()=>set(!win.classList.contains('min')),sig);
  const summon=()=>{set(false);win.classList.remove('flash');void win.offsetWidth;win.classList.add('flash')};
  return win._hub={set,summon};
}

/* 7. 커버플로 [data-coverflow] > .slide -------------------------------
   끌기·방향키·옆 칸 누르기. 가운데 칸을 누르면 원래 동작(링크 이동)을 그대로 두고 'slideopen' 이벤트도 보낸다 */
function coverflow(flow,sig){
  const slides=$$('.slide',flow),n=slides.length,ctl=flow.nextElementSibling,dots=ctl?$$('.dots i',ctl):[];
  let cur=0,drag=null,moved=false;const gap=()=>narrow()?150:230;
  const lay=(off=0)=>{slides.forEach((s,i)=>{const d=i-cur+off,a=Math.abs(d);
    s.style.transform=`translateX(${d*gap()}px) translateZ(${-a*150}px) rotateY(${-d*32}deg) scale(${a<.5?1.04:1})`;
    s.style.zIndex=100-Math.round(a*10);s.style.opacity=a>3.2?0:1-a*.18;s.style.filter=`blur(${Math.max(0,a-1)*2}px) saturate(${1-a*.15})`});
    dots.forEach((d,i)=>d.classList.toggle('on',i===cur))};
  const go=i=>{cur=(i+n)%n;lay()};
  flow.tabIndex=0;flow.setAttribute('aria-roledescription','carousel');
  flow.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')go(cur-1);if(e.key==='ArrowRight')go(cur+1)},sig);
  flow.addEventListener('pointerdown',e=>{drag={x:e.clientX};moved=false;slides.forEach(s=>s.style.transition='none')},sig);
  flow.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;
    if(!moved&&Math.abs(dx)>DRAG_SLOP){moved=true;flow.setPointerCapture(e.pointerId);flow.classList.add('drag')}if(moved)lay(dx/gap())},sig);
  const end=e=>{if(!drag)return;const dx=e.clientX-drag.x;drag=null;flow.classList.remove('drag');slides.forEach(s=>s.style.transition='');go(cur+Math.round(-dx/gap()))};
  flow.addEventListener('pointerup',end,sig);flow.addEventListener('pointercancel',end,sig);
  slides.forEach((s,i)=>s.addEventListener('click',e=>{if(moved){e.preventDefault();return}
    if(i!==cur){e.preventDefault();go(i);return}flow.dispatchEvent(new CustomEvent('slideopen',{detail:i}))},sig));
  if(ctl){$('[data-prev]',ctl)?.addEventListener('click',()=>go(cur-1),sig);$('[data-next]',ctl)?.addEventListener('click',()=>go(cur+1),sig)}
  addEventListener('resize',()=>lay(),sig);lay();
  return{go,get index(){return cur}};
}

/* 8. 드로어 (리더) ------------------------------------------------------
   안쪽 약속: .rd-body(스크롤), .progress i(진행바), [data-close], [data-fs="±1"], [data-prev]/[data-next]
   opt: onRequestClose, onPrev, onNext, fsKey(기본 'hub-fs') */
function drawerOf(d,opt={}){
  if(d._hub){Object.assign(d._hub.opt,opt);return d._hub}
  const o={fsKey:'hub-fs',...opt};
  const scrim=$('.scrim')||document.body.appendChild(Object.assign(document.createElement('div'),{className:'scrim'}));
  let opener=null,drop=null,sy=null;
  const body=()=>$('.rd-body',d),bar=()=>$('.progress i',d);
  const request=()=>o.onRequestClose?o.onRequestClose():close();
  const applyFs=()=>{const fs=+store.get(o.fsKey,16);d.style.setProperty('--fs',fs+'px');body()?.style.setProperty('--fs',fs+'px')};
  // 드로어 안은 다시 그려질 수 있으니(허브는 글마다 innerHTML 을 바꾼다) 이벤트는 위임으로 받는다
  d.addEventListener('click',e=>{const t=e.target.closest('[data-close],[data-fs],[data-prev],[data-next]');if(!t||t.disabled)return;
    if(t.hasAttribute('data-close'))request();
    else if(t.hasAttribute('data-fs')){store.set(o.fsKey,Math.min(FS_MAX,Math.max(FS_MIN,+store.get(o.fsKey,16)+ +t.dataset.fs)));applyFs()}
    else if(t.hasAttribute('data-prev'))o.onPrev&&o.onPrev();else o.onNext&&o.onNext()});
  d.addEventListener('scroll',e=>{const b=body();if(e.target!==b||!bar())return;bar().style.width=b.scrollTop/Math.max(1,b.scrollHeight-b.clientHeight)*100+'%'},true);
  d.addEventListener('touchstart',e=>{if(narrow()&&(body()?.scrollTop||0)<=0)sy=e.touches[0].clientY},{passive:true});
  d.addEventListener('touchmove',e=>{if(sy==null)return;const dy=e.touches[0].clientY-sy;if(dy>0){d.classList.add('dragging');d.style.transform=`translateY(${dy}px)`}},{passive:true});
  d.addEventListener('touchend',e=>{if(sy==null)return;const dy=e.changedTouches[0].clientY-sy;sy=null;d.classList.remove('dragging');d.style.transform='';if(dy>SWIPE_DOWN)request()});
  scrim.addEventListener('click',()=>{if(d.classList.contains('on'))request()});
  const open=from=>{if(!d.classList.contains('on'))opener=from||document.activeElement;
    d.classList.add('on');scrim.classList.add('on');d.setAttribute('aria-hidden','false');applyFs();
    const b=body();if(b){b.scrollTop=0;bar()&&(bar().style.width='0')}
    if(!drop)drop=pushLayer(request);setTimeout(()=>($('[data-close]',d)||d).focus({preventScroll:true}),50)};
  const close=()=>{if(!d.classList.contains('on'))return;d.classList.remove('on');scrim.classList.remove('on');d.setAttribute('aria-hidden','true');
    drop&&drop();drop=null;opener&&document.contains(opener)&&opener.focus({preventScroll:true});opener=null};
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-hidden','true');d.tabIndex=-1;
  return d._hub={open,close,opt:o,get isOpen(){return d.classList.contains('on')}};
}

/* 9. 라이트박스 ---------------------------------------------------------
   안쪽 약속: .lb-stage, [data-close], [data-prev], [data-next]
   opt: count, render(i) (그림·번호를 그리는 쪽), onRequestClose, onNav(i) (라우터가 주소로 넘길 때) */
function lightboxOf(L,opt={}){
  if(L._hub){Object.assign(L._hub.opt,opt);return L._hub}
  const o={...opt};let i=0,opener=null,drop=null,sx=null;
  const request=()=>o.onRequestClose?o.onRequestClose():close();
  const go=dlt=>{const n=o.count||1,j=(i+dlt+n)%n;if(o.onNav)o.onNav(j);else{i=j;o.render&&o.render(i)}};
  L.addEventListener('click',e=>{const t=e.target.closest('[data-close],[data-prev],[data-next]');if(!t)return;
    t.hasAttribute('data-close')?request():go(t.hasAttribute('data-prev')?-1:1)});
  addEventListener('keydown',e=>{if(!L.classList.contains('on'))return;if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
  L.addEventListener('pointerdown',e=>{if(e.target.closest('.lb-stage'))sx=e.clientX});
  L.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>SWIPE_X)go(dx<0?1:-1)});
  const open=(k=0,from)=>{if(!L.classList.contains('on'))opener=from||document.activeElement;i=k;o.render&&o.render(i);L.classList.add('on');
    if(!drop)drop=pushLayer(request);setTimeout(()=>$('[data-close]',L)?.focus({preventScroll:true}),50)};
  const close=()=>{if(!L.classList.contains('on'))return;L.classList.remove('on');drop&&drop();drop=null;opener&&document.contains(opener)&&opener.focus({preventScroll:true});opener=null};
  L.setAttribute('role','dialog');L.setAttribute('aria-modal','true');
  return L._hub={open,close,go,opt:o,get index(){return i}};
}

/* 10. 전체 화면 [data-fullscreen="#ws"] : 버튼 글자 바뀜, Esc 가 가장 먼저 푼다 */
function fullscreen(btn,sig){
  const ws=$(btn.dataset.fullscreen);if(!ws)return;let drop=null;
  const set=on=>{ws.classList.toggle('full',on);btn.textContent=on?'원래 크기':'전체 화면';if(on&&!drop)drop=pushLayer(()=>set(false));if(!on&&drop){drop();drop=null}};
  btn.addEventListener('click',()=>set(!ws.classList.contains('full')),sig);
}

/* 11. 토스트 */
function toast(text){let t=$('.toast.float');if(!t){t=document.createElement('div');t.className='toast float glass';t.setAttribute('role','status');document.body.appendChild(t)}
  t.innerHTML='<i></i>';t.append(text);t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),TOAST_MS)}

/* 12. HUD: 커서 십자선 · [data-hud-xy] 좌표 · [data-hud-time] 시계 · [data-hud-loc] 현재 주소 */
function hud(sig){
  const xy=$('[data-hud-xy]'),tm=$('[data-hud-time]'),loc=$('[data-hud-loc]');let cross=$('.cross'),made=false;
  if(document.body.hasAttribute('data-crosshair')&&!cross){cross=document.body.appendChild(Object.assign(document.createElement('div'),{className:'cross'}));made=true}
  if(cross||xy)addEventListener('pointermove',e=>{if(cross){cross.style.left=e.clientX+'px';cross.style.top=e.clientY+'px'}
    if(xy)xy.textContent=`x ${String(e.clientX).padStart(4,'0')} · y ${String(e.clientY).padStart(4,'0')}`},sig);
  let iv=null;if(tm){const tick=()=>tm.textContent=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});tick();iv=setInterval(tick,30000)}
  if(loc){const f=()=>loc.textContent='loc '+(location.hash.replace('#','')||'/');f();addEventListener('hashchange',f,sig)}
  return()=>{iv&&clearInterval(iv);made&&cross.remove()};
}

function init(root=document){
  const ac=new AbortController(),sig={signal:ac.signal},extra=[];
  $$('[data-tilt]',root).forEach(el=>tilt(el,sig));
  $$('.tabs',root).forEach(el=>tabs(el,sig));
  $$('[data-choice]',root).forEach(el=>choice(el,sig));
  $$('.switch',root).forEach(el=>sw(el,sig));
  $$('.range',root).forEach(el=>range(el,sig));
  $$('[data-disclosure]',root).forEach(el=>disclosureOf(el,sig));
  $$('[data-minimize]',root).forEach(el=>windowOf(el.closest('.about,[data-window]'),sig));
  $$('[data-summon]',root).forEach(el=>el.addEventListener('click',()=>{const w=$(el.dataset.summon);w&&windowOf(w,sig).summon()},sig));
  $$('[data-coverflow]',root).forEach(el=>coverflow(el,sig));
  $$('[data-fullscreen]',root).forEach(el=>fullscreen(el,sig));
  $$('[data-toast]',root).forEach(el=>el.addEventListener('click',()=>toast(el.dataset.toast),sig));
  // 라우터 없이 쓰는 간단 연결: 버튼으로 드로어 열기, 묶음으로 라이트박스 열기
  $$('[data-open-drawer]',root).forEach(el=>el.addEventListener('click',e=>{const d=$(el.dataset.openDrawer);if(!d)return;e.preventDefault();drawerOf(d).open(el)},sig));
  const groups={};$$('[data-lightbox]',root).forEach(el=>(groups[el.dataset.lightbox]??=[]).push(el));
  Object.values(groups).forEach(items=>{const L=$('#lightbox');if(!L)return;
    const render=i=>{const cs=getComputedStyle(items[i]),img=$('.lb-img',L),cnt=$('[data-count]',L);
      if(img)img.style.background=cs.backgroundImage!=='none'?cs.backgroundImage:cs.backgroundColor;
      if(cnt)cnt.textContent=`${String(i+1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}`};
    items.forEach((it,k)=>it.addEventListener('click',e=>{e.preventDefault();lightboxOf(L,{count:items.length,render,onNav:null,onRequestClose:null}).open(k,it)},sig))});
  if(root===document)extra.push(hud(sig));
  return()=>{ac.abort();extra.forEach(f=>f())};
}
window.HubUI={init,toast,drawer:drawerOf,lightbox:lightboxOf,disclosure:b=>disclosureOf(b,{}),window:w=>windowOf(w,{}),coverflow:f=>coverflow(f,{}),
  DRAG_SLOP,SWIPE_X,SWIPE_DOWN,TOAST_MS};
})();
