/* =====================================================================
   pair-day.js · 페어 기념일과 D-day 칸 (모양은 pair-extra.css)
   기념일 = 시작일을 1일로 세어 100일마다, 그리고 해마다 같은 날(N주년).
     html(since)    페어 정보 상자의 D-day 칸. 누르면 다음 기념일까지 남은 날로 숫자가 굴러 바뀌고, 다시 누르면 돌아온다
     enter(delay)   포스터가 나타날 때 숫자가 한 번 굴러 들어온다 (poster-intro.js)
     info(since)    {n, today:{big,unit,label}|null, next:{label,left,date}}
   주소에 ?today=2027-02-09 를 붙이면 그날로 미리 볼 수 있다
   ===================================================================== */
window.PairDay=(()=>{
  const DAY=864e5,fake=new URLSearchParams(location.search).get('today');
  const at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
  const now=()=>{const t=/^\d{4}-\d\d-\d\d$/.test(fake||'')?at(fake):new Date();t.setHours(0,0,0,0);return t};
  const gap=(a,b)=>Math.round((b-a)/DAY),plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
  const calm=matchMedia('(prefers-reduced-motion:reduce)');

  const count=since=>{const d=gap(at(since),now());return d>=0?`D+${d+1}`:`D${d}`};
  function info(since){
    const s=at(since),t=now(),n=gap(s,t)+1;
    if(n<1)return{n,today:null,next:{label:'시작하는 날',left:1-n,date:s}};
    const h=k=>({date:plus(s,k*100-1),label:`${k*100}일`,big:String(k*100),unit:'days'});
    const y=k=>({date:new Date(s.getFullYear()+k,s.getMonth(),s.getDate()),label:`${k}주년`,big:String(k),unit:k>1?'years':'year'});
    const k=Math.max(1,Math.floor(n/100)),yr=Math.max(1,t.getFullYear()-s.getFullYear());
    const all=[y(yr),y(yr+1),h(k),h(k+1)].map(e=>({...e,left:gap(t,e.date)})); // 같은 날 겹치면 주년이 먼저
    return{n,today:all.find(e=>!e.left)||null,next:all.filter(e=>e.left>0).sort((a,b)=>a.left-b.left)[0]};
  }
  const ymd=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('.');
  function face(since,ahead){
    const i=info(since),nx=i.next;
    return ahead?{dd:`D-${nx.left}`,sub:ymd(nx.date)}:{dd:count(since),sub:i.today?`오늘 ${i.today.label}`:`${nx.label}까지 ${nx.left}일`};
  }
  const html=since=>{const f=face(since,false);
    return`<button type="button" class="pd-dday${info(since).today?' is-day':''}" data-since="${since}"><small>SINCE ${since.replaceAll('-','.')}</small><span class="dd">${f.dd}</span><span class="nx">${f.sub}</span></button>`};

  /* 숫자 굴리기: 글자 칸마다 숫자 기둥을 잠깐 세우고, 다 구르면 보통 글자로 되돌린다 */
  function roll(el,to,delay=0){
    el._done?.();if(calm.matches||!/\d/.test(to)){el.textContent=to;return}
    const old=el.textContent.replace(/\D/g,''),digits=to.replace(/\D/g,'').length;let k=0;
    el.setAttribute('aria-label',to);
    el.innerHTML=[...to].map(c=>{if(!/\d/.test(c))return`<span>${c}</span>`;
      const from=+(old[old.length-digits+k]??0),rows=[];let v=from;do{rows.push(v);v=(v+1)%10}while(rows.length<6+k*2||rows.at(-1)!==+c);k++;
      return`<span class="dg"><i>${c}</i><span class="col" style="--n:${rows.length-1}">${rows.map(r=>`<b>${r}</b>`).join('')}</span></span>`}).join('');
    const easing=getComputedStyle(document.documentElement).getPropertyValue('--soft').trim()||'ease-out';
    const runs=[...el.querySelectorAll('.col')].map((c,i)=>c.animate([{transform:'none'},{transform:`translateY(${-(c.childElementCount-1)}em)`}],{duration:700+i*120,delay,easing,fill:'both'}));
    const done=el._done=()=>{if(el._done!==done)return;el._done=null;runs.forEach(a=>a.cancel());el.textContent=to;el.removeAttribute('aria-label')};
    Promise.all(runs.map(a=>a.finished)).then(done,()=>{});
  }
  document.addEventListener('click',e=>{const b=e.target.closest?.('.pd-dday');if(!b)return;
    const f=face(b.dataset.since,b.classList.toggle('ahead')),nx=b.querySelector('.nx');roll(b.querySelector('.dd'),f.dd);nx.textContent=f.sub;
    if(!calm.matches)nx.animate({opacity:[0,1]},{duration:250,easing:'ease-out'})});
  function enter(delay=0){const d=document.querySelector('.pd-dday .dd');if(!d)return;const to=d.textContent;d.textContent=to.replace(/\d/g,'0');roll(d,to,delay)}
  return{html,info,count,enter};
})();
