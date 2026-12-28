# 작업 규칙

## 디자인 스킬 고르기

요청에 맞는 스킬 하나를 주 스킬로 쓴다. 사용자가 스킬 이름을 말하면 그 스킬을 따른다.

| 상황 | 스킬 |
| --- | --- |
| 기본. 허브 화면, 개인 작업, 개성 있는 디자인, 기존 화면 다듬기·점검 | `impeccable` |
| 회사·제품·가게 홈페이지나 랜딩 페이지를 새로 만들 때 | `design-taste-frontend` |
| 애니메이션, 눌림·호버 같은 움직임과 디테일 | `emil-design-eng` |
| 업무용 대시보드·표·입력 폼을 새로 만들 때 (허브 화면은 제외) | `no-slop-ui` |

- `impeccable`이나 `design-taste-frontend`로 만든 화면의 움직임을 다듬을 때는 `emil-design-eng`를 이어서 쓴다.
- 아래는 주 스킬에 더해 필요할 때만 쓰는 보조 스킬이다.
  - 움직임: `choreograph`(여러 요소가 함께 움직임), `gestures`(끌기·넘기기), `improve-animations`(이미 있는 움직임 점검), `animation-vocabulary`(효과 이름 찾기)
  - 화면: `apple-design`(유리 재질·스프링), `mobile-native`(휴대폰 화면), `break-ui`(긴 글·빈 데이터로 깨 보기)
  - 준비: `ui-research`(좋은 사례 조사), `/prototype`(시안 여러 개 비교, 사용자가 직접 부를 때만)
  - `ui-ux-pro-max`는 색·글꼴 조합·접근성·프레임워크별 규칙을 찾는 자료로만 쓴다. 디자인 방향은 주 스킬이 정한다.
- `frontend-design`은 쓰지 않는다. 개인 폴더에 설치돼 있어도 `impeccable`을 쓴다.
- 허브 화면은 스킬의 취향보다 기존 디자인 시스템(`hub-prototype/ds/`)을 먼저 따른다.
- 참고할 사이트와 셰이더 저장소는 `docs/refs/design-sources.md`에서 찾는다.

## 외부 스킬 들이기

- `npx skills add`나 skills.sh 검색으로 바로 설치하지 않는다. `docs/refs/design-sources.md`의 "새 스킬을 들일 때" 순서를 따른다.
