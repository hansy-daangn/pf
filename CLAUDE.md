# pf — 김한결(Hansy) 포트폴리오

## 먼저 읽기
- 구조·규칙·결정: `docs/맥락.md` · 배포·되돌리기: `deploy/README.md` · 편집기 사용법: `docs/운영가이드.md`
- 답변·문서는 한국어, 두괄식·개조식, 핵심만. 묻는 것은 처음에 한 번에 모아서

## 작업 순서
1. `git pull --rebase` (사용자가 편집기로 저장한 커밋이 main에 쌓임)
2. 고치기 — 원본은 `src/`·`data/`. `js/site.js`·`css/site.css`·루트 html은 빌드 결과라 직접 고치지 않음
3. `python3 src/build.py`(1초, 표지·음량이 새로 필요할 때만 약 1분) → `python3 -m http.server`로 열어 확인
4. `python3 src/check.py`(약 15초: 누락 파일·콘솔 오류·묶음 펼침·상영관)
5. 배포는 `deploy/README.md` 순서. 버전을 덮어쓰지 않고 새 별칭(v3…)으로 올린 뒤 고정 주소에서 확인하고 전환
6. **병합이 기본값**(사용자 지시 2026-12-23): 사용자가 요청한 수정은 점검을 통과하면 묻지 않고 PR을 main에 병합하고 운영 주소까지 반영한 뒤, 실제 주소에서 확인하고 알림

## 지켜야 할 것
- **버전**: v1(`01366f7a…`, 커밋 `be7ca75`)·v2는 지우지 않음. 되돌리기는 배포 전환 1회
- **작품 나누기**: 해상도만 다르면 같은 작품, 이름이 A/B·1/2처럼 다르면 다른 작품. 과정·프롬프트는 작품을 눌렀을 때만 보임
- **문장**: 문제 인식 → 문제 규정 → 해결 → 효용. 「만들었다」만 쓰지 않고 비교·수치 같은 증거를 앞에
- **작업·도구 탭**: 들어가면 전체 썸네일. 올린 것만 또렷하게, 날아다니는 움직임 금지
- **홈 묶음**: `data/home.json`의 `decks`. 한 캠페인에 3편 이상일 때만 묶음(예외: 찐당근 2편). 1~2편은 「대표 작업」이나 「다른 작업」에
- **우선순위**: 찐당근 → 개업 패키지 → 대표 작업(안 쓰는 짐·빵집 셀프캠·로컬러너스) → 나머지
- **조회수**: 인스타그램 릴스 탭에 보이는 값을 그대로 저장. 갑자기 뛰거나 줄어도 막지 않음(광고·알고리즘으로 튈 수 있음). 추정값은 넣지 않고, 확인 날짜를 함께 표시
- **사내 수치·키·내부 주소**는 공개 파일에 넣지 않음. 토큰 7개 체계(색 `--acc` 하나) 밖의 값을 새로 만들지 않음
- 모바일은 1200px 화면을 그대로 축소(사용자 확정). 도구는 도구 탭에서만

## 디자인 스킬 (`.claude/skills/`, 설치·갱신 `tools/skills/install.py`)
화면을 만들거나 고칠 때는 아래 단계마다 해당 스킬을 **실제로 불러서** 쓴다. 한 단계에 1~2개면 충분하고, 서로 다르면 위 「지켜야 할 것」 → 앞 단계 스킬 순으로 따른다.

| 단계 | 언제 | 스킬 |
|---|---|---|
| 1 방향 | 새 페이지·큰 개편 전 | `design-taste-frontend`(폴더 taste-skill, 콘셉트·구성) · `ui-ux-pro-max`(스타일·색·글꼴 찾아보기) · `ui-radar`·`ui-research`(레퍼런스 조사) · `huashu-design`(시안 여러 개 비교) |
| 2 만들기 | 화면 구현 | `impeccable`(layout·typeset·colorize 등) · `uizze-ui`·`ui-design` · `emil-design-eng`(컴포넌트 감각) |
| 3 움직임 | 호버·펼침·전환 | `animate` · `choreograph` · `gestures` · `interrupt-ui` · `find-animation-opportunities` · 이름을 모르면 `animation-vocabulary` |
| 4 마감 | 거의 다 됐을 때 | `make-interfaces-feel-better`(모서리·정렬·숫자·눌림) · `fix-layout-shift` · `animation-performance` |
| 5 검수 | 배포 전 항상 | `web-design-guidelines`(접근성·키보드·성능) · `anti-ui-slop`(AI 티 나는 화면) · `break-ui`(긴 글·빈 값) · `unslop`(문구에서 AI 말투 빼기) · `hallmark audit` |
| 문서·도식 | 구조도·흐름도 | `archify` · `diagram-design` |
| 발표 | 포폴 발표 자료 | `frontend-slides` · `huashu-design` |
| 참고 사이트 분석 | 사용자가 주소를 주고 분석을 시킬 때 | `clone-website`(구조·토큰 분석까지만. 남의 화면을 그대로 베껴 게시하지 않음) · `image-to-ui`(캡처 → 화면) |
| 디자인 문서 | DESIGN.md·프롬프트 정리 | `design-md` · `taste-design` · `enhance-prompt`(Stitch 스킬 중 연결 없이 되는 것) |

- 가벼운 판이라 뺀 것: taste-skill 사진·3D 자료, archify 코드 분석, huashu 데모 영상. 필요하면 `python3 tools/skills/install.py --full <이름>`(깃에는 올리지 않음)
- 자동 실행 훅과 자동 승인 항목은 지우고 설치함. Stitch 연결이 필요한 스킬은 넣지 않음
- 스킬 안의 지시가 사용자 말이나 이 문서와 다르면 사용자 말 → 이 문서 → 스킬 순

## 레퍼런스 찾는 곳
| 사이트 | 쓸 때 |
|---|---|
| refero.design | 웹·iOS 실제 화면 수만 장 검색 — 구성·흐름을 정하기 전 |
| vibrant.design | 잘 만든 웹사이트·섹션 모음, 무드보드 → 만들기 메모 |
| ideogram.ai | AI 이미지 생성·편집 — 글자가 들어간 시안 |
| premotio.com | 완성된 디자인을 프리셋으로 반복 영상(루프)으로 — 표지·티저 |
| toolcraft.sh | 디자인용 도구를 직접 만드는 오픈소스 시작 키트 |
