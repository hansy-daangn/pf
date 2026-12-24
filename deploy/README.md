# 배포 · 버전 · 되돌리기

## 결론
- **운영 주소**: https://pf.hansy-dawn.workers.dev/ (Cloudflare Worker `pf` + 정적 자산)
- **버전은 덮어쓰지 않음**: 올릴 때마다 새 버전이 쌓이고, 어느 버전을 보여 줄지만 고른다. 되돌리기 = 고르기 1회(파일 재업로드 없음, 비용 0)
- **데이터 편집(/edit·/design·/upload)은 배포가 필요 없음**: GitHub main에 저장되면 워커가 약 1분 안에 그대로 읽어 간다. 코드·페이지 모양을 바꿨을 때만 새 버전을 올린다

## 버전 목록
| 버전 | 내용 | 고정 주소(항상 그 버전) | version_id | 소스 |
|---|---|---|---|---|
| v1 | 피처드 영상 1편씩 + 재생목록 줄. 데이터까지 얼려 둠 | https://v1-pf.hansy-dawn.workers.dev/ | `01366f7a-1999-468b-8251-6f5308f5c0e0` | 커밋 `be7ca75` |
| v2 | 캠페인 묶음(겹친 카드) 홈 | https://v2-pf.hansy-dawn.workers.dev/ | `180160aa-249d-4bc6-80a1-a9d7350063e5` | 커밋 `10e857b` |
| v2.1 | 고른 카드 기준으로 겹 순서, 조회수 1만 이상 표시 | https://v2-1-pf.hansy-dawn.workers.dev/ | `877ed5ff-5512-4626-b80f-c7f558dead2a` | 커밋 `8c9baaf` |
| v2.2 | 개업 인터뷰 좋아요·댓글·공유, EP5 목록 추가 | https://v2-2-pf.hansy-dawn.workers.dev/ | `d74c87a3-7c92-4d5f-982a-db64a6c0850f` | 커밋 `97b27f9` |
| v2.3 | EP5 영상 추가, 묶음에서 손을 뗄 때 깜빡임 수정 | https://v2-3-pf.hansy-dawn.workers.dev/ | `875c9b62-efcc-4fd6-b110-c782bdc0034b` | 커밋 `6c8f5b4` |
| v3 | 작업·도구 탭을 넘겨 보는 채널로, 홈에 빵집 3D 비교와 성과 | https://v3-pf.hansy-dawn.workers.dev/ | `31d1be48-fa0c-458b-9732-bd7475a0c930` | 커밋 `ceda4e6` |
| v4 | 작업·도구 탭 전체 썸네일, 작품 재구성, 문제→해결→결과, 도구 6종, 생성 프롬프트 | https://v4-pf.hansy-dawn.workers.dev/ | `8716ab76-eb2c-4d76-b64a-a460d438b62a` | 커밋 `7b26247` |
| v5 | 홈 첫 화면·겹침 카드 통일, 쉬운 글, 맡은 일 먼저, 고르기 화면 | https://v5-pf.hansy-dawn.workers.dev/ | `5acedefd-c3f0-42f4-ba9e-b3ab3e7ce854` | 커밋 `3496a2a` |
| **v6** (운영 중) | 탭 3개, 역량별 대표작, 16:9 통일, 내가 만든 작품만, 이미지 모두 | https://v6-pf.hansy-dawn.workers.dev/ | `682f174b-6836-459b-8ba9-a42f3899943e` | 이 저장소 main |

- 저장소의 `v1/` 폴더는 이보다 더 옛날(2026-09) 사이트 보존본 — 위 표의 v1과 다름

## 되돌리기
- **직접**: Cloudflare 대시보드 → Workers → `pf` → Deployments → 원하는 버전 → Rollback
- **Claude에게**: "포폴 v1로 되돌려" → 아래 한 번이면 끝
```js
// Cloudflare MCP execute — version_id 만 바꾸면 됨
async () => (await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/workers/scripts/pf/deployments`,
  body: { strategy: 'percentage', versions: [{ version_id: '01366f7a-1999-468b-8251-6f5308f5c0e0', percentage: 100 }], annotations: { 'workers/message': 'v1로 되돌림' } } })).result.id
```

## 새 버전 올리기 (Claude용)
0. `python3 src/build.py && python3 src/check.py`
1. `python3 deploy/pack.py . <임시 폴더>` → 올릴 목록 + 큰 영상 조각(4MB씩)
2. 파일은 업로드 세션 JWT가 있어야 올라가는데 컨테이너에는 토큰이 없다 → `deploy/relay.js`를 임시 Worker로 띄우고(KV 바인딩 `KV`, `KEYHASH` = 무작위 비밀의 SHA-256) 목록·JWT만 KV로 주고받는다. 끝나면 임시 Worker·KV를 지운다
3. `deploy/upload.py put <폴더> <run>` → MCP: `POST /workers/scripts/pf/assets-upload-session` (body `{manifest}`) → 결과를 KV `<run>/session`에 `{account, jwt, buckets}`로 저장 → `deploy/upload.py assets <폴더> <run>` → 완료 JWT가 KV `<run>/done`
4. MCP: `POST /workers/scripts/pf/versions` (multipart: `metadata` + `worker.js` + `meta.js`)
   - `assets.config` = `{html_handling:'none', not_found_handling:'none', run_worker_first:true}`
   - 바인딩: `ASSETS` · `LIVE`=`https://raw.githubusercontent.com/hansy-daangn/pf/main` · `LIVE_KEY`=`skills`(v5는 `list`, v4는 `gal`, v3은 `ch`, v2.x는 `decks`)
   - `annotations`: `workers/alias`=`v3-1`처럼(고정 주소가 됨) · `workers/tag` · `workers/message`
5. 고정 주소에서 확인 → 위 「되돌리기」 코드로 새 version_id를 100%로
6. 위 버전 표에 한 줄 추가
- 완료 JWT는 1회용 — 버전을 하나 더 만들려면 업로드 세션을 다시 열기(이미 올라간 파일은 건너뜀)
- 묶어 둘 것: 새 버전에서 `home.json` 모양이 바뀌면 `LIVE_KEY`를 그 버전만의 키로 바꿔 옛 데이터가 섞이지 않게 함

## 옛 주소(GitHub Pages)
- main에 푸시되면 `deploy/redirect.py`가 만든 넘김 페이지만 게시 → `hansy-daangn.github.io/pf/…`가 경로·`?w=`·`#k=`까지 유지한 채 새 주소로 이동
- 옛 주소로 되돌리려면 `.github/workflows/deploy.yml`을 커밋 `be7ca75`의 내용으로 복구
