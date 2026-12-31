/* 게임 글: 페어마다 장소 · 캐릭터 · 대사 · 소지품.
   대화는 없다. 가운데 사람의 자리(touch)를 처음 누를 때마다 하트가 하나씩 찬다. 대사를 여러 개 적으면 이어서 나온다.
   캐릭터 facts 의 값이 빈 문자열이면 화면에 ??? 로 나온다. */
window.GAME={
cloud9:{name:'Cloud 9',tint:[82,78,96],place:'무젤로 서킷, 패독 뒷골목',when:'금요일 오후 다섯 시',theme:{bg:'#3d4163',bg2:'#575d8a',line:'#fff1e6',dark:'#25273f',acc:'#ffb39f',page:'#8790c4'},
 cast:[
  {id:'claudia',name:'Claudia'},
  {id:'nine',name:'Nick'}],
 stand:{h:152,ratio:'920/765',neck:77}, // neck = 어깨가 시작하는 높이(%), h = 키(방 도트), x = 옆으로 옮기기, sink = 대화창 뒤로 내리는 만큼(키의 비율). 원본에서 어깨가 끊긴 자리를 가린다
 // 누르는 자리: [이름, [x,y,w,h] (그림의 %), [대사, 영어]...]. 새로 쓴 임시 대사
 touch:[
  ['머리',[26,2.5,47,60,49.5,18],['야, 헬멧 벗은 지 얼마 안 됐어. 엉망이라고.',"Oi. Only just got the helmet off. It's a mess."]],
  ['팔',[2,77,96,23,13,88],['야, 숨부터 쉬어.','Hey, breathe first.'],['와서 슬라이더나 검사해. 긁힌 데 하나 없어, 보이지?','Come inspect the elbow slider. Not a scratch on me, see?']],
  ['입술',[44.5,47,10.5,6.5],['닉.','Nick.'],['너만. 닉이라고 불러.','Just you. Call me Nick.'],['말해 봐.','Say it.']],
  ['몸통',[29,76,42,24],['포옹 진짜 못하네, 그거 알아?',"You're terrible at hugging, you know that?"]]],
 // 가운데 사람이 물건을 두고 하는 말. 방 안 물건(marker, key, cat 등)은 살펴본 뒤에 나오고 하트가 하나 찬다. 소지품(choco, ring)은 얻었을 때와 눌렀을 때 설명 대신 나온다
 reply:{marker:[['손바닥부터 보자, 응?',"Let's see the palm first, yeah?"],['내 패스가 밤새 살아남았는지 봐야지.','Need to know if my pass survived the night.']],
  choco:[['그 뇌물, 20번 녀석하고 나눠 먹지 마.',"Don't eat that bribe with Ricci."],['철저히 목격자 전용이니까.','Strictly for witnesses only.']]},
 bag:['hoodie','band'],
 items:{hoodie:['검은 후드 집업','Nick이 빌려준 것. 카타르에 갈 때까지 잃어버리면 안 된다. 이자가 붙는다.'],band:['9번 리스트밴드','Nick이 손목에 직접 채워 줬다.'],latte:['솔티드 캐러멜 라떼','자판기에서 막 뽑아 아직 따뜻하다.'],choco:['헤이즐넛 초콜릿','한 입짜리 두 개. 금박 포장지가 바스락거린다.'],pass:['게스트 패스','카타르행. 팀 매니저한테 전화 한 통으로 받아 냈다.']},
 props:{marker:['마커',['Nick이 종종 쓰는 마커다.']],bike:['9번 바이크',['검은 카울이 아직 뜨끈하다. 예선을 막 마치고 들어온 참이다.']],vending:['자판기',['솔티드 캐러멜 라떼가 따뜻한 칸에 있다.'],'latte'],tools:['공구함',['맨 위 서랍에 공구 대신 초콜릿이 들어 있다.'],'choco'],board:['일정표',['17:00 기술 브리핑. 그 아래에 게스트 패스가 한 장 끼워져 있다.'],'pass'],tyres:['타이어',['타이어 워머에서 막 나왔다. 매캐한 고무 냄새가 난다.']],alley:['골목 너머',['토스카나의 언덕이 분홍빛으로 넘어간다.']]}},

joy:{name:'Zoey',tint:[104,78,82],place:'몬텔루체 저택, 3층 침실',when:'1953년 12월 25일, 퀸즈',theme:{bg:'#593f4c',bg2:'#7f5a66',line:'#fff2dc',dark:'#35232c',acc:'#ffd688',page:'#c4938c'},
 cast:[
  {id:'inah',name:'Inah'},
  {id:'lorenzo',name:'Lorenzo'}],
 stand:{h:158,ratio:'710/540',neck:66},
 touch:[ // 새로 쓴 임시 대사
  ['머리',[32,.5,34,51.5,49,12],['내 머리를 쓰다듬는 사람은 너밖에 없단다.',"You're the only one who does that."]],
  ['입술',[45.5,39.5,9,5.5],['내가 이기면, 키스해 줘야 한단다.','If I win, you have to give me a kiss.'],['뺨 말고, 바로 여기에.','Not on the cheek, but right here.']],
  ['목',[36,52,28,17],['꼭 잡고 있어. 식탁까지 안 내려놓을 거니까.',"Hold on tight. I'm not putting you down until we get to the table."]],
  ['갈비뼈',[22,69,56,31],['음. 조심해, 아가.','Mm. Careful, little one.'],['왼쪽은 아직 비탈레의 바느질이랑 내 고집으로만 붙어 있는 거라서.',"The left one's still only held together by Vitale's needlework and my own stubbornness."]]],
 reply:{
  key:[['들어봐. 그 열쇠는 네가 걸어 나가길 바라는 문이 아니야.','Ascolta. The key is not a door I want you to walk through.'],['그냥 존재하길 바라는 문이지.','It is a door I want to exist.'],['그 말을 찾는 데 병원 의자에서 사흘 밤이 걸렸어.','It took me three nights in a hospital chair to find the words for it.']],
  ring:[['카르보나도라고 부르지. 별에서 떨어진 보석이라고들 하더군.',"It's called a Carbonado. They say it fell from the stars."],['널 닮아서, 샀어.','It looked like you, so I bought it.']]},
 bag:['ring','letter'],
 items:{ring:['카르보나도 반지','검은 다이아몬드. 이나의 손가락에 꼭 맞는다.'],letter:['오래된 편지','삐뚤빼뚤한 글씨. 처음 받은 날 그는 웃었다.'],watch:['금색 회중시계','루도비코에게 물려받은 회중시계. 이나의 사진이 들어 있다.'],espresso:['에스프레소','이 집 주인이 원하는 몇 안 되는 것 가운데 하나.'],choco:['초콜릿','엔조가 소파 틈에 흘리고 갔다.']},
 props:{key:['황동 열쇠',[]],chalice:['은빛 성배',['포도 덩굴이 촘촘히 새겨져 있다. 누가 채워 두었는지는 모른다.']],clock:['금색 회중시계',['벽난로 선반 위에서 째깍거린다.'],'watch'],sofa:['소파',['쿠션 사이에서 금색 포장지가 반짝인다.'],'choco'],table:['낮은 탁자',['에스프레소에서 아직 김이 오른다.'],'espresso'],shelf:['책장',['장부가 꽂혀 있다.']],window:['창문',['첫눈이 될까 말까 하던 것이 결국 내리기 시작했다.']]}},

yun:{name:'昀',tint:[70,74,88],place:'동해 바다가 보이는 펜션',when:'겨울 아침',theme:{bg:'#2f566b',bg2:'#467a91',line:'#fdf8ec',dark:'#1a3546',acc:'#ffd694',page:'#93c3d6'},
 cast:[
  {id:'seoyun',name:'문서윤'},
  {id:'yundo',name:'최윤도'}],
 stand:{h:158,ratio:'900/760',neck:66},
 touch:[ // 셋째 값 'her' = 여자 쪽이 하는 말
  ['볼',[37.5,35,24,18,43,46],['크림 좀 바르지. 바람 부는데.','','her'],['안 발라도 안 죽어.']],
  ['어깨',[2,66,96,26,17,80],['꼼짝없이 나한테 붙어 있어야 돼.'],['그게 내가 제일 좋아하는 거야.']],
  ['가슴',[34,57,32,43],['아저씨는 상처가 되게 많은 것 같아.','','her'],['…만지지 마.'],['네가 이러면, 내가… 내가 널 어떻게 해야 할지 모르겠으니까.']],
  ['넥타이',[45.5,79,8,21],['취향하고는. 너무 얌전하잖아.'],['네가 사준 거니까 하고 다니지.']]],
 reply:{
  cat:[['네가 책임져. 저 녀석도, 그리고…'],['나도.']],
  ring:[['…네가 내 선물인데.'],['전부, 네가 처음이야. 이런 생일도, 이런 선물도.']],
  flowers:[['다음에… 다음에 내가 다시 해줄게. 꽃도, 반지도. 전부 다.']],
  sea:[['봄 같은 건 안 와도 상관없어. 그냥 너만 있으면 돼.'],['네가 봄이면, 그럼 됐지.']]},
 bag:[],
 items:{scarf:['목도리','챙겨 주지 않았다고 해서, 이번에는 소파에 미리 걸쳐 두었다.',1],flower:['노란 꽃 한 송이','꽃다발에서 한 송이만 뽑았다.',1],couple:['커플링','은반지 한 쌍. 안쪽에 semper, 언제나라고 새겼다.',1]},
 props:{flowers:['꽃다발',[],'flower',1],scarf:['목도리',['소파 등받이에 목도리가 걸쳐져 있다.'],'scarf',1],cat:['고양이',[],null,1],ring:['커플링',[],'couple',1],pool:['온수 풀',['김이 오른다. 물에 띄운 쟁반에 잔이 두 개 있다.'],null,1],sea:['등대',[],null,1]}}
};
