# 템플릿 배경 / 사진 모달 구현 계획

> 대체된 계획: 테마 편집 패널에 버튼을 추가했던 초기 접근이다. 사용자 정정에 따라 버튼을 제거하고 [캔버스 퀵 수정 계획](2026-12-09-canvas-background-quick-edit.md)으로 바꿨다.

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 테마 편집의 `배경 / 사진`에서 별도 모달을 열어 기존 배경 이미지 값을 편집한다.

**Architecture:** 기존 `openBgImageModal`의 편집 컨트롤과 취소 복원을 공용으로 사용하되, 새 진입점은 별도 제목과 식별자를 가진 모달 인스턴스를 연다. 새 진입점에서 사진을 확정하면 같은 테마 초안의 `bgImage`, 위치·확대 등 기존 값을 저장하고 배경 방식을 이미지로 맞춘다. 기존 이미지 탭의 버튼과 호출 계약은 유지한다.

**Tech Stack:** `index.html`의 HTML/CSS/JavaScript, `agent-browser` 브라우저 검사.

**Spec:** [완료 기록](../../변경사항-히스토리.md)의 「2026-12-09 · 템플릿 배경 / 사진 모달」.

## 범위와 판단

- 현재 UI에는 별도의 `템플릿` 화면 문자열이 없으므로 테마 편집의 `배경` 섹션을 요청한 위치로 해석한다.
- 새 버튼은 색·이미지·HTML 중 어느 배경 방식에서도 접근할 수 있다.
- 새 모달은 기존 배경 이미지 모달과 같은 사진 선택·비율·확대·위치·회전·흐림·덮기 컨트롤을 제공한다.
- 취소는 이미지와 모든 조절값, 배경 방식을 열기 전 상태로 되돌린다. 확인은 사진이 있을 때 이미지 방식으로 바꾸고 테마 초안과 캔버스를 갱신한다.
- 기존 이미지 탭의 `이미지 선택/변경` 버튼과 기존 모달의 동작은 바꾸지 않는다.

## Review Focus

- 색·HTML 배경에서도 새 버튼을 찾고 새 모달을 열 수 있다.
- 새 모달에서 이미지와 확대값을 바꾼 뒤 취소하면 원래 테마 값과 캔버스가 남는다.
- 확인 후 기존 이미지 탭에서 같은 이미지와 확대값이 보인다.
- 기존 버튼은 원래 제목의 모달을 열고 기존 동작을 유지한다.
- 모바일 편집 시트와 데스크톱 패널에서 버튼·모달을 사용할 수 있다.

---

### Task 1: 별도 배경 / 사진 진입점과 공유 편집 값

**Files:** Modify `index.html`; Create `tests/template-background-photo-modal-regression.js`; Update `변경사항.md` after verification.

**Interfaces:** `openBgImageModal(cur, onDone, theme, options)`의 `options`는 선택 사항이며 기존 호출은 같은 제목·동작을 유지한다. 새 진입점은 `openTemplateBackgroundPhotoModal(theme)`를 호출한다.

- [x] **Step 1: 실패하는 브라우저 테스트 작성.** 색 배경 테마 편집에서 `배경 / 사진` 버튼을 눌러 별도 모달을 열고, 취소 복원과 확인 후 이미지 방식·값 공유를 검사한다. 기존 이미지 탭 모달 제목도 확인한다.
- [x] **Step 2: 테스트 실행.** 새 버튼을 찾지 못해 실패했다.
- [x] **Step 3: 최소 구현.** 새 버튼과 별도 모달 호출을 연결하고 기존 모달 컨트롤을 재사용했다.
- [x] **Step 4: 회귀 검증.** 새 테스트와 배경 글자색·HTML 배경 저장 검사는 통과했다. 데스크톱·모바일에서 새 모달을 열었다. `theme-image-regression.js`는 서명과 좌측 이미지 검사에서 실패했으며 변경 전 `HEAD`에서도 동일하게 실패한다.
- [x] **Step 5: 문서 반영.** 활성 요구사항을 완료 기록으로 옮기고 `git diff --check`를 실행했다.
