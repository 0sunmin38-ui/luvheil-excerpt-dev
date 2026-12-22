# 허브 (hub-tools-integration 브랜치)

페어(커플 캐릭터)별 메모·사진을 모아 보는 허브와, 그 안에서 쓰는 도구들의 프로토타입.
채팅 발췌기 앱은 `main` 브랜치에 따로 있다. 이 브랜치는 허브 작업만 한다.

## 실행

```bash
python3 -m http.server 8080 --directory hub-prototype
# http://localhost:8080/
```

## 구조

| 경로 | 설명 |
| --- | --- |
| `hub-prototype/index.html` | 허브 화면 (홈 클로버 · 페어 화면 · 창 · 독) |
| `hub-prototype/ds/` | 디자인 시스템. `hub-page.css` = 허브 화면 CSS, `hub.css` = 도구 공용, `hub-mobile.css` · `hub-mobile.js` = 휴대폰 화면(820px 이하), `index.html` = 카탈로그 |
| `hub-prototype/tools/` | 도구 복제본: 프로필 메이커 · 패스 메이커 · 사진 발췌. 허브 메뉴는 바깥 사이트로 연결한다 — 채팅 발췌기 unreadmessage.pages.dev · MO1 발췌기 motivo1-excerpt.pages.dev · MO1 패스 메이커 motivo1-pass-maker.pages.dev · NAI 프롬 공유 노션 페이지 |
| `hub-prototype/assets/` | 페어 그림 |
| `hub-prototype/clover-scene.html` · `phone-mockup.html` | 홈 클로버 장면 · 폰 목업(캐러셀, 지금은 꺼 둠) |
| `hub-prototype/glass-objects/` | 유리 오브젝트 실험 |
| `tests/profile-maker/` | 프로필 메이커 테스트 |
| `docs/superpowers/` | 설계·계획 문서 |
| `docs/refs/hub-ui/` | 화면 레퍼런스 그림 |

## 브랜치 규칙

- `main`(채팅 발췌기)과 이 브랜치는 따로 간다. 서로 합치지 않는다.
  - 이 브랜치에는 발췌기 파일이 없어서, `main`을 합치면 충돌이 나거나 발췌기가 다시 들어온다.
  - 이 브랜치를 `main`에 합치면 발췌기가 지워진다.
