# 프로필 메이커 블록 · 테마 · 색 분리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `profile maker/` 의 세 템플릿을 문서 하나(프로필 · 껍데기 글자 · 블록[])를 테마 3개(rider / room / music)로 그리는 도구 하나로 합치고, 커플 사진 영역을 크기 고르기 + 순서 바꾸기 콜라주로 만든다.

**Architecture:** 순수 로직(문서 조작 · 콜라주 배치 · 옛 저장 옮기기 · 색 계산)은 브라우저 전역 `window.PM` 에 붙는 일반 스크립트로 쓰고, 끝에 `if (typeof module !== 'undefined') module.exports = …` 를 달아 `node --test` 로 시험한다. 화면은 `PM.render(doc, mount, opts)` 가 테마 레지스트리 `PM.themes[id]` 의 `shell` 과 `render[type]` 으로 매번 다시 그리고, 편집기는 `data-bind` 경로로 입력을 문서에 적는다.

**Tech Stack:** 정적 HTML/CSS/JS(빌드 없음) · `hub-prototype/ds/` (tokens.css, components.css, interactions.js, color-picker.css/js) · html-to-image 1.11.13 (CDN, 지금과 같음) · localStorage + IndexedDB · Node 24 `node --test` · agent-browser 회귀 스크립트(저장소의 `tests/*.js` 관례).

**Spec:** `docs/superpowers/specs/2026-12-09-profile-maker-blocks-design.md`

## Global Constraints

- 스타일 출처: 편집 화면은 `hub-prototype/ds/` 먼저, 없으면 루트 `index.html`. 시트(결과물) 안쪽 모양은 각 테마 것.
- 패스 메이커 규칙을 따른다: 토글 = `.tabs` 규격, 슬라이더 = 메인 `.rng` 모양(ds `.range`), 색 고르기 = `HubUI.colorPicker`, 사진 칸 = 회색 받침 + 흰 틀 + 3분할 격자 + 떠 있는 아이콘 버튼, 영문 Space Grotesk.
- 저장 키: localStorage `profile-maker-v1`, IndexedDB 이름 `profile-maker` · 저장소 `photos`. 옛 키(`motivo1-profile-v1`, `motivo1-team`, IndexedDB `motivo1`)는 읽기만 하고 지우지 않는다.
- 카드 크기: `s` 작게 1×1 · `w` 넓게 2×1 · `t` 길게 1×2 · `l` 크게 2×2. 캡션 기본값은 `w`·`l` 에서 켜짐, `s`·`t` 에서 꺼짐.
- 콜라주 기본 열 수 4. 끝줄 빈칸은 이웃 카드를 늘려 메우되 저장된 `size` 는 바꾸지 않는다. 사진 없는 카드는 PNG 에서 빼고 다시 배치한다.
- 테마를 바꿔도 `profile` · `blocks` 는 그대로. 색과 껍데기 글자는 `palette[테마]`, `shell[테마]` 에 테마마다 따로 둔다.
- 1단 테마(room/music)에서 만든 `slot` 없는 블록은 rider 에서 `right` 에 쌓는다.
- 옛 세 HTML 파일은 마지막 작업 전까지 지우지 않는다. 폴더 이름의 공백 때문에 경로는 상대 경로로 쓴다.
- 커밋은 사용자가 요청할 때만 한다(각 작업의 Commit 단계는 사용자가 커밋을 허락한 경우에만 실행).

## Review Focus

1. **사진이 큰 파일(10MB+ 휴대폰 사진)** — 저장은 IndexedDB 로만 가고 localStorage 문서에는 id 만 들어가야 한다. → Task 3 `store: 문서에 사진 바이트가 들어가지 않음`.
2. **카드를 다 지운 콜라주 / 사진이 하나도 없는 콜라주를 PNG 로** — 빈 블록이 PNG 에 빈 상자로 남지 않고 블록째 빠진다. → Task 2 `layout: 모두 빈 카드면 skipEmpty 결과는 []`, Task 5 회귀 `빈 콜라주는 내보낼 때 숨김`.
3. **테마를 rider → music → rider 로 왕복** — Team·No.·NOTICE 와 rider 색이 돌아왔을 때 그대로다. → Task 1 `setTheme 왕복해도 shell·palette 유지`.
4. **붙여넣기한 서식 있는 글(HTML)** — contenteditable 에 붙여 넣어도 문서에는 일반 글자만 저장되고 다시 그릴 때 태그가 실행되지 않는다. → Task 4 `render: 사용자 글자는 이스케이프`, Task 5 `paste 는 text/plain 으로`.
5. **저장된 문서가 깨졌거나 예전 버전** — `normalizeDoc` 이 모르는 블록 type 을 버리고 빠진 칸을 채워 열리게 한다. → Task 1 `normalizeDoc` 테스트들.

## 기능 간 계약 · 완료 기준

각 Task 의 단독 시험 외에 아래 계약을 지킨다. 특히 사진 변경, 테마 전환, 초기화, PNG 만들기는 비동기 작업이므로 완료 순서가 바뀌어도 문서와 화면이 일치해야 한다.

1. **문서가 단일 원본이다.** 편집 이벤트는 먼저 문서에 반영하고 저장을 예약한다. 구조 변경과 테마 전환 직전에는 활성 `contenteditable` 의 최신 글자를 문서에 반영한다. 글자 입력 중에는 시트를 다시 그리지 않는다. `?theme=` 로 열면 저장된 같은 문서의 `theme` 만 바꾸고 저장한다. 다른 허브 카드로 열어도 `profile` · `blocks` · 테마별 `shell` · `palette` 가 유지된다.
2. **사진은 ID 로 참조한다.** `putPhoto` 가 IndexedDB 쓰기를 완료한 뒤 문서의 해당 사진 칸에 ID 를 넣고 문서를 저장한다. 실패하면 기존 사진과 문서 참조를 유지하고 사용자에게 오류를 보여 준다. 사진 교체·카드/블록 삭제 뒤에는 새 문서를 저장한 다음 `photoIds(doc)` 에 없는 사진만 지운다. 다른 칸에서 아직 참조하는 ID 는 지우지 않는다. 사진 바이트와 data URL 은 localStorage 문서에 넣지 않는다.
3. **저장 대기 작업은 취소 가능하다.** `save` 의 300ms 타이머는 마지막 문서 상태만 쓴다. `saveNow` 는 대기 타이머를 취소하고 즉시 쓴다. `clearAll` 은 대기 타이머를 취소한 뒤 새 저장소를 비우고 기본 문서를 만든다. 오래된 타이머나 진행 중이던 사진 작업이 초기화 뒤 문서를 되살릴 수 없도록 작업 세대 번호를 검사한다. localStorage/IndexedDB 오류는 조용히 성공으로 처리하지 않는다.
4. **옛 저장 이전은 재시도 가능하다.** `fixed[]` 와 `f0…` 의 순서표는 옛 HTML 의 실제 DOM 순서와 사진 슬롯 순서로 확정하고, 그 순서를 고정한 fixture 로 시험한다. 옛 사진을 새 IndexedDB 에 같은 `old:*` ID 로 먼저 복사하고, 모든 복사가 성공한 뒤 새 localStorage 문서를 쓴다. 중간 실패 시 새 문서를 쓰지 않아 다음 실행에서 다시 시도한다. 옛 키와 DB 는 읽기만 한다.
5. **렌더 요청은 순서가 보장된다.** `PM.render` 가 비동기로 사진을 채우는 동안 다시 호출되면, 이전 요청은 새 시트에 사진이나 CSS 변수를 적용하지 않는다. 테마 CSS 변수는 `.pm-sheet` 에만 적용하고 다른 테마의 값을 다음 테마에 남기지 않는다. 모든 사용자 글자는 텍스트로 넣거나 이스케이프한다.
6. **PNG 는 편집 화면의 스냅샷으로 만든다.** 현재 문서를 복제해 화면 밖 내보내기용 시트를 그리고, 폰트와 사진 decode 가 끝난 뒤 캡처한다. 라이브 편집 시트를 내보내기 모드로 다시 그리지 않는다. 세 합성 단계(사진 뺀 바탕·사진·사진 위 덧그림), 사진의 cover/이동/확대, 자막과 둥근 모서리를 세 테마에서 확인한다. 성공·실패 모두 임시 DOM, 버튼 상태, URL 을 정리한다.
7. **콜라주 불변식.** 모든 배치는 카드가 서로 겹치지 않고 격자 밖으로 나가지 않으며 입력 카드의 순서·`size` 를 바꾸지 않는다. 끝줄 확장은 가능한 연속 빈칸만 채운다. 확장할 수 없는 모양은 무리해서 겹치게 하지 않고 남는 칸을 그대로 둔다. 사진 없는 카드를 제외한 PNG 배치에도 같은 규칙을 적용한다.
8. **경로와 버전을 제한한다.** `setPath` 는 명시된 `profile`/`shell`/`block`/`card`/`item`/`row` 경로와 해당 필드만 허용하고 `__proto__`, `prototype`, `constructor` 는 거부한다. `normalizeDoc` 은 누락된 v1 필드와 잘못된 블록을 정리하되, 지원하지 않는 미래 버전을 v1 로 덮어쓰지 않고 로드 오류를 표시한다. `list.items` 는 `{id,photo,title,by}`, `info.rows` 는 `{id,label,value}` 로 고정한다.

**최종 통합 회귀:** 사진 추가 → 크롭·저장 → rider → music → rider → 새로고침 → PNG → 사진 제거 → 새로고침을 한 문서로 실행한다. 각 단계에서 문서·화면·PNG 의 사진, 글자, 블록 순서, 테마별 색을 비교한다. 이 회귀가 통과하기 전에는 허브 링크를 새 도구로 바꾸거나 옛 파일을 삭제하지 않는다.

---

## File Structure (`profile maker/` 안)

| 파일 | 책임 |
|---|---|
| `index.html` | 새 도구 페이지: 상단 도구줄 · 시트 자리 · 옆 패널 자리. ds CSS/JS 와 아래 스크립트를 순서대로 불러온다 |
| `pm/doc.js` | 문서 모양 · 만들기 · 블록/카드 조작 · `setPath` · `normalizeDoc` |
| `pm/collage.js` | 크기표 · 배치 계산(`layout`) · 시작 배치(`applyPreset`) |
| `pm/store.js` | localStorage 문서 저장(지연 300ms) · IndexedDB 사진 |
| `pm/migrate.js` | 라이더 옛 저장 → 새 문서 |
| `pm/palette.js` | rider 팀 색 파생값 · room/music 색상 돌리기 |
| `pm/render.js` | 테마 레지스트리로 시트를 그림 · 글자 이스케이프 |
| `pm/export.js` | PNG 만들기(옛 세 파일의 방식을 하나로) |
| `pm/editor.js` | 글자·사진 편집, 선택 도구줄, 카드 도구, 패널(내용/테마/색) |
| `pm/crop.js` | 사진 확대·이동 대화상자 |
| `themes/rider.js` · `themes/rider.css` | 라이더 테마(옛 `motivo1_profile.html` 모양) |
| `themes/room.js` · `themes/room.css` | 룸 테마(옛 `browser_room.html`) |
| `themes/music.js` · `themes/music.css` | 뮤직 테마(옛 `music.html`) |
| `pm/editor.css` | 편집 화면(패널 · 도구줄 · 선택 테두리 · 빈 카드 자리 표시) |

시험: `tests/profile-maker/*.test.js`(node), `tests/profile-maker-*.js`(agent-browser 회귀, 저장소 관례).

---

### Task 1: 문서 모델 `pm/doc.js`

**Files:**
- Create: `profile maker/pm/doc.js`
- Test: `tests/profile-maker/doc.test.js`

**Interfaces:**
- Produces (`PM.doc`):
  - `uid(): string`
  - `BLOCK_TYPES = ['collage','list','talk','text','info','banner']`
  - `newBlock(type: string): Block` — 기본값: collage `{title:'Main Pairing', cards:[l,s,s]}`, list `{title:'Albums', items:[]}`, talk `{title:'Team Radio', raw:''}`, text `{title:'Notes', body:''}`, info `{title:'Profile', rows:[{label:'',value:''}]}`, banner `{photo:null, kind:'Paddock Interview', who:'', line:'', live:true, bug:true, l3:true}`
  - `newCard(size='s'): Card` → `{id, size, photo:null, caption: size==='w'||size==='l', title:'', by:''}`
  - `createDoc(themeId: string, defaultBlocks: Block[]): Doc` → `{v:1, theme, palette:{}, profile:{name:'',handle:'',about:'',photo:null,fields:[]}, shell:{}, blocks: defaultBlocks}`
  - `addBlock(doc, type, index=doc.blocks.length): Block` · `removeBlock(doc, id): void` · `moveBlock(doc, id, toIndex): void` · `findBlock(doc, id): Block|undefined`
  - `addCard(block, size='s'): Card` · `removeCard(block, cardId)` · `moveCard(block, cardId, toIndex)` · `setCardSize(card, size)` (캡션도 기본값으로 다시 맞춤)
  - `setTheme(doc, themeId): void` (theme 만 바꾸고 shell·palette·blocks 는 손대지 않음)
  - `setPath(doc, bind: string, value): void` — bind 형식: `profile.name` · `shell.rider.team` · `block:<id>.title` · `card:<blockId>:<cardId>.title` · `item:<blockId>:<itemId>.by` · `row:<blockId>:<index>.label`
  - `normalizeDoc(raw: any): Doc|null` — 잘못된 입력은 `null`; 지원하지 않는 `v` 는 v1 로 변환하지 않고 `null` + 로드 오류로 처리
  - `photoIds(doc): string[]`

- [ ] **Step 1: 실패하는 시험 쓰기** — `node:test` + `node:assert/strict`, `require('../../profile maker/pm/doc.js')`.
  - `createDoc('rider', [])` 의 `v===1`, `theme==='rider'`, `blocks` 길이 0.
  - `newCard('l').caption === true`, `newCard('s').caption === false`; `setCardSize(c,'w')` 뒤 `c.caption === true`.
  - `addBlock` 3개 후 `moveBlock(doc, ids[2], 0)` → 순서 `[2,0,1]`; `removeBlock` 후 길이 2.
  - `setPath(doc,'card:'+b.id+':'+c.id+'.title','A&B')` → 해당 카드 `title === 'A&B'`; `setPath(doc,'shell.rider.team','RAVEN')` → `doc.shell.rider.team==='RAVEN'`(중간 객체 없으면 만듦).
  - **setTheme 왕복해도 shell·palette 유지**: shell.rider.team='RAVEN', palette.rider={team:'RAVEN',accent:'#17181b'} 후 `setTheme(doc,'music')`, `setTheme(doc,'rider')` → 둘 다 그대로.
  - **normalizeDoc**: `null`/문자열/`{v:2}` → `null`; `{v:1, blocks:[{type:'video'},{type:'text',id:'a'}]}` → blocks 길이 1, `profile.fields` 배열, `shell`·`palette` 객체, `theme==='rider'`(없으면 기본). 빠진 `list.items`/`info.rows` 는 빈 배열로 채우고 각 항목의 필드를 정규화.
  - `setPath` 는 허용 필드만 수정하고 `__proto__`/`constructor`/`prototype` 또는 존재하지 않는 블록·카드 ID 는 거부. 객체 프로토타입은 변하지 않음.
  - `photoIds` 가 profile.photo, 카드·목록·배너 사진 id 를 모두 모음(null 제외).
- [ ] **Step 2: 실패 확인** — Run: `node --test tests/profile-maker/` · Expected: FAIL (`Cannot find module`)
- [ ] **Step 3: `pm/doc.js` 구현** — 파일 끝에 `(window.PM ||= {}).doc = api` (브라우저) / `module.exports = api` (node) 둘 다.
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/profile-maker/` · Expected: PASS
- [ ] **Step 5: Commit** — `git add "profile maker/pm/doc.js" tests/profile-maker/doc.test.js && git commit -m "feat(profile-maker): document model"`

### Task 2: 콜라주 배치 `pm/collage.js`

**Files:**
- Create: `profile maker/pm/collage.js`
- Test: `tests/profile-maker/collage.test.js`

**Interfaces:**
- Consumes: `Card` (Task 1)
- Produces (`PM.collage`):
  - `SIZES = {s:[1,1], w:[2,1], t:[1,2], l:[2,2]}` (`[가로칸, 세로칸]`)
  - `layout(cards: Card[], cols=4, {skipEmpty=false}={}): Placement[]` — `Placement = {id, col, row, w, h}` (1부터 셈, CSS grid 에 그대로 씀)
  - `PRESETS = {big4:['l','l','l','l'], big1small4:['l','s','s','s','s'], big2small3:['l','l','s','s','s'], same:null}` (`same` 은 지금 카드 수만큼 전부 `s`)
  - `applyPreset(block, presetId, newCard): void` — 앞에서부터 크기를 매기고 모자라면 `newCard(size)` 로 빈 카드를 더함. 카드는 지우지 않음. 남는 카드는 `s`.

- [ ] **Step 1: 실패하는 시험 쓰기**
  - `layout` 크게1 + 작게3, 4열 → A `{col:1,row:1,w:2,h:2}`, 작게들 `(3,1)`, `(4,1)`, 마지막 작게는 끝줄 메우기로 `{col:3,row:2,w:2,h:1}`.
  - 크게4, 4열 → `(1,1)`,`(3,1)`,`(1,3)`,`(3,3)` 모두 `w:2,h:2`, 빈칸 없음.
  - 작게5, 4열 → 끝줄 `(1,2)` 하나 → `w:4`로 늘어남.
  - `w` 카드를 1열 격자에 → `w:1`로 줄어듦(열 수보다 넓을 수 없음).
  - `skipEmpty:true` 면 `photo:null` 카드는 결과에 없음; **모두 빈 카드면 skipEmpty 결과는 `[]`**.
  - 크기 저장값 불변: `layout` 뒤 입력 카드들의 `size` 가 그대로.
  - `applyPreset(block,'big4',newCard)` 카드 2개(사진 있음) → 4개, 앞 둘은 사진 유지, 전부 `l`.
  - 카드 크기·순서의 여러 조합과 `skipEmpty` 양쪽에서 배치가 겹치지 않고 모든 `col,row,w,h` 가 격자 안에 있으며 입력 카드의 `size`·순서가 그대로. 끝줄을 확장할 수 없는 경우에도 겹침 없음.
- [ ] **Step 2: 실패 확인** — Run: `node --test tests/profile-maker/` · Expected: FAIL
- [ ] **Step 3: 구현** — 배치는 이 순서로(서명과 시험만으로는 정해지지 않으므로 적어 둠):

```js
// 1) 차례대로 놓기: 위 줄부터, 왼쪽부터 들어갈 첫 자리(dense first-fit). w = min(w, cols).
// 2) 끝줄 메우기: last = max(row + h - 1). 끝줄에서 비어 있는 칸의 연속 구간 [c0..c1] 마다
//    a) 왼쪽 이웃 p (끝줄 c0-1 칸을 차지, p.row+p.h-1 === last) 가 있고 p 가 걸친 모든 줄에서 [c0..c1] 이 비어 있으면 p.w += 구간 길이
//    b) 아니면 오른쪽 이웃 q (끝줄 c1+1) 에 같은 조건이면 q.col -= 구간 길이, q.w += 구간 길이
//    c) 둘 다 안 되면 그대로 둔다(드문 경우 — 2×2 아래 끝줄 등).
```
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/profile-maker/` · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "feat(profile-maker): collage layout and presets"`

### Task 3: 저장 `pm/store.js` + 옛 라이더 옮기기 `pm/migrate.js`

**Files:**
- Create: `profile maker/pm/store.js`, `profile maker/pm/migrate.js`
- Test: `tests/profile-maker/migrate.test.js`, `tests/profile-maker/browser/store.html` (최소 브라우저 fixture), `tests/profile-maker/browser/store.js` (agent-browser)

**Interfaces:**
- Consumes: `PM.doc.normalizeDoc`, `newBlock`, `newCard`, `uid`
- Produces:
  - `PM.store = { load(): Doc|null, save(doc): void /*300ms 지연*/, saveNow(doc): void, putPhoto({src,x,y,s}): Promise<string /*id*/>, setPhoto(id, rec): Promise<void>, getPhoto(id): Promise<{src,x,y,s}|undefined>, deletePhoto(id): Promise<void>, clearAll(): Promise<void> }` — `saveNow`/`clearAll` 은 대기 저장을 취소하고 실패를 호출자에게 알림. `putPhoto` 는 트랜잭션 완료 뒤 ID 를 반환.
  - `PM.migrate.fromRider({text, team, photos}): Doc` — `text` = 옛 `motivo1-profile-v1` 의 JSON(`{fixed[], albums[], hide[]}`), `team` = 옛 `motivo1-team`(`[name,color]`), `photos` = 옛 IndexedDB 키→값 Map(`f0…`, `a<id>`). 반환 문서의 사진 칸에는 옛 키를 그대로 id 로 둔다(`'old:f0'` 형태). 실제 바이트 복사는 `PM.store.importRiderPhotos(map)` 가 새 저장소에 같은 id 로 넣는다.
  - `PM.store.importRiderPhotos(map: Map<string,{src,x,y,s}>): Promise<void>`
  - `PM.store.loadOrMigrate(): Promise<Doc|null>` — 새 키 있으면 그것, 없고 옛 키 있으면 `fromRider` + `importRiderPhotos` 후 `saveNow`, 둘 다 없으면 `null`.

옛 `fixed[]` 순서표(옛 `motivo1_profile.html` 의 contenteditable 등장 순서)는 Step 3 에서 옛 파일을 브라우저로 열어 `fixedEds()` 결과의 `data-placeholder` 목록으로 뽑아 `migrate.js` 상단 상수 `RIDER_FIXED_MAP` 으로 고정한다. 각 칸의 새 자리: 닉네임→`profile.name`, @id→`profile.handle`, TEAM→`shell.rider.team`, 00→`shell.rider.no`, About me.→`profile.about`, Notice.→`shell.rider.notice`, 라디오 원문→`talk` 블록 `raw`, 배너 캐릭터/한마디→`banner` 블록 `who`/`line`, Main Pairing 이름/@제작자→`collage` 첫 카드 `title`/`by`. 옛 사진 `f0`=패스 사진→`profile.photo`, 배너·메인·샷 순서도 같은 방법으로 뽑아 고정. `albums[]`→`list` 블록 하나(사진 `old:a<id>`). `hide[]`(`hide-live` 등)→banner `live/bug/l3` false.

- [ ] **Step 1: 실패하는 시험 쓰기 (`migrate.test.js`)**
  - 옛 데이터(fixed 에 'NICK','@nick','RAVEN','9', …, albums 2개, hide ['hide-live'], team ['ARDOR','#c81e2c'])로 `fromRider` → `profile.name==='NICK'`, `shell.rider.team==='RAVEN'`, `palette.rider.accent==='#c81e2c'`, list 블록 items 2개, banner `live===false`, `theme==='rider'`.
  - 빈 입력(`{text:null, team:null, photos:new Map()}`) → 라이더 기본 문서와 같은 블록 종류 순서.
- [ ] **Step 2: 실패 확인** — `node --test tests/profile-maker/` · FAIL
- [ ] **Step 3: `migrate.js` 구현 + 순서표 뽑기** — `fixedEds()` 의 전체 텍스트/placeholder 순서와 `fixedSlots()` 의 `f0…` 순서를 원본 HTML 에서 뽑아 `RIDER_FIXED_MAP`/`RIDER_PHOTO_MAP` 과 fixture 로 고정. 기본값이 섞인 실제 저장 JSON, 앨범 사진, 숨김 설정을 포함해 매핑 시험.
- [ ] **Step 4: `store.js` 구현** — 문서 JSON 에는 사진 바이트가 절대 들어가지 않는다(사진 칸은 id 문자열만). 사진 복사 완료 → 새 문서 저장 순서로 이전; 실패 시 다음 로드에서 재시도. 초기화 시 저장 타이머와 옛 비동기 작업을 무효화하고 사진 삭제는 미참조 ID 에만 수행.
- [ ] **Step 5: 회귀 `tests/profile-maker/browser/store.js`** — Task 4 의 페이지가 아직 없으므로 `tests/profile-maker/browser/store.html` 에 Task 1–3 스크립트만 불러와 agent-browser `eval --stdin` 으로 시험. **문서에 사진 바이트가 들어가지 않음** — 2MB data URL 을 `putPhoto` 하고 카드에 넣은 뒤 `saveNow`; `localStorage.getItem('profile-maker-v1').length < 20000` 이고 `getPhoto(id).src` 길이 > 2,000,000. 저장 대기 중 `clearAll` 후 옛 문서가 되살아나지 않음; 사진 복사 도중 실패를 주입하면 새 키가 생기지 않고 재실행에서 이전 성공; 사진을 다른 칸이 참조하면 삭제되지 않음.
- [ ] **Step 6: 통과 확인** — `node --test tests/profile-maker/` PASS, 회귀 스크립트가 `"ok"` 출력
- [ ] **Step 7: Commit**

### Task 4: 그리기 `pm/render.js` + 라이더 테마 + 도구 페이지

**Files:**
- Create: `profile maker/index.html`, `profile maker/pm/render.js`, `profile maker/themes/rider.js`, `profile maker/themes/rider.css`
- Test: `tests/profile-maker/render.test.js` (escape 만 node), `tests/profile-maker/browser/render.js` (agent-browser)

**Interfaces:**
- Consumes: `PM.doc`, `PM.collage.layout`, `PM.store.getPhoto`
- Produces:
  - `PM.themes[id] = { id, name, cols, slots: string[], width: number, defaultBlocks(): Block[], shell(doc, slotHtml: {[slot]:string}, h): string, render: {[type]: (block, h, ctx) => string}, palettes: any[], applyPalette(rootEl, doc): void }`
  - `h = { esc(s): string, edit(bind, text, placeholder, tag='div'): string /*contenteditable + data-bind*/, photo(bind, photoId, label): string /*.pm-photo 칸*/, collage(block, cols, ctx): string }`
  - `PM.render(doc, mountEl, {exporting=false}={}): Promise<void>` — 시트를 통째로 다시 그리고, 사진은 그린 뒤 `getPhoto` 로 채움. 블록 바깥 요소에 `data-block="<id>"`, 카드에 `data-card="<id>"`. `exporting` 이면 콜라주는 `skipEmpty:true` 로 배치하고 카드가 0개인 콜라주 블록은 그리지 않는다.
  - `PM.esc(s): string`
  - 테마에 `render[type]` 이 없으면 공통 모양(`<section class="pm-generic">` 제목 + 내용)으로 그린다(스펙 5.4).

라이더 테마: 옛 `motivo1_profile.html` 의 시트 CSS 를 `themes/rider.css` 로 옮기고(선택자는 `.pm-sheet.theme-rider` 아래로), 껍데기 = 상단 바 · 체커 · 끈 · 패독 패스(profile + shell.rider) · 바닥. `slots: ['left','right']`, 패스 카드 아래 `left`, 오른쪽 `right`. `width: 1200`. `defaultBlocks()` = `talk(left)`, `banner(right)`, `collage(right, 'Main Pairing', [l,s,s])`, `list(right,'Standings')`. 바코드·시리얼·라디오 파싱은 옛 함수(`drawBarcode`, `renderRadio`)를 테마 안으로 옮긴다.

- [ ] **Step 1: 실패하는 시험** — `render.test.js`: **사용자 글자는 이스케이프** — `PM.esc('<img src=x onerror=1>&"')` === `'&lt;img src=x onerror=1&gt;&amp;&quot;'`.
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: `render.js`, `themes/rider.*`, `index.html` 구현** — `index.html` 은 `../hub-prototype/ds/tokens.css`, `components.css`, `color-picker.css`, Space Grotesk(500;600;700), `themes/rider.css` 를 불러온다. 이 단계에서는 **실제로 만들어진** `pm/doc.js`, `collage.js`, `store.js`, `migrate.js`, `render.js`, `themes/rider.js` 만 불러오고 최소 부트스트랩으로 시트를 연다. Task 5 에서 editor/crop/export, Task 6 에서 room/music, Task 7 에서 palette 파일과 CSS 를 추가한다. 시작: `?theme=` 가 유효하면 로드한 같은 문서의 `theme` 를 바꾸고 저장; 문서가 없을 때만 `createDoc(theme, themes[theme].defaultBlocks())`. 지원하지 않는 문서 버전은 덮어쓰지 않고 오류 표시.
- [ ] **Step 4: 회귀 `tests/profile-maker/browser/render.js`** — 새 문서로 열었을 때 `.pm-sheet.theme-rider` 안에 `[data-block]` 4개, 콜라주 카드 3개의 `grid-column` 이 Task 2 배치와 같음; 옛 `motivo1_profile.html` 과 나란히 1200px 스크린숏을 찍어 눈으로 비교. 빠른 연속 렌더를 만들어 오래된 사진 응답이 최신 테마 시트에 붙지 않음 확인.
- [ ] **Step 5: 통과 확인 · Commit**

### Task 5: 편집기 `pm/editor.js` · `pm/crop.js` · `pm/export.js`

**Files:**
- Create: `profile maker/pm/editor.js`, `profile maker/pm/editor.css`, `profile maker/pm/crop.js`, `profile maker/pm/export.js`
- Test: `tests/profile-maker/browser/editor.js` (agent-browser)

**Interfaces:**
- Consumes: Task 1–4 전부, `HubUI.init`, ds `.tabs` `.switch` `.drawer`
- Produces:
  - `PM.editor.start(doc, mountEl, panelEl): void`
  - `PM.crop.open(photoId, slotEl): Promise<void>` — 메인 `cropField` 모양(회색 받침 + 흰 틀 + 3분할 격자), 끌기·두 손가락·휠 확대, 확대 슬라이더(ds `.range`), 결과 `{x,y,s}` 를 `PM.store.setPhoto` 로 저장
  - `PM.exportPng(doc, mountEl, {filename}): Promise<void>` — 문서 스냅샷을 화면 밖 임시 시트에 `PM.render(…,{exporting:true})` → 폰트·사진 decode 대기 → 옛 3단계 합성(사진 뺀 화면 · 사진 직접 그림 · 덧그림, `pixelRatio:2`) → `finally` 에서 임시 시트 제거. 라이브 `mountEl` 은 다시 그리지 않는다. 배경색은 테마 시트 배경.

동작(스펙 5.6):
- 글자: `[data-bind]` 의 `input` 에 `setPath` + `store.save`. **paste 는 text/plain 으로**(서식 버림). 다시 그리기는 블록 구조가 바뀔 때만(글자 입력 중에는 다시 그리지 않음 — 커서 유지).
- 사진 칸: 비었으면 파일 고르기 → `putPhoto` → `setPath` → 다시 그리기. 차 있으면 떠 있는 아이콘 버튼 3개(처음 위치로 · 바꾸기 · 지우기, 패스 메이커 `pp-tools` 와 같은 모양) + 칸을 누르면 `crop.open`.
- 블록 선택: 블록을 누르면 `.is-selected` 와 작은 도구줄(위로 · 아래로 · 설정 · 지우기).
- 카드 선택: 카드 도구 — 크기 4개(`.tabs`, 글자 `작게 · 넓게 · 길게 · 크게`), 캡션(`.switch`), 카드 지우기. 콜라주 블록 설정: `＋ 카드`, 시작 배치 4개(`크게 4` · `크게 1 + 작게 4` · `크게 2 + 작게 3` · `같은 크기`).
- 카드 순서: 끌어서(포인터) · 선택 후 ←/→.
- 패널: 오른쪽 300px(900px 이하에서는 ds `.drawer` 아래 시트). 탭 `내용 · 테마 · 색`. 내용 = 블록 목록(이름 + 종류) · `＋ 블록`(6종) · 길게 눌러 끌어 순서 · 지우기. rider 일 때 블록마다 `왼쪽/오른쪽` 토글. Task 5 에서는 rider 테마 카드만 활성화하고 room/music 은 Task 6 에서 연결한다. 색 탭은 Task 7 에서 활성화한다.
- 상단 도구줄: `PNG 만들기`, `전부 지우기`(확인 후 `store.clearAll` → 기본 문서).
- 빈 카드: 편집 중 점선 자리 표시 `＋ 사진`.

- [ ] **Step 1: 회귀 스크립트 먼저 쓰기 (`tests/profile-maker/browser/editor.js`)** — 각 항목이 `assert` 실패 시 메시지를 던지고 끝에 `"ok"`:
  - 콜라주 첫 카드 선택 → 크기 `넓게` → 문서 카드 `size==='w'`, `caption===true`, DOM `grid-column` 이 `span 2`.
  - `＋ 카드` 두 번 → 카드 5개; 시작 배치 `크게 4` → 카드 5개 유지(앞 4개 `l`, 다섯째 `s`).
  - **빈 콜라주는 내보낼 때 숨김** — 카드 사진 모두 비운 상태에서 `PM.render(doc, mount, {exporting:true})` 후 그 블록의 `[data-block]` 이 없음; 다시 `PM.render(doc, mount)` 하면 있음.
  - **paste 는 text/plain 으로** — 이름 칸에 `ClipboardEvent('paste')` 로 `text/html` `<b>X</b>`, `text/plain` `X` 를 넣으면 `doc.profile.name==='X'`.
  - 블록 `지우기` → 블록 수 1 감소, 새로고침 후에도 유지(저장 확인).
  - 사진 변경과 크롭 저장 직후 새로고침해도 최신 사진·크롭 위치 유지. PNG 도중 편집 화면의 선택·커서·이벤트가 사라지지 않고 실패 후 재시도 가능.
- [ ] **Step 2: 실패 확인** — `agent-browser … eval --stdin < tests/profile-maker/browser/editor.js` → 에러
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — `"ok"`, rider PNG 한 장 만들어 화면과 같은지 눈으로 확인(사진 확대·이동 반영, 빈 카드 없음, 끝줄 메움). 사진 업로드/크롭·PNG 를 연속 실행하고 저장된 문서와 화면을 비교. 테마 간 통합 시나리오는 Task 6/8 에서 실행.
- [ ] **Step 5: Commit**

### Task 6: 룸 · 뮤직 테마

**Files:**
- Create: `profile maker/themes/room.js`, `room.css`, `music.js`, `music.css`
- Test: `tests/profile-maker/browser/themes.js` (agent-browser)

**Interfaces:**
- Consumes: `PM.themes` 계약(Task 4), `h` 도우미
- Produces: `PM.themes.room`, `PM.themes.music` — `slots:['main']`, `cols:4`. 껍데기 글자: room `shell.room.{title, address}`, music 은 배너 문구 없음(배너는 banner 블록). `talk` 는 두 테마 모두 말풍선 목록으로. `defaultBlocks()`: room = `collage('',[l])`, `list('')`, `collage('',[l])`(옛 큰 카드 2 + 앨범 순서), music = `text('Profile')`, `text('Tweets')`, `text('Etc.')`, `collage('Main',[w,w])`, `list('Albums')`, `text('Notes')`. room/music 의 `info` 는 3칸 overview 모양.

- [ ] **Step 1: 회귀 먼저** — rider 문서(블록 4개, 카드 사진 2장)로 `music` 전환 → `[data-block]` 4개 그대로, 카드 사진 2장 그대로, `talk` 가 말풍선으로 그려짐; 다시 rider → `left` 였던 talk 는 `left` 그대로, music 에서 새로 더한 text 블록은 `right`. 테마 탭에서 music → rider 로 왕복해도 `shell.rider.team` 유지. 사진 변경·크롭 직후 테마 전환과 새로고침 후에도 최신 사진·위치 유지.
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현** — 옛 CSS 를 `.pm-sheet.theme-room` / `.theme-music` 아래로 옮김. `--tone-*` 변수 목록(`paletteColors`)은 테마 파일 상수로.
- [ ] **Step 4: 통과 확인 + 옛 파일과 나란히 스크린숏 비교** — room/music 원본의 마지막 CSS 덮어쓰기까지 반영한 실제 시트 폭·배치로 비교. 두 테마에서 사진이 있는 화면과 PNG 의 크롭·자막 위치를 비교하고, 빠른 테마 왕복 후 이전 테마의 CSS 변수가 남지 않음 확인.
- [ ] **Step 5: Commit**

### Task 7: 색 탭 `pm/palette.js`

**Files:**
- Create: `profile maker/pm/palette.js`
- Modify: `profile maker/pm/editor.js` (색 탭), `themes/*.js` (`palettes`, `applyPalette`)
- Test: `tests/profile-maker/palette.test.js`

**Interfaces:**
- Produces (`PM.palette`):
  - `teamVars(hex): {team, teamInk, teamHi}` — 옛 `applyTeam` 과 같은 식(밝기 0.6 넘으면 ink `#0c0e12` 아니면 `#fff`; 밝기 0.12 미만이면 hi `#f2f2f2`, 최대 채널 150 미만이면 흰색과 50% 섞음, 아니면 그대로)
  - `hueOf(hex): number` (0–360)
  - `toneVar(hex, hue, gray=false): string` — 옛 `applyPalette` 의 `hsla(hue, 원래 채도%, 원래 밝기%, 알파)` (gray 면 채도 0)
- 문서: `palette.rider = {team, accent}`, `palette.room|music = {key}` 또는 `{hue}`.

- [ ] **Step 1: 실패하는 시험** — `teamVars('#17181b')` → `teamInk '#fff'`, `teamHi '#f2f2f2'`; `teamVars('#f2f2f2').teamInk === '#0c0e12'`; `hueOf('#ff0000')===0`, `hueOf('#0000ff')===240`; `toneVar('#e9acc5', 210)` 이 `hsla(210,` 로 시작하고 원래 밝기 값을 유지.
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현 + 색 탭** — rider: 팀 11개 칩 + `HubUI.colorPicker`(직접 고르기, 고르면 team 은 'CUSTOM'); room/music: 프리셋 6개(핑크 · 블루 · 민트 · 라벤더 · 피치 · 모노) + 직접 고르기(고른 색의 `hueOf` → `{hue}`).
- [ ] **Step 4: 통과 확인** — node PASS, 화면에서 세 테마 색 바꾸고 테마 왕복 후 각자 색 유지 확인. 색 변수는 현재 `.pm-sheet` 안에만 적용되어 편집기 UI 와 다른 테마 시트에 새지 않음 확인.
- [ ] **Step 5: Commit**

### Task 8: 허브 연결 · 옛 파일 정리

**Files:**
- Modify: `hub-prototype/index.html` (`TPLS` 세 줄: `file:'../profile maker/index.html?theme=rider'` · `room` · `music`; 목록의 `id` 는 `motivo1`→`rider` 로 맞춤)
- Modify: `hub-prototype/ds/index.html` 「옮기기」 표의 프로필 메이커 줄 상태
- Delete(사용자 확인 후): `profile maker/motivo1_profile.html`, `browser_room.html`, `music.html`

- [ ] **Step 1:** 허브 `#/tools/profile-maker/rider` · `room` · `music` 을 차례로 열어 같은 문서가 세 테마로 보이는지 확인(카드 하나 고치고 다른 테마로 열면 반영).
- [ ] **Step 2:** 옛 라이더 저장이 있는 브라우저 프로필에서 새 도구를 처음 열어 내용이 옮겨지는지 확인(옛 키는 남아 있음).
- [ ] **Step 2a: 통합 회귀** — `기능 간 계약 · 완료 기준` 의 사진 추가 → 크롭 → 테마 왕복 → 새로고침 → PNG → 사진 제거 → 새로고침을 실행. 사진·글자·블록 순서·테마별 색·PNG 결과를 단계마다 확인하고, 허브 세 카드가 같은 문서를 여는지 확인.
- [ ] **Step 3:** 옛 세 파일 삭제는 사용자에게 묻고 진행.
- [ ] **Step 4: Commit**
