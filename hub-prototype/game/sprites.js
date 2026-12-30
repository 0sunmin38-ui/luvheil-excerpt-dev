/* 코드로 그리는 방(昀)이 쓰는 붓 */
(function(root){
'use strict';
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const R=(g,c,x,y,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
// 가운데 정렬 줄: rows = 반너비 목록
const rows=(g,c,cx,y,hw)=>hw.forEach((n,i)=>{if(n>0)R(g,c,cx-n,y+i,n*2,1)});
root.Sprites={cv,R,rows};
})(window);
