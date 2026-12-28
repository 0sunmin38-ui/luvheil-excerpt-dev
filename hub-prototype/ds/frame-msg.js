/* 허브 ↔ 안에 띄운 클로버 화면(clover-scene.html)이 주고받는 메시지의 주소 확인. 두 화면이 같이 부른다.
   파일을 더블클릭해 연 화면(file://)은 브라우저가 주소를 알려 주지 않아 견줄 수 없다: 그때만 주소 대신 보낸 창(e.source)으로 가린다 */
window.FrameMsg=(()=>{
  const file=location.protocol==='file:';
  return{to:file?'*':location.origin,ok:e=>file||e.origin===location.origin};
})();
