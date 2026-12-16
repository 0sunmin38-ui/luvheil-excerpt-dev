---
name: publish-hub
description: 허브(hub-prototype) CMS 로 주인이 고친 글·사진·데이터를 검사하고 커밋해 공개 사이트에 올린다. "올려줘", "배포", "반영", "publish" 요청 시 사용.
---

# 허브 올리기 (올려줘)

주인은 `./serve.sh` 로 서버를 켜고 `http://127.0.0.1:8765/cms/admin.html` 에서 글과 사진을 고친다. 고친 내용은 `hub-prototype/data/`, `hub-prototype/media/` 파일로 저장된다. 이 스킬은 그 변경을 검사하고 커밋·push 해서 공개 사이트에 반영한다.

## 원칙

- 주인이 쓴 글은 절대 고치지 않는다. 이상한 서식 · 오타는 주인에게 보고만 한다.
- push 는 주인이 "응/좋아" 하고 확인한 뒤에만 한다.
- `cms/drafts/` 의 초안도 같이 커밋한다. 주인이 쓰던 작업물이라 git 에 백업해 둔다. 초안은 공개 폴더(`hub-prototype`) 밖이라 Cloudflare 가 서빙하지 않는다.
- `hub-prototype` 안에 `drafts` 폴더가 생기면 검사가 실패한다. 초안은 늘 `cms/drafts/` 에 둔다.
- **주인 콘텐츠는 손대지 않는다.** 검토·커밋 단계(review · commit 스킬 포함)에서 `hub-prototype/data/`, `hub-prototype/media/`, `cms/drafts/` 아래 파일은 고치지도, 지우지도, 되돌리지도 않는다. 문제는 보고만 한다.
- **저장소 공개 여부를 주인에게 알린다.** 초안도 백업으로 커밋되므로, GitHub 저장소가 공개(public)면 초안을 누구나 읽을 수 있다. `gh repo view --json visibility -q .visibility` 로 확인해서 PUBLIC 이면 push 전에 반드시 말한다.

## 절차

모든 명령은 저장소 루트에서 실행한다.

1. `git status` 로 바뀐 파일을 확인한다. 바뀐 게 없으면 "올릴 게 없어요" 하고 끝낸다.
2. `python3 cms/check.py` 를 돌린다.
   - 종료 코드 1 이면 출력된 `파일: 문제` 줄을 그대로 주인에게 전하고 **멈춘다.** 커밋하지 않는다.
   - `경고 · ` 줄(쓰지 않는 사진 등)은 실패가 아니다. 주인에게 알리기만 한다.
3. 바뀐 글(`data/posts/**`)은 내용을 훑어 검수한다. 서식 기호가 어색한 곳, 눈에 띄는 오타를 찾으면 어느 글 몇 번째 줄인지 주인에게 보고만 한다. 직접 고치지 않는다.
4. 변경 코드 검토는 review 스킬, 커밋은 commit 스킬 절차를 따른다. 단 위 "주인 콘텐츠는 손대지 않는다" 가 그 스킬들보다 먼저다.
5. 커밋 직전에:
   - `git branch --show-current` 가 `hub-tools-integration` 인지 확인한다. 아니면 멈추고 주인에게 묻는다.
   - `python3 cms/check.py` 를 **한 번 더** 돌린다. 종료 코드 1 이면 커밋하지 않고 2번처럼 보고한다.
   - 명시적으로 스테이징한다: `git add hub-prototype cms/drafts` 와, 바뀐 코드 경로가 있으면 그 경로만 이름으로 더한다. `git add -A` · `git add .` 는 쓰지 않는다. 저장소 루트에 흩어진 이미지 파일(`*.jpg` 등)은 절대 담지 않는다.
   - `git diff --cached --stat` 으로 담긴 파일만 들어갔는지 확인한다.
6. push 하기 전에 무엇을 올리는지 요약하고(저장소가 공개면 그 사실도) 주인에게 확인받는다. 주인이 "응/좋아" 하고 답한 뒤에만 push 한다. 답이 없거나 애매하면 push 하지 않는다.
7. Cloudflare 연결 뒤에는 배포가 끝났는지 사이트에서 확인하고 결과를 알린다. (아직 연결 전이면 이 단계는 건너뛴다.)
