/* =====================================================================
   talk.js · 허브 화면의 대화(Talk) 앱 흉내 (index.html 본 스크립트 다음에 부른다)
   1. 상단 알림: 화면이 켜져 있으면 30초 뒤 한 번. 그 뒤로는 알림을 끈(×·밀기·눌러 들어가기) 때부터 20분 뒤에
      다음 알림이 온다. 안 끄고 두면 다음 알림은 오지 않는다. 페어 페이지에 들어가면 하나 더.
      페어 페이지에서 뜨는 알림은 언제나 그 페어 로그에서만 고른다.
      로그 글에서 아무 문장 하나를 띄우고, 누르면 그 로그 글 창이 열린다. 저절로 사라지지 않는다:
      컴퓨터는 마우스를 올리면 나오는 × 로, 모바일은 옆·위로 밀어서 지운다.
   2. 독의 대화(창 제목 Talk): 목록 = 페어 목록. 페어를 누르면 채팅방이 열리고, 정해진 대화가
      한 줄씩 천천히 들어온다(입력 중 … → 말풍선). 끝나면 처음부터 다시.
   본 스크립트의 PAIRS · pairOf · parse · pdWin · pdWireWin · pdOpen · pdNote 등을 그대로 쓴다.
   ===================================================================== */
(()=>{
/* ---------- sample data (교체 대상) ----------
   페어마다 채팅방 대본. a = 왼쪽(흰 말풍선), b = 오른쪽(노란 말풍선). 끝까지 가면 처음부터 다시 흐른다. */
const KK_SCRIPT={
 cloud9:[['a','자?'],['b','아니'],['b','왜'],['a','그냥'],['a','오늘 하늘 봤어?'],['b','구름 많던데'],['a','You make me a nine.'],['b','또 그 소리'],
  ['a','Perhaps, without you, I\'m only eight.'],['b','…'],['b','So I guess that makes me your lucky nine.'],['a','ㅋㅋㅋㅋ'],['a','내일 봐'],['b','응 잘 자']],
 joy:[['a','대사 자리 1'],['b','대사 자리 2'],['a','대사 자리 3'],['a','대사 자리 4'],['b','대사 자리 5']],
 yun:[['a','대사 자리 1'],['b','대사 자리 2'],['b','대사 자리 3'],['a','대사 자리 4']],
};
const FIRST_MS=30*1000, EVERY_MS=20*60*1000, PAIR_MS=2500;

const KK_IC='<svg viewBox="0 0 32 32"><rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="#FEE500"/><path d="M16 8.3c-5.1 0-9.2 3.2-9.2 7.2 0 2.6 1.7 4.8 4.3 6.1l-.9 3.4c-.1.3.3.5.5.3l4-2.7c.4 0 .9.1 1.3.1 5.1 0 9.2-3.2 9.2-7.2S21.1 8.3 16 8.3z" fill="#3C1E1E"/></svg>';
const av=(p,side)=>{ // 프로필: 페어 표지. b 쪽은 팔레트 색 + 첫 글자
  if(side==='b')return `<span class="kk-av" style="--c:${p.pal[0]}" aria-hidden="true">${esc([...p.b][0]||'')}</span>`;
  return `<span class="kk-av" style="--c:${p.pal[1]};--img:${pdUrl(p.cover)}" aria-hidden="true"></span>`};
const hhmm=()=>{const d=new Date(),h=d.getHours();return `${h<12?'오전':'오후'} ${h%12||12}:${String(d.getMinutes()).padStart(2,'0')}`};
const dateLine=()=>{const d=new Date();return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`};

/* ===================== 1. 상단 알림 ===================== */
document.body.insertAdjacentHTML('beforeend',`<div class="kk-noti" id="kkNoti" role="status" aria-live="polite">
 <button type="button" class="kk-noti-card" id="kkNotiCard"></button>
 <button type="button" class="kk-noti-x" id="kkNotiX" aria-label="알림 닫기">×</button></div>`);
const noti=$('#kkNoti'),card=$('#kkNotiCard');let notiTarget=null;
// 로그 글의 문장들: [{p,po,s}]
function logLines(pairs){
  return pairs.flatMap(p=>p.posts.filter(po=>po.kind==='로그').flatMap(po=>
    bodyText(p,po).flatMap(t=>t.split(/(?<=[.!?…])\s+/)).map(s=>s.trim()).filter(Boolean).map(s=>({p,po,s}))));
}
function showNoti(pairs){
  const all=logLines(pairs);if(!all.length)return;
  const x=all[Math.floor(Math.random()*all.length)];notiTarget=x;
  card.innerHTML=`<span class="kk-noti-ic" aria-hidden="true">${KK_IC}</span>
   <span class="kk-noti-txt"><span class="kk-noti-top"><span>Talk</span><time>지금</time></span>
   <strong>${esc(x.p.name)}</strong><span class="kk-noti-msg">${esc(x.s)}</span><span class="kk-noti-sub">${esc(x.po.title)}</span></span>`;
  card.setAttribute('aria-label',`대화 알림. ${x.p.name}: ${x.s}. 눌러서 ${x.po.title} 열기`);
  card.style.transform='';card.style.opacity='';
  noti.classList.remove('on');void noti.offsetWidth;noti.classList.add('on');
}
// 끄면(× · 밀기 · 눌러 들어가기) 그때부터 20분 뒤에 다음 알림. 안 끄면 다음 알림은 없다
let nextT=null;
const hideNoti=()=>{if(!noti.classList.contains('on'))return;noti.classList.remove('on');clearTimeout(nextT);nextT=setTimeout(fire,EVERY_MS)};
$('#kkNotiX').onclick=hideNoti;
// 모바일: 옆이나 위로 밀면 지운다 (조금만 밀면 제자리로). 민 뒤의 click 은 들어가기로 치지 않는다
let sw=null,swiped=false;
card.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;sw={x:e.clientX,y:e.clientY,id:e.pointerId};swiped=false;card.style.transition='none'});
card.addEventListener('pointermove',e=>{if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x,dy=Math.min(0,e.clientY-sw.y);
  if(Math.hypot(dx,dy)>8){swiped=true;card.setPointerCapture?.(e.pointerId)}
  if(swiped){card.style.transform=`translate(${dx}px,${dy}px)`;card.style.opacity=String(Math.max(.2,1-Math.max(Math.abs(dx),-dy*2)/260))}});
const swEnd=e=>{if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;card.style.transition='';
  if(Math.abs(dx)>80||dy<-40){card.style.transform=Math.abs(dx)>80?`translate(${dx>0?'':'-'}120%,0)`:'translate(0,-140%)';card.style.opacity='0';setTimeout(hideNoti,220)}
  else{card.style.transform='';card.style.opacity=''}};
card.addEventListener('pointerup',swEnd);card.addEventListener('pointercancel',swEnd);
card.onclick=()=>{if(swiped){swiped=false;return}const x=notiTarget;hideNoti();if(!x)return;
  const open=()=>pdNote(x.p.id,x.po.id);
  if(parse().view==='tool'){location.hash='#/';setTimeout(open,60)}else open()}; // 도구 화면은 창 층을 덮으니 홈으로 나와서 연다

// 화면이 켜져 있을 때만 센다: 숨은 동안 때가 되면 다시 보일 때 띄운다
let due=false;
// 어느 페어 로그에서 고를지: 페어 페이지면 그 페어만, 아니면 모든 페어 (띄우는 순간의 화면 기준)
const scopePairs=()=>{const r=parse();return r.view==='pair'?[r.pair]:PAIRS};
const fire=()=>{if(document.visibilityState==='visible')showNoti(scopePairs());else due=true};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&due){due=false;setTimeout(()=>showNoti(scopePairs()),800)}});
setTimeout(fire,FIRST_MS);
// 페어 페이지에 들어갈 때마다 그 페어 로그로 하나 더
let lastPair=null,pairT=null;
const onRoute=()=>{const r=parse(),id=r.view==='pair'?r.pair.id:null;
  if(id&&id!==lastPair){clearTimeout(pairT);pairT=setTimeout(()=>{if(parse().pair?.id===id)fire()},PAIR_MS)}
  lastPair=id};
addEventListener('hashchange',onRoute);onRoute();

/* ===================== 2. 대화(Talk) 창 ===================== */
PD_MIN.kakao=[300,420];
$('#pdLayer').insertAdjacentHTML('beforeend',pdWin('pdKakao','kakao','pd-kakao','<span class="pd-ttl">Talk</span>',
 `<div class="kk-body">
   <div class="kk-view kk-friends" id="kkFriends"></div>
   <div class="kk-view kk-room" id="kkRoom" hidden>
    <div class="kk-roomhead"><button type="button" id="kkBack" aria-label="친구 목록으로">‹</button><b id="kkRoomName"></b><small id="kkRoomCount"></small></div>
    <div class="kk-msgs" id="kkMsgs" role="log" aria-live="polite"></div>
    <div class="kk-input" aria-hidden="true"><span>보기만 할 수 있는 채팅방이에요</span><i>전송</i></div>
   </div></div>`,true));
const win=$('#pdKakao');pdWireWin(win);
// 독: 사진 다음, 구분선 앞
$('.hub-dock-sep').insertAdjacentHTML('beforebegin',`<button class="hub-dock-item" data-open="kakao">${KK_IC}<b>대화</b></button>`);
const dockBtn=$('.hub-dock-item[data-open="kakao"]');

// 페어마다 대화 상태: 지금까지 들어온 말 · 다음 차례 (창을 닫았다 열어도 이어진다)
const rooms={};const room=id=>rooms[id]||(rooms[id]={msgs:[],i:0});
let cur=null,timer=null;

function friends(){
  $('#kkFriends').innerHTML=`<div class="kk-head"><h3>페어 <span>${PAIRS.length}</span></h3></div>
  <div class="kk-list">
   ${PAIRS.map(p=>`<button type="button" class="kk-friend" data-kk="${p.id}">${av(p,'a')}<span class="kk-who"><b>${esc(p.name)}</b><small>${esc(p.radio[0]?.[1]||p.rel)}</small></span></button>`).join('')}
  </div>`;
}
function bubble(p,m,prev){
  const me=m.who==='b',first=!prev||prev.who!==m.who||prev.typing;
  const name=me?p.b:p.a;
  return `<div class="kk-row ${me?'me':'them'}${first?' first':''}${m.typing?' kk-typing':''}">
   ${!me&&first?av(p,'a'):''}
   <div class="kk-col">${!me&&first?`<span class="kk-name">${esc(name)}</span>`:''}
    <div class="kk-bub">${m.typing?'<i></i><i></i><i></i>':esc(m.text)}</div></div>
   ${m.typing?'':`<span class="kk-time">${m.time}</span>`}</div>`;
}
function draw(){ // 방 전체 다시 그리기 (들어올 때만)
  const p=pairOf(cur),r=room(cur),box=$('#kkMsgs');
  box.innerHTML=`<div class="kk-date">${dateLine()}</div>`+r.msgs.map((m,i)=>bubble(p,m,r.msgs[i-1])).join('');
  box.scrollTop=box.scrollHeight;
}
function push(m){ // 한 줄 덧붙이기
  const p=pairOf(cur),r=room(cur),box=$('#kkMsgs'),near=box.scrollHeight-box.scrollTop-box.clientHeight<80;
  $('#kkMsgs .kk-typing')?.remove();
  const prev=r.msgs[r.msgs.length-1];
  if(m.typing){box.insertAdjacentHTML('beforeend',bubble(p,m,prev))}
  else{r.msgs.push(m);if(r.msgs.length>80){r.msgs.splice(0,r.msgs.length-80)}box.insertAdjacentHTML('beforeend',bubble(p,m,prev))}
  if(near)box.scrollTop=box.scrollHeight;
}
const open=()=>!win.classList.contains('closed')&&cur&&!$('#kkRoom').hidden;
function step(){ // 다음 줄: 잠깐 쉼 → 입력 중 → 말풍선
  clearTimeout(timer);if(!open())return;
  const r=room(cur),lines=KK_SCRIPT[cur]||[];if(!lines.length)return;
  const [who,text]=lines[r.i%lines.length],again=r.i>0&&r.i%lines.length===0;
  const prev=r.msgs[r.msgs.length-1],same=prev&&prev.who===who;
  const rest=again?6000:same?500:1100+Math.random()*900;      // 한 바퀴 돌면 조금 길게 쉰다
  const type=Math.min(3200,700+[...text].length*55);          // 길수록 오래 친다
  timer=setTimeout(()=>{if(!open())return;push({who,typing:true});
    timer=setTimeout(()=>{if(!open())return;r.i++;push({who,text,time:hhmm()});step()},type)},rest);
}
function enter(id){
  cur=id;const p=pairOf(id);
  $('#kkFriends').hidden=true;$('#kkRoom').hidden=false;
  $('#kkRoomName').textContent=p.name;$('#kkRoomCount').textContent='2';
  draw();step();
}
function leave(){clearTimeout(timer);cur=null;$('#kkRoom').hidden=true;$('#kkFriends').hidden=false;friends()}
$('#kkFriends').addEventListener('click',e=>{const b=e.target.closest('[data-kk]');if(b)enter(b.dataset.kk)});
$('#kkBack').onclick=leave;
friends();

// 처음 열 때 자리: 바탕 오른쪽 위
let placed=false;
function place(){if(placed||innerWidth<=820)return;placed=true;
  const f=pdFrame(),w=360,h=Math.min(600,innerHeight-170);
  Object.assign(win.style,{left:Math.max(8,f.right-w-40)+'px',top:Math.max(8,Math.min(f.top+40,innerHeight-h-100))+'px'})}
dockBtn.onclick=()=>{place();pdOpen('kakao');if(cur)step();dockBtn.classList.remove('bounce');void dockBtn.offsetWidth;dockBtn.classList.add('bounce')};
// 창을 닫으면 대화가 멈춘다 (닫기 버튼은 본 스크립트가 처리 → 클래스가 바뀌는 것만 본다)
new MutationObserver(()=>{if(win.classList.contains('closed'))clearTimeout(timer)}).observe(win,{attributes:true,attributeFilter:['class']});
pdSyncDock();
})();
