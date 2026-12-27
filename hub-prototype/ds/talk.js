/* =====================================================================
   talk.js · 허브 화면의 대화(Talk) 앱 흉내 (index.html 본 스크립트 다음에 부른다)
   1. 상단 알림: 화면이 켜져 있으면 30초 뒤 한 번. 그 뒤로는 알림을 끈(×·밀기·눌러 들어가기) 때부터 20분 뒤에
      다음 알림이 온다. 안 끄고 두면 다음 알림은 오지 않는다. 페어 페이지에 들어가면 하나 더.
      페어 페이지에서 뜨는 알림은 언제나 그 페어 것에서만 고른다. 후보는 두 가지:
      · 로그 글: 그 글의 알림 한마디(notice), 비어 있으면 본문 아무 줄 하나. 누르면 그 로그 글 창이 열린다.
      · 대화 첫 줄: 페어마다 대화(talk.lines)의 첫 줄 하나만. 누르면 대화 창의 그 방이 열린다.
        페어마다 한 번 뜨면 끝: 이 브라우저에 기억해 두고(localStorage 'hub-talk-seen') 다시 띄우지 않는다.
        대화방에서 그 줄을 말풍선으로 이미 봤어도 띄우지 않는다. 첫 줄을 바꾸면 새 줄로 쳐서 한 번 더 뜬다.
      후보가 하나도 없으면 띄우지 않는다. 컴퓨터에서는 저절로 사라지지 않고
      마우스를 올리면 나오는 × 로 지운다. 휴대폰에서는 10초 뒤 저절로 올라가거나 옆·위로 밀어서 지우고, 독의 대화에 빨간 점이 남는다.
   2. 독의 대화(창 제목 Talk): 목록 = 페어 목록. 페어를 누르면 채팅방이 열리고, 페어 파일의 대사(talk.lines)가
      한 줄씩 천천히 들어온다(입력 중 … → 말풍선). 말한 사람이 페소(p.a, "나")면 오른쪽(노란 말풍선), 나머지는 왼쪽.
      왼쪽 프로필은 캐릭터 사진 하나(talk.avatar). 비어 있으면 페어 표지.
      대화 안에서만 쓰는 이름: talk.name = 목록 · 방 제목 · 알림에 뜨는 이름(비면 페어 이름),
      talk.nick = 말풍선 위 캐릭터(p.b) 이름(비면 대사의 «누가» 그대로). 허브의 다른 곳은 그대로 페어 · 캐릭터 이름.
      대사가 «(답장 없음)» 이면 입력 중 … 만 떴다가 말풍선 없이 사라진다. 마지막 줄까지 오면 거기서 끝 (다시 돌지 않는다).
   본 스크립트의 PAIRS · pairOf · parse · pdWin · pdWireWin · pdOpen · pdNote 등을 그대로 쓴다.
   PAIRS 는 데이터를 읽은 뒤에 차므로 window.hubReady 를 기다렸다가 시작한다.
   ===================================================================== */
(async()=>{
await window.hubReady;
const FIRST_MS=30*1000, EVERY_MS=20*60*1000, PAIR_MS=2500;

const KK_IC='<svg viewBox="0 0 32 32"><rect x="2.5" y="2.5" width="27" height="27" rx="8" fill="#FEE500"/><path d="M16 8.3c-5.1 0-9.2 3.2-9.2 7.2 0 2.6 1.7 4.8 4.3 6.1l-.9 3.4c-.1.3.3.5.5.3l4-2.7c.4 0 .9.1 1.3.1 5.1 0 9.2-3.2 9.2-7.2S21.1 8.3 16 8.3z" fill="#3C1E1E"/></svg>';
const av=p=>{ // 프로필: 캐릭터 사진(talk.avatar). 없으면 페어 표지
  const src=(p.talk||{}).avatar||p.cover;
  return `<span class="kk-av" style="--c:${p.pal[1]};--img:${esc(pdUrl(src))}" aria-hidden="true"></span>`};
const kkName=p=>String(p.talk?.name||'').trim()||p.name;                                   // 대화 안 이름
const kkWho=(p,who)=>(who===p.b&&String(p.talk?.nick||'').trim())||who;                     // 말풍선 위 이름
const hhmm=()=>{const d=new Date(),h=d.getHours();return `${h<12?'오전':'오후'} ${h%12||12}:${String(d.getMinutes()).padStart(2,'0')}`};
// 날짜 칩: talk.date(YYYY-MM-DD). 비었거나 잘못된 값이면 오늘
const NO_REPLY=/^\(\s*답장\s*없음\s*\)$/; // 쓰다가 마는 줄
const dateLine=s=>{let d=new Date((s||'')+'T00:00');if(isNaN(d))d=new Date();return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`};

/* ===================== 1. 상단 알림 ===================== */
document.body.insertAdjacentHTML('beforeend',`<div class="kk-noti" id="kkNoti" role="status" aria-live="polite">
 <button type="button" class="kk-noti-card" id="kkNotiCard"></button>
 <button type="button" class="kk-noti-x" id="kkNotiX" aria-label="알림 닫기">×</button></div>`);
const noti=$('#kkNoti'),card=$('#kkNotiCard');let notiTarget=null;
const pick=a=>a[Math.floor(Math.random()*a.length)];
// 공개 글마다 알림 문장 후보 (noti: false 인 글은 빼고): [{p,po,lines}] — notice 가 있으면 그것 하나, 없으면 본문 줄들(서식 기호를 걷은 글자 그대로)
async function logCands(pairs){
  const logs=pairs.flatMap(p=>p.posts.map(po=>({p,po})));
  const got=await Promise.allSettled(logs.map(x=>HubData.post(x.p.id,x.po.id)));
  return logs.map((x,i)=>{const post=got[i].status==='fulfilled'?got[i].value:null;if(!post)return null;
    if(post.noti===false)return null; // 글 편집에서 "알림에 띄우기" 를 끈 글
    const n=String(post.notice||'').trim();return {...x,lines:n?[n]:PostFormat.logLines(post)}}).filter(x=>x&&x.lines.length);
}
// 이미 본 대화 첫 줄 (알림으로 떴거나 대화방에서 말풍선으로 본 것). 첫 줄이 바뀌면 새 줄로 친다
const SEEN_KEY='hub-talk-seen',talkKey=(p,l)=>p.id+'\n'+(l.who||'')+'\n'+String(l.text||'').trim();
const seen=(()=>{try{return new Set(JSON.parse(localStorage.getItem(SEEN_KEY))||[])}catch{return new Set()}})();
const markSeen=k=>{if(seen.has(k))return;seen.add(k);try{localStorage.setItem(SEEN_KEY,JSON.stringify([...seen].slice(-500)))}catch{}};
// 페어마다 대화 첫 줄 하나 (아직 안 봤을 때만)
const talkCands=pairs=>pairs.map(p=>{
  const l=(p.talk?.lines||[])[0],t=String(l?.text||'').trim();
  return t&&!NO_REPLY.test(t)&&!seen.has(talkKey(p,l))&&{p,s:t,key:talkKey(p,l)}}).filter(Boolean);
async function showNoti(pairs){
  const all=[...(await logCands(pairs)).map(c=>({p:c.p,po:c.po,s:pick(c.lines)})),...talkCands(pairs)].filter(x=>x.po||x.p.id!==reading());
  if(!all.length){if(reading())later=true;return}
  const x=pick(all);notiTarget=x;if(x.key)markSeen(x.key);
  card.innerHTML=`<span class="kk-noti-ic" aria-hidden="true">${KK_IC}</span>
   <span class="kk-noti-txt"><span class="kk-noti-top"><span>Talk</span><time>지금</time></span>
   <strong>${esc(kkName(x.p))}</strong><span class="kk-noti-msg">${esc(x.s)}</span>${x.po?`<span class="kk-noti-sub">${esc(x.po.title)}</span>`:''}</span>`;
  // 휴대폰: 앱 그림 대신 말한 사람 얼굴, 이름 옆에 시간
  if(phone())card.innerHTML=`<span class="kk-noti-ic" aria-hidden="true">${av(x.p)}</span><span class="kk-noti-txt"><span class="kk-noti-top"><strong>${esc(kkName(x.p))}</strong><time>지금</time></span>
   <span class="kk-noti-msg">${esc(x.s)}</span>${x.po?`<span class="kk-noti-sub">${esc(x.po.title)}</span>`:''}</span>`;
  card.setAttribute('aria-label',`대화 알림. ${kkName(x.p)}: ${x.s}. 눌러서 ${x.po?x.po.title:'대화'} 열기`);
  card.style.transform='';card.style.opacity='';
  noti.classList.remove('on');void noti.offsetWidth;noti.classList.add('on');
  if(phone()){badge(x);arm()}
}
// 끄면(× · 밀기 · 눌러 들어가기) 그때부터 20분 뒤에 다음 알림. 안 끄면 다음 알림은 없다
let nextT=null;
const hideNoti=()=>{if(!noti.classList.contains('on'))return;noti.classList.remove('on');clearTimeout(nextT);nextT=setTimeout(fire,EVERY_MS)};
$('#kkNotiX').onclick=hideNoti;
/* 휴대폰: 10초 뒤 저절로 올라간다(끈 것과 같이 쳐서 20분 뒤 다음 알림). 놓쳐도 독의 대화에 빨간 점이 남는다.
   그 방을 보고 있으면 띄우지 않고, 다른 알림거리가 없으면 창을 닫은 뒤에 다시 본다 */
const AUTO_MS=10*1000;let autoT=null,missed=null,later=false;
const arm=()=>{clearTimeout(autoT);autoT=setTimeout(hideNoti,AUTO_MS)};
const badge=x=>{missed=x;dockBtn.classList.toggle('new',!!x);dockBtn.setAttribute('aria-label',x?'대화, 새 메시지 있음':'대화')};
const reading=()=>phone()&&open()?cur:null;
HubMobile.swipeCard(card,{hold:()=>clearTimeout(autoT),rest:arm,gone:hideNoti});
// 모바일: 옆이나 위로 밀면 지운다 (조금만 밀면 제자리로). 민 뒤의 click 은 들어가기로 치지 않는다
let sw=null,swiped=false;
card.addEventListener('pointerdown',e=>{if(phone()||e.pointerType==='mouse')return;sw={x:e.clientX,y:e.clientY,id:e.pointerId};swiped=false;card.style.transition='none'});
card.addEventListener('pointermove',e=>{if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x,dy=Math.min(0,e.clientY-sw.y);
  if(Math.hypot(dx,dy)>8){swiped=true;card.setPointerCapture?.(e.pointerId)}
  if(swiped){card.style.transform=`translate(${dx}px,${dy}px)`;card.style.opacity=String(Math.max(.2,1-Math.max(Math.abs(dx),-dy*2)/260))}});
const swEnd=e=>{if(!sw||e.pointerId!==sw.id)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;card.style.transition='';
  if(Math.abs(dx)>80||dy<-40){card.style.transform=Math.abs(dx)>80?`translate(${dx>0?'':'-'}120%,0)`:'translate(0,-140%)';card.style.opacity='0';setTimeout(hideNoti,220)}
  else{card.style.transform='';card.style.opacity=''}};
card.addEventListener('pointerup',swEnd);card.addEventListener('pointercancel',swEnd);
card.onclick=()=>{if(swiped||card._swiped){swiped=card._swiped=false;return}const x=notiTarget;hideNoti();if(!x)return;
  if(x.po)badge(null);
  const open=()=>phone()?(x.po?HubMobile.post(x.p.id,x.po.id):HubMobile.talk(x.p.id)):x.po?pdNote(x.p.id,x.po.id):openRoom(x.p.id);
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
// 대화가 그려지는 화면: 넓은 화면은 이 파일의 창, 휴대폰은 hub-mobile.js 의 창. 대화의 진행은 둘이 같이 쓴다
const DESK={win,friends:$('#kkFriends'),room:$('#kkRoom'),msgs:$('#kkMsgs'),shown:()=>!win.classList.contains('closed'),stick:()=>false,
  mode:n=>{if(n){$('#kkRoomName').textContent=n;$('#kkRoomCount').textContent='2'}}};
const ui=()=>phone()?HubMobile.talkUI():DESK;
const typing=()=>ui().msgs.querySelector('.kk-typing');

function friends(){
  ui().friends.innerHTML=`<div class="kk-head"><h3>페어 <span>${PAIRS.length}</span></h3></div>
  <div class="kk-list">
   ${PAIRS.map(p=>`<button type="button" class="kk-friend" data-kk="${p.id}">${av(p)}<span class="kk-who"><b>${esc(kkName(p))}</b><small>${esc(p.talk?.status||'')}</small></span></button>`).join('')}
  </div>`;
}
function bubble(p,m,prev){
  const me=m.who===p.a,first=!prev||prev.who!==m.who||prev.typing;   // 페소 = 나 = 오른쪽
  const name=kkWho(p,m.who);
  return `<div class="kk-row ${me?'me':'them'}${first?' first':''}${m.typing?' kk-typing':''}">
   ${!me&&first?av(p):''}
   <div class="kk-col">${!me&&first?`<span class="kk-name">${esc(name)}</span>`:''}
    <div class="kk-bub">${m.typing?'<i></i><i></i><i></i>':esc(m.text)}</div></div>
   ${m.typing?'':`<span class="kk-time">${m.time}</span>`}</div>`;
}
function draw(){ // 방 전체 다시 그리기 (들어올 때만)
  const p=pairOf(cur),r=room(cur),box=ui().msgs;
  box.innerHTML=`<div class="kk-date">${dateLine(p.talk?.date)}</div>`+r.msgs.map((m,i)=>bubble(p,m,r.msgs[i-1])).join('');
  box.scrollTop=box.scrollHeight;
}
function push(m){ // 한 줄 덧붙이기
  const p=pairOf(cur),r=room(cur),box=ui().msgs,near=ui().stick()||box.scrollHeight-box.scrollTop-box.clientHeight<80;
  typing()?.remove();
  const prev=r.msgs[r.msgs.length-1];
  if(m.typing){box.insertAdjacentHTML('beforeend',bubble(p,m,prev))}
  else{r.msgs.push(m);if(r.msgs.length>80){r.msgs.splice(0,r.msgs.length-80)}box.insertAdjacentHTML('beforeend',bubble(p,m,prev))}
  if(near)box.scrollTop=box.scrollHeight;
}
const open=()=>cur&&ui().shown()&&!ui().room.hidden;
function step(){ // 다음 줄: 잠깐 쉼 → 입력 중 → 말풍선
  clearTimeout(timer);if(!open())return;typing()?.remove();
  const r=room(cur),lines=pairOf(cur)?.talk?.lines||[];if(r.i>=lines.length)return;   // 마지막 줄까지 왔으면 끝
  const {who='',text=''}=lines[r.i],none=NO_REPLY.test(String(text).trim());
  const prev=r.msgs[r.msgs.length-1],same=prev&&prev.who===who;
  const rest=same?500:1100+Math.random()*900;
  const type=none?1800+Math.random()*1400:Math.min(3200,700+[...text].length*55);   // 길수록 오래 친다 · 답장 없음은 쓰다가 만다
  timer=setTimeout(()=>{if(!open())return;push({who,typing:true});
    timer=setTimeout(()=>{if(!open())return;r.i++;
      if(none)typing()?.remove();else{push({who,text,time:hhmm()});if(r.i===1)markSeen(talkKey(pairOf(cur),{who,text}))}
      step()},type)},rest);
}
function enter(id){
  cur=id;const p=pairOf(id);
  const u=ui();u.friends.hidden=true;u.room.hidden=false;u.mode(kkName(p));
  if(missed?.p.id===id)badge(null);
  draw();step();
}
function leave(){clearTimeout(timer);cur=null;const u=ui();u.room.hidden=true;u.friends.hidden=false;u.mode('');friends();seeLater()}
// 방을 보느라 미룬 알림
function seeLater(){if(later){later=false;setTimeout(fire,900)}}
$('#kkFriends').addEventListener('click',e=>{const b=e.target.closest('[data-kk]');if(b)enter(b.dataset.kk)});
$('#kkBack').onclick=leave;
if(!phone())friends(); // 휴대폰은 창을 열 때 그린다
// 휴대폰 창(hub-mobile.js)이 부르는 것. stop = 화면을 옮겨 창이 사라질 때
window.HubTalk={enter,leave,step,cur:()=>cur,
  /* show: 새로고침 뒤 넓은 화면 대화 창 되살리기 (자리는 index.html 이 맞춘다) */
  show:id=>{placed=true;pdOpen('kakao');if(id){if(cur!==id)enter(id);else step()}else if(cur)leave()},
  closed:()=>{clearTimeout(timer);seeLater()},stop:()=>{clearTimeout(timer);cur=null;later=false;DESK.room.hidden=true;DESK.friends.hidden=false;if(!phone())friends()}};

// 처음 열 때 자리: 바탕 오른쪽 위
let placed=false;
function place(){if(placed||innerWidth<=820)return;placed=true;
  const f=pdFrame(),w=360,h=Math.min(600,innerHeight-170);
  Object.assign(win.style,{left:Math.max(8,f.right-w-40)+'px',top:Math.max(8,Math.min(f.top+40,innerHeight-h-100))+'px'})}
function openRoom(id){place();pdOpen('kakao');if(cur!==id)enter(id);else step()}
dockBtn.onclick=()=>{place();pdOpen('kakao');if(cur)step();dockBtn.classList.remove('bounce');void dockBtn.offsetWidth;dockBtn.classList.add('bounce')};
// 창을 닫으면 대화가 멈춘다 (닫기 버튼은 본 스크립트가 처리 → 클래스가 바뀌는 것만 본다)
new MutationObserver(()=>{if(win.classList.contains('closed'))clearTimeout(timer)}).observe(win,{attributes:true,attributeFilter:['class']});
pdSyncDock();
})();
