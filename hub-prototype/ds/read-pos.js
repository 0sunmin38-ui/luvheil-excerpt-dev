/* read-pos.js · 로그 이어 읽기: 글마다 읽던 자리를 이 기기에 적어 두고, 다시 열면 거기서 시작한다 (휴대폰 · 넓은 화면 공용)
   길이가 화면마다 다르므로 자리는 전체 길이에 대한 비율로 적는다. 거의 처음이거나 다 읽었으면 지운다
     watch(el,key)   el = 스크롤되는 칸, key() = 지금 보는 글('페어/글') 또는 null
     resume(el,key)  본문이 들어온 뒤. 옮겨 갔으면 «처음부터» 단추를 잠깐 보여 준다 */
window.ReadPos=(()=>{
  const KEY='hub-read-pos',load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
  const room=el=>el.scrollHeight-el.clientHeight;
  function watch(el,key){let t;el.addEventListener('scroll',()=>{const k=key();clearTimeout(t);if(!k)return;
    t=setTimeout(()=>{if(key()!==k||!el.isConnected||room(el)<200||el.querySelector('[aria-busy]'))return;const r=el.scrollTop/room(el),a=load();if(r<.03||r>.96)delete a[k];else a[k]=+r.toFixed(4);
      try{localStorage.setItem(KEY,JSON.stringify(a))}catch{}},200)},{passive:true})}
  function resume(el,key){
    const r=load()[key];if(!r||el.scrollTop>4||room(el)<200)return;
    const go=()=>{el.scrollTop=r*room(el)};go();const y=el.scrollTop;setTimeout(()=>{if(el.isConnected&&Math.abs(el.scrollTop-y)<2)go()},400); // 글꼴이 늦게 와 길이가 바뀌면 한 번 더
    const b=document.createElement('button');b.type='button';b.className='rp-top';b.textContent='읽던 곳이에요 · 처음부터';
    const off=()=>{b.classList.add('off');setTimeout(()=>b.remove(),200)};
    b.onclick=e=>{e.stopPropagation();el.scrollTop=0;off()};el.append(b);setTimeout(off,5000);
  }
  return{watch,resume};
})();
