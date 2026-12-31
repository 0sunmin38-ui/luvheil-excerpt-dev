(function(){
'use strict';
const $=s=>document.querySelector(s),VW=320,BH=264;
const Q=new URLSearchParams(location.search),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {cv}=Sprites,view=$('#view'),ctx=Tone.brush(view.getContext('2d')),body=document.body,game=$('#game'),V='?v=119';
let dots=1,VH=240,hp=0;const HP=5;
// cast[0] = 유저(여자, 초상화로만 나온다). cast[1] = 가운데에 서 있는 사람
let P,D,room,bg,bag,seen,cam=0,camAt=null,camW=VW,scale=3,time=0,hover=null,sel=-1,sound=true;
if(Q.has('embed'))body.classList.add('embed');

/* ---------- 소리: 파일 없이 짧은 사각파 ---------- */
let ac;const beep=(f,d=.05,v=.025,to)=>{if(!sound)return;try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='square';o.frequency.setValueAtTime(f,t);if(to)o.frequency.linearRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start();o.stop(t+d)}catch{}};
$('#snd').onclick=e=>{sound=!sound;$('#snd').setAttribute('aria-pressed',sound);beep(660);view.focus()};

/* ---------- 방 열기 ---------- */
function load(id){
  P=GAME[id]?id:'cloud9';D=GAME[P];room=Rooms[P];Tone.tint(D.tint);bag=[...D.bag];seen=new Set();hover=null;sel=-1;camAt=null;
  document.title=D.name+' · room.exe';$('#place b').textContent=D.place;$('#place span').textContent=D.when;{const b=$('#place');b.classList.remove('in');void b.offsetWidth;b.classList.add('in')}
  bg=room.bg||cv(VW,BH);if(!room.bg){const g=Tone.brush(bg.getContext('2d'));room.paint(g);
    // 176 아래는 바닥을 이어 붙인다 (대화창 뒤로 깔리는 자리)
    if(id==='yun'){g.save();g.translate(0,352);g.scale(1,-1);g.drawImage(bg,0,88,VW,88,0,88,VW,88);g.restore()}else for(let y=176;y<BH;y+=14)g.drawImage(bg,0,162,VW,14,0,y,VW,14)}
  hp=0;hearts();skin();
  stand();
  $('#pairs').innerHTML=Object.keys(GAME).map(k=>`<button type="button" data-p="${k}"${k===P?' aria-current="true"':''}>${GAME[k].name}</button>`).join('');
  close();slots();fit();rest();cam=camTo()}
$('#pairs').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;Q.set('pair',b.dataset.p);history.replaceState(null,'','?'+Q);load(b.dataset.p);view.focus()};

/* 창 틀: 페어 색(D.theme)으로 도트 테두리를 그려 border-image 로 쓴다. 바탕은 방 그림을 흐리게 깐 것 */
function skin(){const t=D.theme,set=(k,x)=>body.style.setProperty(k,x);for(const k in t)set('--'+k,t[k]);
  // 초상화 뒤: 자기 방 그림에서 [x, y, 한 변] 만큼 잘라 깐다
  {const[X,Y,s]={cloud9:[56,118,134],joy:[58,42,135],yun:[218,60,200]}[P];set('--face',`url(assets/bg-${P}.png${V}) ${X/(640-s)*100}% ${Y/(528-s)*100}%/${64000/s}% auto`)}
  const box=(name,n,r,f)=>{const c=cv(n,n),g=c.getContext('2d'),m=n/2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=Math.abs(x+.5-m),Y=Math.abs(y+.5-m),a=Math.max(0,X-m+r),b=Math.max(0,Y-m+r),q=m-Math.max(X,Y),d=a&&b?r-Math.hypot(a,b):q,k=d>=0&&f(d,y,q);if(k){g.fillStyle=k;g.fillRect(x,y,1,1)}}set('--ui-'+name,`url(${c.toDataURL()})`)};
  box('box',48,9,d=>d<1?t.dark:d<2?t.line:d<3?t.dark:d>=5&&d<6?t.bg2:t.bg);
  box('tab',32,7,d=>d<1?t.dark:t.line);
  box('slot',24,4,d=>d<1?t.dark:d<2?t.line:t.page);
  box('frame',48,7,(d,y,q)=>q>=8?null:q>=7?t.dark:q>=6?t.line:d<1?t.dark:d<2?t.line:d<3?t.dark:t.bg2);
  box('btn',24,5,d=>d<1?t.dark:d<2?t.line:t.bg2);box('btn-on',24,5,d=>d<1?t.dark:t.acc);
  // 버튼 그림: 닫기 · 소리 켬 · 소리 끔
  const glyph=(name,rows,col)=>{const c=cv(rows[0].length,rows.length),q=c.getContext('2d');q.fillStyle=col;rows.forEach((s,y)=>[...s].forEach((k,x)=>k==='o'&&q.fillRect(x,y,1,1)));set('--g-'+name,`url(${c.toDataURL()})`)};
  const X=['o...o','.o.o.','..o..','.o.o.','o...o'];glyph('x',X,t.line);glyph('x-on',X,t.dark);
  glyph('cross',['..ooo..','..ooo..','ooooooo','ooooooo','..ooo..','..ooo..','..ooo..','..ooo..','..ooo..','..ooo..'],t.acc);
  glyph('snd',['...o...o.','..oo.o..o','oooo..o.o','oooo..o.o','oooo..o.o','..oo.o..o','...o...o.'],t.line);
  glyph('mute',['...o.....','..oo.....','oooo.o..o','oooo..oo.','oooo..oo.','..oo.o..o','...o.....'],t.acc);
  set('--room',room.bg?`url(${room.bg.src})`:`url(${bg.toDataURL()})`)}
function fit(){
  const w=innerWidth,h=innerHeight,emb=body.classList.contains('embed'),tall=emb?h>w:w<660||h<524,r=devicePixelRatio||1;
  body.classList.toggle('tall',tall);VH=tall?BH:240;
  // 방 도트 1개 = 화면의 실제 픽셀 dots 개 (늘 정수). 배경이 2배 촘촘해서 짝수로 맞춘다 (아주 작은 화면만 예외)
  dots=Math.max(1,Math.floor((tall?(h-16)/VH:Math.min(w/336,h/256))*r+.001));if(dots>3)dots-=dots%2;scale=dots/r;
  camW=tall?Math.min(VW,Math.floor((w-24)/scale)):VW;
  // 허브 창 안에서는 창을 빈틈없이 채운다. 딱 떨어지지 않는 크기면 더 크게 그려서 줄인다
  if(emb){scale=Math.max(h/VH,w/VW);camW=w/scale;VH=h/scale;dots=Math.max(1,Math.ceil(scale*r-.001));if(dots>3)dots+=dots%2;view.style.imageRendering=dots===scale*r?'':'auto'}
  view.width=Math.round(camW*dots);view.height=Math.round(VH*dots);const v=(k,x)=>body.style.setProperty(k,x);v('--s',scale);v('--item',Math.max(1,Math.floor((tall?2:scale)*r/2+.01))*32/r+'px');v('--vh',VH);v('--vw',camW);v('--u',tall?2:scale);
  view.style.width=camW*scale+'px';body.classList.toggle('slim',tall&&camW*scale<340); // 하트와 소지품이 한 줄에 안 들어가는 폭
  // 가운데 맞추다 반 픽셀에 걸리면 글자가 깎인다: 남는 자리가 홀수면 1픽셀 밀어 맞춘다
  const odd=(a,b)=>(Math.round(a*r)-b)%2?1/r+'px':'';if(!emb){game.style.marginLeft=odd(w,camW*dots);game.style.marginTop=odd(h,VH*dots)}}
addEventListener('resize',()=>{fit();if(!line)rest();cam=camTo()});
const camTo=()=>Math.max(0,Math.min(VW-camW,(camAt??VW/2)-camW/2));

/* ---------- 하트 · 소지품 버튼 ---------- */
function hearts(up){const el=$('#hp');el.replaceChildren(...Array.from({length:HP},(_,i)=>{const c=icon(i<hp?'heart':'heart-off');if(up&&i===hp-1)c.className='up';return c}));el.setAttribute('aria-label',`하트 ${HP}개 중 ${hp}개`)}
function heal(){if(hp>=HP)return;hp++;hearts(true);beep(660,.08);setTimeout(()=>beep(990,.14),90)}

/* ---------- 가운데에 서 있는 사람: 자리마다 반응이 다르고, 처음 누를 때마다 하트가 찬다 ---------- */
function stand(){{const im=$('#who img'),[r,h,x=0]={claudia:[905/979,108],inah:[664/1004,110,6],seoyun:[1024/1014,106]}[D.cast[0].id];im.src=`assets/bust-${D.cast[0].id}.webp${V}`;im.alt=D.cast[0].name;body.style.setProperty('--br',r);body.style.setProperty('--bh',h);body.style.setProperty('--bx',x)} // x = 왼쪽으로 옮기기
  const s=D.stand,c=D.cast[1],el=$('#stand');for(const[k,v]of[['--h',s.h],['--x',s.x||0],['--sink',s.sink||0],['--ratio',s.ratio]])el.style.setProperty(k,v);
  const z=(i,name,[x,y,w,h,lx=x+w/2,ly=y+h/2],label)=>`<button type="button" tabindex="-1" data-z="${i}" data-at="${(lx-x)/w},${(ly-y)/h}" data-name="${esc(name)}" aria-label="${esc(label)}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`;
  const k=(D.stand.neck-56)/.44; // 목 아래, 어깨가 시작하는 높이부터만 넓게 막는다
  el.innerHTML=`<img src="assets/stand-${c.id}.webp${V}" alt="${esc(c.name)}" draggable="false">`+`<i style="top:56%;clip-path:polygon(35% 0,65% 0,65% ${k}%,100% ${k}%,100% 100%,0 100%,0 ${k}%,35% ${k}%)"></i>`+D.touch.map(([n,r],i)=>z(i,n,r,`${c.name}의 ${n}`)).join('');
  el.classList.remove('in');void el.offsetWidth;el.classList.add('in')}
$('#stand').onclick=e=>{const b=e.target.closest('[data-z]');view.focus({preventScroll:true});if(line)return next();if(b)touch(+b.dataset.z)};
$('#stand').onpointerover=e=>{const b=e.target.closest('[data-z]');hover=b&&e.pointerType==='mouse'?{z:b,at:at(e)}:null;sel=-1};$('#stand').onpointermove=e=>{if(hover&&hover.at)hover.at=at(e)};$('#stand').onpointerleave=()=>{hover=null};
function touch(i){const[,,...says]=D.touch[i],c=D.cast[1],first=!seen.has('touch'+i);seen.add('touch'+i);const el=$('#stand');el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');beep(392,.06);say(says.map(([text,sub,her])=>({id:her?D.cast[0].id:c.id,text,sub})),first?heal:null)}
function tick(dt){cam+=(camTo()-cam)*Math.min(1,dt*7)}

/* ---------- 살펴보기 · 이야기 ---------- */
const spots=()=>room.props.filter(p=>D.props[p.id]);
function examine(p){camAt=p.hit[0]+p.hit[2]/2;body.classList.add('looking'); // 물건을 볼 때는 사람이 비켜서 방이 보인다
  const[name,lines,give]=D.props[p.id],got=give&&!bag.includes(give),R=D.reply||{},re=R[p.id]||got&&R[give],first=!seen.has(p.id);seen.add(p.id);
  const q=lines.map(text=>({name,text}));
  if(got)q.push({name:D.items[give][0],text:'소지품에 넣었다.',icon:give,run(){bag.push(give);slots(give);beep(523,.08);setTimeout(()=>beep(784,.14),90)}});
  if(re)q.push(...re.map(([text,sub])=>({id:D.cast[1].id,text,sub,run(){body.classList.remove('looking');camAt=null}}))); // 비켜섰던 사람이 돌아와 말한다
  say(q,()=>{body.classList.remove('looking');camAt=null;if(R[p.id]&&first)heal();if(p.spin)inspect(p);})}

/* ---------- 대사창 ---------- */
let queue=null,line=null,shown=0,after=null;
const busy=()=>!!line||!$('#shade').hidden;
function say(q,end){queue=[...q];after=end;next()}
function next(){
  if(line&&shown<line.text.length){shown=line.text.length;return type(0)}
  line=queue&&queue.shift();
  if(!line){queue=null;body.classList.remove('talking','typing');rest();const f=after;after=null;if(f)f();return}
  const c=line.id&&D.cast.find(x=>x.id===line.id);
  show(c?c.name:line.name,line.icon,line.id);line.run&&line.run();
  shown=still?line.text.length:0;$('#sub').textContent=line.sub||'';$('#live').textContent=(c?c.name:line.name)+'. '+line.text;body.classList.add('talking','typing');type(0);grow()}
// 글이 대화창보다 길면 (좁은 휴대폰) 넘치는 만큼 창을 위로 늘린다
function grow(){const p=$('#panel'),t=$('#talk');p.style.height='';const n=t.scrollHeight-t.clientHeight;if(n>0)p.style.height=p.offsetHeight+n+4+'px'}
let typeT=0;
function type(dt){if(!line)return;const n=shown;typeT+=dt;while(typeT>.035){typeT-=.035;shown=Math.min(line.text.length,shown+1)}
  if(shown!==n&&shown%2===0&&line.text[shown-1]!==' ')beep(line.id===D.cast[1].id?220:330,.03,.012);
  if(n!==shown||!dt)$('#text').innerHTML=esc(line.text.slice(0,shown))+(shown<line.text.length?`<span class="yet">${esc(line.text.slice(shown))}</span>`:'');if(shown>=line.text.length)body.classList.remove('typing')}
// 유저는 늘 오른쪽에 서 있고, 상대가 말할 때는 살짝 어두워진다. 물건 그림은 글 왼쪽에 둔다
function show(name,ic,id){const im=$('#ic');im.hidden=!ic;if(ic)im.src=iconUrl(ic);$('#who').classList.toggle('dim',id===D.cast[1].id);$('#name').innerHTML=`<span>${esc(name)}</span>`;mid($('#name span'))}
function iconUrl(k){return`assets/item-${k}.png${V}`}
function icon(k){return Object.assign(new Image(),{src:iconUrl(k),alt:''})}
function rest(){ // 아무 말 없을 때: 유저 + 안내 한 줄 (깜빡이는 커서는 game.css)
  line=null;held1=null;slots();const c=D.cast[0];show(c.name,null,c.id);$('#text').textContent='화면을 클릭해 보세요';$('#sub').textContent='';grow()}
$('#next').onclick=()=>{next();view.focus()};
$('#who').onclick=()=>card(0);

/* ---------- 소지품 ---------- */
let held1=null;
function slots(fresh){if(fresh)held1=fresh;if(!bag.includes(held1))held1=null;const el=$('#slots');el.innerHTML='';
  for(let i=0;i<5;i++){const k=bag[i];if(!k){el.append(document.createElement('span'));continue}
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',D.items[k][0]);b.setAttribute('aria-pressed',k===held1);if(k===fresh)b.className='new';b.append(icon(k));
    b.onclick=()=>{if(line&&queue&&queue.length)return;line=null;held1=k;beep(440);say(D.reply&&D.reply[k]?D.reply[k].map(([text,sub])=>({id:D.cast[1].id,text,sub})):[{name:D.items[k][0],text:D.items[k][1],icon:k}]);slots();view.focus()};el.append(b)}}


/* ---------- 캐릭터 설명 창 ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cardI=0,back=null;
function open(w){if($('#shade').hidden)back=document.activeElement;$('#shade').hidden=false;w.hidden=false;beep(520,.06,.025,780)}
function close(){const was=!$('#shade').hidden;$('#shade').hidden=true;$('#card').hidden=$('#look').hidden=true;if(was)(back&&back.isConnected?back:view).focus()}
$('#shade').onclick=close;
function card(i){
  cardI=i;const c=D.cast[i],w=$('#card');w.style.setProperty('--who',c.color);
  w.innerHTML=`<div class="tabs">${D.cast.map((x,k)=>`<button type="button" class="btn" data-i="${k}" aria-pressed="${k===i}">${esc(x.name)}</button>`).join('')}<button type="button" class="btn x" data-x aria-label="닫기"></button></div>
   <div class="pic"><img src="assets/face-${c.id}.webp${V}" alt="${esc(c.name)}"></div>
   <div><h1 id="cName">${esc(c.name)}</h1><p class="role">${esc(c.role)}</p><p class="about">${esc(c.about)}</p>
   <dl>${c.facts.map(([k,v])=>`<dt>${esc(k)}</dt><dd${v?'':' class="no"'}>${esc(v||'???')}</dd>`).join('')}</dl></div>`;
  if(w.hidden)open(w);else beep(440);w.querySelector(`[data-i="${i}"]`).focus()}
$('#card').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.i)card(+b.dataset.i);else close()};

/* ---------- 돌려 보기 (ply2d 로 구운 24방향) ---------- */
let turn=0,drag=null,spinning=null;
// 글자마다 양옆 여백이 달라서, 실제로 찍히는 폭을 재어 가운데로 옮긴다
function mid(el){el.style.display='inline-block';const s=getComputedStyle(el),x=document.createElement('canvas').getContext('2d');x.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;const m=x.measureText(el.textContent);
  el.style.transform=`translateX(${(m.width-m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/2}px)`}
function inspect(p){spinning=Spin[p.spin];turn=0;const w=$('#look');
  w.innerHTML=`<div class="head"><b><i class="cross"></i><span id="lName">${esc(D.props[p.id][0])}</span><i class="cross"></i></b><button type="button" class="btn x" data-x aria-label="닫기"></button></div><canvas width="${spinning.S}" height="${spinning.S}" tabindex="0" role="img" aria-label="${esc(D.props[p.id][0])}. 좌우 화살표로 돌립니다"></canvas>`;
  const c=w.querySelector('canvas');c.onpointerdown=e=>{drag=[e.clientX,turn];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(drag)turn=drag[1]-(e.clientX-drag[0])/(336/spinning.n)};c.onpointerup=c.onpointercancel=()=>{drag=null};
  w.querySelector('[data-x]').onclick=close;open(w);mid($('#lName'));w.querySelector('[data-x]').focus()}

/* ---------- 입력 ---------- */
addEventListener('keydown',e=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key,win=!$('#shade').hidden;
  if(win){if(k==='Escape')close();else if(!$('#look').hidden&&(k==='ArrowLeft'||k==='ArrowRight')){turn+=k==='ArrowLeft'?1:-1;e.preventDefault()}
    else if(k==='Tab'){const f=[...document.querySelectorAll('.win:not([hidden]) button,.win:not([hidden]) canvas[tabindex]')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const all=[...document.querySelectorAll('#stand [data-z]')].map(z=>({z})).concat(spots().map(p=>({p})));
  if(k.startsWith('Arrow')){e.preventDefault();if(busy())return;sel=(sel+(k==='ArrowLeft'||k==='ArrowUp'?-1:1)+all.length)%all.length;hover=all[sel];camAt=hover.p?hover.p.hit[0]+hover.p.hit[2]/2:null;return beep(300,.03,.015)}
  const onBtn=document.activeElement&&document.activeElement.tagName==='BUTTON';
  if((k===' '||k==='Enter'||k==='z')&&!(onBtn&&k!=='z')){e.preventDefault();if(e.repeat)return;if(line)return next();const n=sel>=0&&all[sel];if(n)n.p?examine(n.p):n.z.click()}});
// 이름표 자리: 마우스는 커서 바로 위, 화살표로 고를 때는 그 부위 가운데 (touch 자리의 다섯째·여섯째 값으로 옮길 수 있다)
const at=e=>{const r=view.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top-6]};
const pos=e=>{const r=view.getBoundingClientRect();return[(e.clientX-r.left)/r.width*camW+cam,(e.clientY-r.top)/r.height*VH]};
function pick(x,y){const p=spots().find(({hit:[a,b,w,h]})=>x>=a&&x<a+w&&y>=b&&y<b+h);return p?{p}:null}
view.onpointermove=e=>{if(e.pointerType==='mouse'){hover=pick(...pos(e));if(hover)hover.at=at(e);sel=-1;view.style.cursor=hover?'pointer':'default'}};view.onpointerleave=()=>{if(sel<0)hover=null};
view.onclick=e=>{const[x,y]=pos(e);view.focus({preventScroll:true});if(line)return next();const t=pick(x,y);if(t){hover=null;examine(t.p)}};
// 휴대폰: 옆으로 밀어서 방을 둘러본다 (민 뒤의 손 떼기는 누르기로 치지 않는다)
let pan=null,panned=false;const stage=$('#stage');
stage.addEventListener('pointerdown',e=>{panned=false;if(camW<VW&&!busy())pan=[e.clientX,cam]});
addEventListener('pointermove',e=>{if(!pan)return;const d=e.clientX-pan[0];if(Math.abs(d)>8)panned=true;if(panned){cam=Math.max(0,Math.min(VW-camW,pan[1]-d/scale));camAt=cam+camW/2}});
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{pan=null});
stage.addEventListener('click',e=>{if(panned){panned=false;e.stopPropagation();e.preventDefault()}},true);

/* ---------- 그리기 ---------- */
function draw(){
  ctx.imageSmoothingEnabled=false;ctx.setTransform(dots,0,0,dots,-Math.round(cam*dots),0);if(!room.bg||bg.complete&&bg.naturalWidth)ctx.drawImage(bg,0,0,VW,BH);
  room.props.filter(p=>p.draw).sort((a,b)=>a.y-b.y).forEach(p=>p.draw(ctx,time));room.over(ctx,time);
  // 아직 안 본 것에는 반짝임
  spots().forEach((p,i)=>{if(seen.has(p.id))return;const k=(time*.8+i*.37)%1.6;if(k>.6&&!still)return;const x=p.hit[0]+(p.hit[2]*.72|0),y=p.hit[1]+(p.hit[3]*.25|0),n=k<.2||k>.45?1:2;ctx.fillStyle='#fff';ctx.fillRect(x-n,y,n*2+1,1);ctx.fillRect(x,y-n,1,n*2+1)});
  // 이름표
  const t=busy()?null:hover,el=$('#tag');el.classList.toggle('on',!!t);
  if(t){const n=t.z?t.z.dataset.name:D.props[t.p.id][0];if(el.textContent!==n)el.textContent=n;
    let x,y;if(t.at)[x,y]=t.at;else if(t.z){const a=t.z.getBoundingClientRect(),b=view.getBoundingClientRect(),[u,v]=t.z.dataset.at.split(',');x=a.left+a.width*u-b.left;y=a.top+a.height*v-b.top+10}else{x=(t.p.hit[0]+t.p.hit[2]/2-cam)*scale;y=t.p.hit[1]*scale}
    const w=el.offsetWidth,X=Math.round(Math.max(4,Math.min(camW*scale-w-4,x-w/2))),tl=$('#tools'),top=X+w>tl.offsetLeft-4?tl.offsetTop+tl.offsetHeight+4:4;el.style.transform=`translate(${X}px,${Math.round(Math.max(top,y-22))}px)`}
  if(!$('#look').hidden&&spinning){const c=$('#look canvas'),g=c.getContext('2d'),S=spinning.S,i=((Math.round(turn)%spinning.n)+spinning.n)%spinning.n;g.clearRect(0,0,S,S);g.drawImage(spinning.im,i*S,0,S,S,0,0,S,S)}}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;tick(dt);type(dt);if(!$('#look').hidden&&!drag&&!still&&!$('#look canvas').matches(':focus'))turn+=dt*5;draw();requestAnimationFrame(frame)}
load(Q.get('pair')||'cloud9');view.focus();requestAnimationFrame(frame);
})();
