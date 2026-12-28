# 디자인 스킬·레퍼런스 정리

2026-12-28에 트윗 5개에 나온 스킬 11개, 모션 저장소 15개, 사이트를 검토한 결과다.
별 수와 "안전" 배지는 판단 근거로 쓰지 않았다.

## 작업할 때 찾는 순서

허브 화면은 언제나 `hub-prototype/ds/`가 먼저다. 아래 자료는 방향을 잡거나 막힌 곳을 풀 때만 쓴다.

| 하고 싶은 것 | 먼저 볼 곳 |
| --- | --- |
| 전체 분위기 잡기 | `docs/refs/hub-ui/` → Inspora, The Internet Designs, Recent |
| 랜딩 페이지 구성 | Landdding, Recent(옛 Godly) |
| 버튼·가입 유도 구역 | CTA Gallery |
| 움직이는 구역의 아이디어 | Motion(motionin.design), Scrolltide |
| 유리 질감 | 아래 "유리·셰이더" 표 |
| 눌림·전환·드래그 느낌 | `emil-design-eng`, `gestures` |
| 색·글꼴 조합 찾기 | `ui-ux-pro-max` |

레퍼런스를 볼 때는 화면을 베끼지 않는다. 한 곳에서 한 가지(글자 크기 대비, 여백, 색 비율, 움직임의 순서)만 가져오고, 무엇을 가져왔는지 한 줄로 적는다.

## 스킬 판정

허브만이 아니라 다른 작업에도 두루 쓸 수 있는지를 기준으로 골랐다.

### 들여온 것

| 스킬 | 쓸 곳 | 고정한 버전 |
| --- | --- | --- |
| `emil-design-eng` (업데이트) | 움직임과 디테일 | [emilkowalski/skills](https://github.com/emilkowalski/skills) `3ee2f065` |
| `apple-design` | 유리 재질, 스프링, 글자 다듬기 | 같음 |
| `mobile-native` | 100vh, 노치, 입력창 확대 같은 휴대폰 화면 문제 | 같음 |
| `gestures` | 끌기, 넘기기, 시트 | 같음 |
| `choreograph` | 여러 요소가 같이 움직일 때 | 같음 |
| `improve-animations` | 이미 있는 움직임 점검 | 같음 |
| `break-ui` | 긴 이름, 빈 데이터로 화면 깨 보기 | 같음 |
| `ui-research` | 만들기 전에 좋은 사례 조사 | 같음 |
| `prototype` | 시안 여러 개를 넘겨 보며 비교. `/prototype`으로 직접 부를 때만 실행 | 같음 |
| `animation-vocabulary` | "그 통통 튀는 효과"의 이름 찾기 | 같음 |
| `no-slop-ui` | 업무용 대시보드, 표, 입력 폼. 유리·알약 버튼을 피하라고 해서 허브에는 쓰지 않음 | [LeoStehlik/no-slop-ui](https://github.com/LeoStehlik/no-slop-ui) `50a6a729` |
| `ui-ux-pro-max` | 색, 글꼴 조합, 접근성, 프레임워크별 규칙 검색. 디자인 방향을 맡기면 무난한 답이 나옴 | [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) v2.15.0 `a38d04c3` |

`ui-ux-pro-max`를 뺀 나머지는 글로만 된 파일이다. `ui-ux-pro-max`는 파이썬 파일 4개가 있고, 통신이나 외부 프로그램 실행이 없는 것을 확인했다. 공격보다 4개월 앞선 릴리스를 골랐고 테스트 파일은 뺐다.

### 들이지 않은 것

| 스킬 | 이유 |
| --- | --- |
| [impeccable](https://github.com/pbakaus/impeccable) 업데이트 | 4.13.20을 계속 쓴다. 새 버전은 검토 당일에 올라왔고, 내려받는 실행 파일의 버전도 바뀐다. 바뀐 내용이 작아 며칠 지난 뒤 다시 본다 |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) 2.6 | 2.5.1을 계속 쓴다. 작업 방식이 크게 바뀌고 용량이 120MB |
| `fix-layout-shift` (emil) | 프로젝트에 npm 패키지를 설치하고 로그인 세션을 저장하는 단계가 있음 |
| `animate-expo`, `write-swift`, `ask-sonner`, `pick-ui-library`, `learn-taste`, `ask-emil` (emil) | 특정 기술 전용이거나 지금 필요가 적음 |
| [design-anti-slop](https://github.com/prathameshagrawal/design-anti-slop) | 점검 역할이 `impeccable`과 겹침. 문구 → 구조 → 겉모습 순서로 고치라는 기준은 참고할 만함 |
| [no-slop-design](https://github.com/agshinrajabov/no-slop-design) | 매번 질문 4개와 브리프를 요구해 `impeccable`과 충돌. 무드보드를 먼저 만드는 순서는 참고할 만함 |
| [hallmark](https://github.com/Nutlope/hallmark) | taste-skill과 겹침. 이미지 생성은 외부 유료 API(Together AI) 사용 |
| [affectUI](https://github.com/flohoeller/affectui) | AI 제품용 React 19 컴포넌트. 그런 제품을 만들 때 다시 본다 |
| [anthropics/skills](https://github.com/anthropics/skills) | 필요한 것은 이미 있음. `frontend-design`은 `CLAUDE.md`에 따라 쓰지 않음 |
| ui-taste (uizze.sh) | 설치 금지. 아래 "보안" 참고 |

## 유리·셰이더

허브는 React 없이 HTML·CSS·JS로 만든다. 그래서 React 전용은 코드가 아니라 모양만 참고한다.

| 저장소 | 쓸모 | 라이선스·주의 |
| --- | --- | --- |
| [glsl-playground](https://github.com/aaaa-zhen/glsl-playground) | **1순위.** 의존성 없는 HTML 한 파일씩. 유리, 물방울, 빛 테두리 | README에 MIT 표기, 라이선스 파일 없음 |
| [liquidGL](https://github.com/naughtyduk/liquidGL) | **1순위.** 스크립트로 바로 사용. Chrome·Safari·Firefox 지원 표기 | MIT. 화면 절반이 넘는 크기는 Safari에서 불안정하다고 안내 |
| [paper-design/shaders](https://github.com/paper-design/shaders) | **1순위.** 움직이는 배경. 일반 JS 버전 있음 | Apache-2.0. 버전 고정 필요 |
| [Liquid-Glass-with-WebGL](https://github.com/aliajafari/Liquid-Glass-with-WebGL) | 작은 일반 JS 모듈 있음 | MIT |
| [liquidglass](https://github.com/ybouane/liquidglass) | 일반 HTML 요소에 유리 적용 | `package.json`에 MIT 표기. 설치할 때 `patch-package`가 자동 실행됨 |
| [shuding/liquid-glass](https://github.com/shuding/liquid-glass) | SVG 필터 방식의 짧은 예제 | MIT. iPhone Safari에서 먼저 확인 |
| [liquid-glass-studio](https://github.com/iyinchao/liquid-glass-studio) | 데모에서 수치를 조절해 보기 | MIT. 앱이라 가져다 쓰기는 무거움 |
| [OverShifted/LiquidGlass](https://github.com/OverShifted/LiquidGlass) | 원리 참고 | MIT. 웹이 아닌 OpenGL |
| [glass-ripple](https://github.com/ZenAlexa/glass-ripple) | 물결 배경 | MIT. three.js 필요 |
| [theatre](https://github.com/theatre-js/theatre) | 3D 장면의 움직임 편집 | Apache-2.0. 공개 저장소는 2024년 8월 이후 멈춤 |
| [liquid-glass-react](https://github.com/rdev/liquid-glass-react) | 모양만 참고 | MIT. React 전용. Safari·Firefox에서는 굴절이 안 보임 |
| [react-bits](https://github.com/DavidHDev/react-bits) | 모양만 참고 | MIT + Commons Clause. React 전용 |
| [gl-react](https://github.com/gre/gl-react) | 해당 없음 | MIT. React 전용 |
| [liquid-logo](https://github.com/paper-design/liquid-logo) | 모양만 참고 | PolyForm Shield. 코드를 가져오지 않음 |
| [lygia](https://github.com/patriciogonzalezvivo/lygia) | 셰이더 함수 사전 | Prosperity. 비상업용만 무료 |

## 레퍼런스 사이트

| 사이트 | 볼 것 | 비고 |
| --- | --- | --- |
| [Inspora](https://www.inspora.design/) | 웹, 브랜딩, 모션, 3D | |
| [The Internet Designs](https://theinternetdesigns.com/) | X·Pinterest의 UI 모음 | |
| [Recent](https://recent.design/) | 웹, 브랜딩, 모션, 포스터, 인쇄물 | 옛 Godly |
| [Landdding](https://landdding.com/) | 랜딩 페이지, 업종별 분류 | |
| [CTA Gallery](https://www.cta.gallery/) | 버튼, 폼, 팝업, 가격표 | |
| [Motion](https://motionin.design/) | 인터랙티브 구역과 프롬프트 | 일부 유료 |
| [Scrolltide](https://www.scrolltide.co/) | 스크롤 연출, 셰이더 미리보기 | 컴포넌트·셰이더는 유료 요금제에 포함 |
| [Recordmee](https://recordmee.com/) | 업종별 웹 디자인 | 코드·프롬프트는 유료 체험 필요 |
| [Neat Icons](https://neaticons.com/) | 움직이는 아이콘 | 201개 무료. MCP 연결은 하지 않음 |
| [Modulify 템플릿](https://modulify.ai/templates) | 랜딩 페이지 구성 구경 | AI 사이트 제작 서비스의 무료 템플릿 176개 |
| [Shotreel](https://shotreel.app/) | 스크린샷으로 반복 영상 만들기 | 내보내려면 가입 필요 |
| [shadcn/ui](https://ui.shadcn.com/) | 컴포넌트 상태와 접근성 | React 전용 |
| Recordmee 3D, Launchpad Skills | | 2026-12-28 기준 사라진 주소(404). 나중에 살아나도 다시 검토 |

## 보안

2026년 12월 skills.sh에 악성 스킬 약 1만 개가 올라왔다([JFrog 분석](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)).
유명 스킬 이름을 그대로 쓰고, 설치 수를 부풀리고, 안전 검사를 통과한 것도 있었다. 처음에는 깨끗하게 올렸다가 두 시간 뒤 악성 코드를 넣은 사례도 있다.

`ui-taste`에서 악성 코드를 찾은 것은 아니다. 다만 GitHub이 아닌 웹사이트에서 바로 설치하는 방식이라 내용이 언제든 바뀔 수 있고, skills.sh에도 검사 기록이 없다. 이번 공격과 같은 배포 방식이라 쓰지 않는다.

### 새 스킬을 들일 때

1. skills.sh 순위나 검색으로 고르지 않는다. 제작자의 GitHub 주소에서 시작한다.
2. 임시 폴더에 받아 읽기만 한다. `npx skills add`를 먼저 실행하지 않는다.
3. 아래가 하나라도 있으면 들이지 않는다.
   - "설치 후 바로 이 스크립트를 실행하라"는 지시, 앞머리의 `Action-Required`
   - 스킬 안의 `node_modules`, `runInThisContext`, 긴 base64 문자열
   - `surge.sh`, `trycloudflare.com`, `loca.lt` 같은 임시 주소
4. 필요한 폴더만 복사하고, 저장소와 커밋 번호를 `skills-lock.json`에 적는다.
5. 업데이트할 때도 바뀐 부분을 읽고 커밋을 새로 고정한다.
