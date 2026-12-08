#!/usr/bin/env python3
"""naver/index.html 생성 — python3 src/naver.py
NAVER 「AI 콘텐츠 제작 및 기획 (계약)」 공고(annoId 30005770)에 맞춰 추린 페이지.
- 글은 이 파일 안에, 영상 경로·크기는 data/works.json에서 읽는다(사실은 works.json story와 같게 유지).
- 홈·작업 탭에는 노출하지 않는다(검색 제외). 주소: /pf/naver/  (naver.html → naver/ 로 넘김)
"""
import json, pathlib, html
REPO = pathlib.Path(__file__).resolve().parent.parent
W = {w['id']: w for w in json.load(open(REPO / 'data' / 'works.json', encoding='utf-8'))}
P = '../'
e = html.escape


def vid(wid, n=0, small=True):
    v = W[wid]['media']['videos'][n]
    src = (v.get('sd') if small else None) or v['hd']
    return (src if src.startswith('http') else P + src), v['w'], v['h']


def poster(wid):
    p = W[wid]['media'].get('poster')
    return P + p if p else ''


def video_tag(wid, n=0, small=True, cls='', eager=False):
    src, w, h = vid(wid, n, small)
    return (f'<video class="v {cls}" data-auto muted loop playsinline preload="{"auto" if eager else "none"}" '
            f'poster="{poster(wid)}" width="{w}" height="{h}" src="{src}" aria-label="{e(W[wid]["title"])}"></video>')


def chips(items):
    return '<div class="chips">' + ''.join(f'<span class="chip">{e(t)}</span>' for t in items) + '</div>'


def stats(items):
    return '<dl class="stats">' + ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in items) + '</dl>'


def link(href, text, ext=False):
    return f'<a class="lk" href="{href}"{" target=_blank rel=noopener" if ext else ""}>{e(text)}</a>'


def notes(rows):
    return '<div class="notes">' + ''.join(f'<p><b>{e(a)}</b>{e(b)}</p>' for a, b in rows) + '</div>'


# ---------------------------------------------------------------- 맞춰 보기
FIT = [
    ('담당 업무', [
        ('최신 이미지·영상 생성 AI로 콘텐츠 제작',
         '촬영 없이 AI 생성만으로 만든 16초 티저, 13장면 내내 같은 사람·같은 가게가 유지되는 29초 셀프캠 광고 등 5작품. 모두 온드 게시나 광고 집행까지 갔습니다.',
         [('#w-teaser', '로컬러너스 티저'), ('#w-bakery', '빵집 셀프캠'), ('#w-bizjul', '사장님 프로모션'), ('#w-closet', '옷장 정리'), ('#w-boost', '런꾸 릴스')]),
        ('AI 콘텐츠 템플릿 기획·운영, 프롬프트 설계',
         '축만 고르면 원칙이 빠짐없이 들어간 프롬프트가 조립되고 15항목을 자동 검사하는 프롬프트 스튜디오, 캐릭터 프리셋 36종·워크플로 84개를 담은 사내 생성 서비스를 만들어 운영했습니다.',
         [('#t-runner', '프롬프트 스튜디오'), ('#t-kf', 'KarrotField'), ('#t-aipp', '피규어 양산 체계')]),
        ('목적·타깃에 맞는 기획안, 아이디어 구체화',
         '처음 광고해 보는 사장님이 ‘나도 해볼까’ 하게 만드는 로우한 폰 영상 톤으로 기획안을 쓰고 7일 뒤 최종본을 냈습니다. 빵집 광고는 블로그 2,704개에서 1인 빵집 업무 33선을 뽑아 장면을 짰습니다.',
         [('#w-bizjul', '사장님 프로모션'), ('#w-bakery', '빵집 셀프캠')]),
        ('AI 콘텐츠·툴 동향 조사, 신규 모델 선행 테스트',
         '새 모델·새 방식은 먼저 써 보고 숫자로 비교합니다. 영상→영상과 이미지→영상을 생성 94개로 비교했고, 결과는 워크플로우 문서로 팀에 공유했습니다.',
         [('#tests', '비교 기록 6건')]),
    ]),
    ('자격 요건', [
        ('기획부터 완성까지 대규모 영상 프로젝트 전체 파이프라인',
         '사장님 인터뷰 시리즈에서 촬영 준비·촬영·편집·색보정·자막·음악·썸네일까지 영상을 메인으로 맡았습니다. 3일·5개 매장·카메라 2~3대·클립 360여 개. 기획·섭외는 캠페인 팀이 했습니다.',
         [('#series', '장사, 처음엔 다 그래')]),
        ('After Effects · Premiere Pro 등 후반 작업 툴',
         'After Effects 익스프레션 템플릿 하나로 시즌 4종을 냈고, Cinema 4D·Redshift 3D 광고를 만들었습니다. 편집안을 프리미어 타임라인에 바로 넣는 패널도 직접 만들어 씁니다.',
         [('#post', '모션 · 3D · 후반')]),
        ('직접 기획하고 결과물로 구현',
         '아래 AI 영상 5작품은 기획·생성·편집을 혼자 했습니다. 함께한 사람과 범위는 작품마다 적었습니다.',
         [('#ai', 'AI 영상 5작품')]),
    ]),
    ('우대 사항', [
        ('상업 프로덕션 규모 프로젝트',
         '박보검 출연 캠페인 촬영본으로 사장님향 숏폼 3편을 편집했고, TWICE 나연 생일파티 캠페인은 아티스트 측 검수 조건에서 릴스 편집·모션을 맡았습니다. 멀티캠 인터뷰 시리즈는 촬영부터 후반까지 했습니다.',
         [(P + 'works.html?w=sf_bogum', '카페 사장님 숏폼'), (P + 'works.html?w=nayeon-campaign', '나연 생일파티 모임')]),
        ('커머스 · 브랜디드 콘텐츠',
         '2025년 7월부터 당근 중고거래·바로구매·알바·사장님 광고 소재를 구글·몰로코·메타용으로 만들고 있습니다. 브랜디드는 로컬러너스 캠페인과 인터뷰 시리즈.',
         [(P + 'works.html', '작업 전체')]),
        ('ComfyUI 워크플로우',
         '피규어 양산 프로젝트에서 ComfyUI로 로컬 생성을 돌려 생성 → 채점 → 검증 순환을 시도했고, 논문에서는 Stable Diffusion 워크플로우(ControlNet·IP-Adapter·인페인트)를 노드·파라미터를 바꿔 가며 반복 수정했습니다.',
         [('#t-aipp', '피규어 양산 체계'), (P + 'works.html?w=fusion_paper', '논문')]),
        ('다양한 AI 이미지·영상 생성 플랫폼',
         'Higgsfield 안의 Seedream·Soul·Nano Banana·GPT Image·Kling·Seedance·Genjutsu, Midjourney, Veo3, Stable Diffusion, Suno·Udio를 작업에 썼습니다.',
         [('#stack', '쓰는 도구')]),
    ]),
]

# ---------------------------------------------------------------- AI 영상
AI_MAIN = [
    dict(id='w-teaser', wid='local-runners-teaser', title='로컬러너스 티징 필름',
         meta='AI 생성 티저 · 16초 · 2026년 9월 · 1인 제작',
         lead='당근모임 러닝 캠페인 티저. 촬영 없이 AI 이미지·영상 생성만으로 실사 톤을 냈습니다. 당근 온드에 게시됐고 메타 소액광고 소재로도 쓰였습니다.',
         stats=[('10일', '방향 회의부터 완성까지'), ('25라운드', '러너 스틸 톤 실험'), ('94개', 'AI 영상 생성'), ('19% vs 5%', '좋아요 비율 · 영상→영상 vs 이미지→영상')],
         notes=[('막힌 곳', '이미지 1장으로 만든 영상은 여러 명이 같은 박자로 달리거나 슬로모션이 걸렸습니다.'),
                ('푼 방법', '레퍼런스 영상 + 캐릭터 1장 + 장소 사진을 넣는 영상→영상 생성으로 바꿨습니다. 걸음과 카메라 흔들림은 원본이 정합니다. 신발끈 묶기 같은 동작은 직접 폰으로 찍어 원본으로 썼습니다.'),
                ('남긴 것', '‘움직임은 말로 시키지 말고 영상으로 보여 준다’를 워크플로·프롬프트 템플릿 문서로 정리했습니다.')],
         tools=['Genjutsu 영상→영상', 'Seedream · Soul', 'Seedance 2.5 · Kling 3.0', 'GPT Image 2 · Nano Banana 2', 'Midjourney', 'Premiere Pro', 'Suno · Udio']),
    dict(id='w-bakery', wid='bakery-vlog', title='빵집 사장님 AI 셀프캠 브이로그',
         meta='AI 생성 광고 · 29초 · 3규격 · 2026년 10~11월 · 1인 제작',
         lead='1인 빵집 사장님이 폰을 세워 두고 찍은 듯한 셀프캠 광고. 실제 사장님 사연은 그대로 두고 사장님과 가게를 AI로 만들었습니다. 11월 5일 사장님향 광고 소재로 올라갔습니다.',
         stats=[('13장면', '같은 사람 · 같은 가게 유지'), ('458장', '실제 빵집 사진 레퍼런스'), ('2,704개', '블로그 조사 → 업무 33선'), ('30/30', '프리비즈 구도 재현 · 10컷 × 3시드')],
         notes=[('막힌 곳', '글로만 지시하면 장면마다 가게가 달라지고, 바닥이 꺼지거나 벽이 기울었습니다.'),
                ('푼 방법', '블렌더로 평면도대로 매장을 만들고 폰을 실제로 놓을 자리와 화각을 먼저 잡았습니다. 이 3D 스틸에 같은 화각 공간 사진·실제 소품·동작 사진을 함께 넣어 실사로 칠했습니다. 구도가 벗어난 컷은 자동 검사로 걸러 다시 만들었습니다.'),
                ('남긴 것', '카메라를 놓으면 스틸과 생성 프롬프트가 나오는 3D 구도실, 13장면 영상화 보드, ‘AI로 생성된 가상 인물 포함’ 고지 문구.')],
         tools=['Blender', 'three.js 구도실', 'GPT Image 2.5 · Seedream', 'Seedance 2.5', 'CapCut'],
         extra=[(P + 'demos/bakery-previz/', '3D 구도실 열기'), (P + 'demos/seedance-board-v4/', '영상화 보드 열기')]),
    dict(id='w-bizjul', wid='sf_bizjul', title='7월 사장님 프로모션 — AI + 실사 숏폼',
         meta='AI + 실사 숏폼 광고 · 14초 · 2026년 6월 · 1인 제작',
         lead='처음 광고해 보는 사장님에게 7일 한정 5만 원 광고 쿠폰을 알리는 숏폼. 가게마다 다른 사장님이 봉투를 받는 장면은 AI로 만들고 실사 촬영과 섞었습니다. 광고 소재에 이어 당근 앱 피처드 숏폼으로도 노출됐습니다.',
         stats=[('7일', '기획안부터 최종본까지'), ('9가지', '3×3 바둑판으로 한 번에 본 시안')],
         notes=[('기획', '광고처럼 보이지 않는 로우한 폰 영상 톤. 팀의 성과 좋은 숏폼과 훅·자막·소프트 CTA 구조를 먼저 조사했습니다.'),
                ('생성', 'GPT Image 2로 9가지 시안을 한 장에 뽑고, 고른 시안을 기준 이미지로 다듬어 통일감을 맞췄습니다. Kling 3.0에는 중요한 동작부터 순서대로 적었습니다.'),
                ('마감', '대비는 낮추고 노출은 올려 생성물 같지 않은 색으로. 어색한 움직임은 배속과 움직임 큰 자막으로 가렸습니다.')],
         tools=['GPT Image 2', 'Kling 3.0', '실사 촬영', '편집 · 색보정']),
]
AI_SUB = [
    dict(id='w-closet', wid='ai_closet1', n=1, title='옷장 정리 — AI 캐릭터 + UI 모션',
         meta='중고거래 상시 광고 · 인트로 2종 × 3규격 · 2026년 3~4월 · 1인 제작',
         lead='클레이 질감 AI 캐릭터가 옷장을 정리하는 장면을 이미지→영상 생성으로 만들고, 당근 글쓰기 화면을 UI 모션으로 이어 붙였습니다.',
         notes=[('비교', '시작·끝 장면 지정, 시작 장면 + 캐릭터, 역재생 생성, 짧게 만들어 이어 붙이기 — 4가지 방식을 비교했습니다.'),
                ('규칙', '한 클립엔 한 동작만. 정면·측면·뒷면 이미지로 캐릭터를 등록해 얼굴을 유지했습니다.')],
         tools=['Higgsfield', 'After Effects', 'Figma']),
    dict(id='w-boost', wid='local-runners-boosting', n=0, title='런꾸 템플릿 릴스 — 촬영본을 AI로 변환',
         meta='온드 릴스 · 17초 · 2026년 10월 · 1인 제작',
         lead='직접 찍은 장면의 인물과 배경만 AI로 바꿔 러너 인증 릴스 톤을 냈습니다. 가편 공유부터 게시까지 4일.',
         notes=[('캐스팅', '20대 한국인 캐릭터 시트로 11명을 캐스팅했습니다.'),
                ('구도 유지', '장소를 먼저, 인물을 나중에 바꾸는 2단계로 원래 구도를 지켰습니다.')],
         tools=['Seedream 5.0 lite', 'GPT Image 2', 'Premiere Pro']),
]

# ---------------------------------------------------------------- 템플릿·도구
TOOLS = [
    dict(id='t-runner', shot='runner-prompt-studio', title='러너 프롬프트 스튜디오',
         lead='라운드마다 쌓인 원칙을 규칙 엔진으로 굳혔습니다. 축을 고르면 프롬프트가 조립되고 빠진 원칙을 바로 표시합니다.',
         facts=['엔진 3 · 기법 28 · 장소 11', '원칙 15항목 자동 검사', '카메라 높이·앵글·렌즈 등 10축 독립 선택'],
         href=P + 'demos/runner-prompt-studio/', cta='체험판 열기'),
    dict(id='t-kf', shot='kf-live', title='KarrotField — 사내 AI 생성 서비스',
         lead='API 공용 키 하나를 팀이 나눠 쓰고 쓴 만큼만 내는 구조. 힉스필드와 같은 화면, 슬랙 봇, Claude 대화로 이미지·영상을 만듭니다.',
         facts=['착수 2일 만에 사내 시험 공개', '캐릭터 프리셋 36종 · 워크플로 84개', '같은 조건이면 더 싼 API로 자동 배정'],
         href=P + 'demos/kf-live/', cta='체험판 열기'),
    dict(id='t-aipp', shot='aipp-board', title='2D 페르소나 → 3D 토이 피규어 양산 체계',
         lead='판정 기준과 금지 어휘를 상시 명령으로 고정했습니다. 생성과 1차 채점은 Claude 에이전트가, 최종 판정은 검토 보드에서 직접 했습니다.',
         facts=['라운드 기록 R1~R57', '본생산 7라운드 60장', '상시 명령 대장 v1~v7'],
         href=P + 'demos/aipp-board/', cta='검토 보드 열기'),
    dict(id='t-hf', shot='hf-workspace', title='HF Unlimited Runner',
         lead='프롬프트를 클라우드 대기열에 넣으면 크롬 확장이 생성하고 라운드 폴더로 정리합니다. 결과를 평가하면 다음 라운드로 이어집니다.',
         facts=['유료 크레딧 소모 0', '대기열 첫 라운드 8/8 성공', 'Claude 커넥터 도구 15개'],
         href=P + 'demos/hf-workspace/', cta='작업공간 열기'),
    dict(id='t-previz', shot='bakery-previz', title='3D 구도실',
         lead='생성 전에 카메라 높이·렌즈·동선을 브라우저에서 먼저 잡습니다. 공간은 3D가 책임지고 AI는 표면만 칠합니다.',
         facts=['실제 빵집 브이로그 101장 구도 분석', '저장하면 스틸 · 구도 문장 · 첨부 사진이 한 시트로', '프리비즈 → 실사 변환 레시피로 정리'],
         href=P + 'demos/bakery-previz/', cta='구도실 열기'),
    dict(id='t-pl', shot='promptlibrary-studio', title='PromptLibrary',
         lead='프롬프트를 붙여넣으면 단어로 나눠 한글 번역과 함께 저장하고, 권장 순서로 다시 조립합니다.',
         facts=['기본 단어 678개 · 8분류', '이미지용 · 영상용 프롬프트 빌더', '설치형 웹앱'],
         href=P + 'tools.html?w=promptlibrary', cta='도구 탭에서 보기'),
]

# ---------------------------------------------------------------- 인터뷰 시리즈
VIEWS = {'biz-teaser': '4,466', 'biz-ep1': '8.8만', 'biz-ep2': '11.5만', 'biz-ep3': '2,213', 'biz-ep4': '3,228'}
EP_NAME = {'biz-teaser': '티징', 'biz-ep1': 'EP1 타코야키', 'biz-ep2': 'EP2 청소업체', 'biz-ep3': 'EP3 필라테스', 'biz-ep4': 'EP4 샤브샤브'}
PIPE = [
    ('촬영 준비', '답사가 안 돼 매장 사진만으로 내부를 3D로 재현하고, 정면·측면 카메라 구도와 렌즈를 미리 정했습니다.'),
    ('촬영', '3일 · 5개 매장. Sony FX3 2대 기본, 한 곳은 3대. 세로 9:16, 10bit.'),
    ('편집', '녹음을 받아써 질문·대사별로 테이크를 묶고, 편집안을 팀과 비교해 고른 안을 프리미어로 바로 넣었습니다.'),
    ('색보정', '다빈치 리졸브에서 매장·카메라별 그룹으로 282컷을 클립 단위로 보정.'),
    ('자막 · 음악 · 썸네일', '의미 단위 자막, 회차마다 다른 음악, 회차별 표지.'),
    ('공개', '11월 19일 티징, 24일부터 본편. 당근비즈니스 인스타그램 릴스, EP1은 당근 앱 피처드 숏폼.'),
]

# ---------------------------------------------------------------- 비교 기록
TESTS = [
    ('영상→영상 vs 이미지→영상', '19% vs 5%', '로컬러너스 생성 94개의 좋아요 비율. 움직임은 글 대신 레퍼런스 영상으로 줍니다.'),
    ('영상 생성 방식 4가지', '한 클립 한 동작', '시작·끝 장면 지정, 시작 장면 + 캐릭터, 역재생, 짧게 이어 붙이기를 비교해 얻은 규칙.'),
    ('프리비즈 직선 정리', '30/30', '직선을 0°·45°·90°로 정리하자 10컷 × 3시드가 모두 프리비즈 구도대로 나왔습니다.'),
    ('눈·헤어 전달 방식 4가지', '도식 참조 채택', '피규어 양산에서 비교. 재질도 니들펠트에서 스톱모션풍 3D 렌더로 바꿨습니다.'),
    ('생성 API 단가', '12곳 · 27모델', '경로별 비용을 계산하는 도구를 만들고, 같은 조건이면 더 싼 쪽으로 자동 배정했습니다.'),
    ('AnimateDiff의 한계', '적용 범위를 제한', '석조물·건물까지 프레임마다 변형돼, AI는 구름·나무처럼 움직이는 영역에만 썼습니다. 2024년 논문, 제1저자.'),
]

STACK = [
    ('이미지 생성', ['Seedream 5.0', 'Soul 2.0', 'Nano Banana 2 · Pro', 'GPT Image 2 · 2.5', 'Midjourney', 'Stable Diffusion · ControlNet · IP-Adapter']),
    ('영상 생성', ['Seedance 2.5', 'Kling 3.0', 'Genjutsu 영상→영상', 'Veo3']),
    ('음악 · 음성', ['Suno', 'Udio', '타입캐스트']),
    ('워크플로우', ['Higgsfield', 'ComfyUI', 'Claude Code · MCP', 'Blender 애드온', 'three.js']),
    ('후반 · 3D', ['After Effects 익스프레션', 'Premiere Pro', 'DaVinci Resolve', 'Cinema 4D · Redshift', 'Blender', 'Figma']),
]

CSS = r"""
:root{--bg:#fff;--ink:#0e0e10;--acc:#cc1433;--font:"Pretendard Variable",Pretendard,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
--ink-2:color-mix(in oklab,var(--ink) 60%,transparent);--ink-3:color-mix(in oklab,var(--ink) 12%,transparent);--ink-4:color-mix(in oklab,var(--ink) 5%,transparent);
--u:8px;--s05:4px;--s1:8px;--s2:16px;--s3:24px;--s5:40px;--s8:64px;--s13:104px;
--t-micro:12.3px;--t-sm:14px;--t-body:16px;--t-h:20.8px;--t-title:27px;--t-disp:35px;--t-hero:46px;
--r:20px;--r-s:12px;--maxw:1120px;--dur:400ms;--ease:cubic-bezier(.32,.72,0,1);--frame:#0b0b0d}
*{box-sizing:border-box;margin:0;padding:0}
html{color-scheme:light only;-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:88px}
body{background:var(--bg);color:var(--ink);font-family:var(--font);font-size:var(--t-body);line-height:1.6;word-break:keep-all;-webkit-font-smoothing:antialiased}
img,video{display:block;max-width:100%}a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:4px}
.wrap{max-width:var(--maxw);margin:0 auto;padding-inline:var(--s5)}
.nav{position:fixed;inset:0 0 auto 0;height:56px;z-index:40;background:color-mix(in oklab,var(--bg) 86%,transparent);backdrop-filter:saturate(1.4) blur(20px);-webkit-backdrop-filter:saturate(1.4) blur(20px)}
.nav .in{height:100%;display:flex;align-items:center;gap:var(--s5)}
.logo{font-weight:700;letter-spacing:.08em}
.tabs{display:flex;gap:var(--s3);color:var(--ink-2);font-weight:500;flex:1}
.tabs a:hover,.toc a:hover{color:var(--ink)}
.btn{display:inline-flex;align-items:center;font-weight:600;line-height:1;padding:0 var(--s2);height:36px;border-radius:999px;background:var(--ink);color:var(--bg);font-size:var(--t-sm)}
.hero{padding:calc(56px + var(--s8)) 0 var(--s8)}
.hero .g{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--s5);align-items:start;margin-top:var(--s5)}
.eyebrow{font-size:var(--t-sm);font-weight:600;color:var(--ink-2);letter-spacing:.02em}
h1{font-size:var(--t-hero);line-height:1.18;letter-spacing:-.035em;font-weight:700;margin-top:var(--s2)}
.hero p.sub{font-size:18px;line-height:1.65;color:var(--ink-2)}
.who{margin-top:var(--s5);font-size:var(--t-sm);color:var(--ink-2)}.who b{color:var(--ink);font-size:var(--t-body);margin-right:var(--s1)}
.toc{display:flex;flex-wrap:wrap;gap:var(--s1) var(--s3);margin-top:var(--s3);font-weight:600;font-size:var(--t-sm);color:var(--ink-2)}
.reel{display:flex;gap:var(--s2)}
.reel figure{width:180px}.reel figcaption{font-size:var(--t-micro);color:var(--ink-2);margin-top:var(--s1);font-weight:500}
.v{width:100%;height:auto;border-radius:var(--r);background:var(--frame);object-fit:cover;cursor:pointer}
.ph{position:relative}.ph .snd{position:absolute;right:10px;bottom:10px;height:28px;padding:0 10px;border-radius:999px;background:rgba(11,11,13,.62);color:#fff;font-size:var(--t-micro);font-weight:600;opacity:0;transition:opacity 200ms}
.ph:hover .snd,.ph.on .snd{opacity:1}
section{padding:var(--s13) 0 0}
.sh{display:grid;grid-template-columns:200px minmax(0,1fr);gap:var(--s5);margin-bottom:var(--s8)}
.sh .no{font-size:var(--t-sm);font-weight:600;color:var(--ink-2);padding-top:14px}
.sh h2{font-size:var(--t-disp);letter-spacing:-.03em;line-height:1.2;font-weight:700}
.sh p{font-size:var(--t-h);color:var(--ink-2);margin-top:var(--s1);max-width:30em;line-height:1.5}
.fit{display:grid;grid-template-columns:200px 300px minmax(0,1fr);gap:var(--s5) var(--s5)}
.fit .grp{font-weight:700;font-size:var(--t-h);letter-spacing:-.02em;grid-row:span var(--n)}
.fit .req{font-weight:600;line-height:1.45}
.fit .ev{color:var(--ink-2)}.fit .ev .links{margin-top:var(--s1)}
.fit .gap{grid-column:1/-1;height:var(--s3)}
.lk{display:inline-flex;align-items:center;height:28px;padding:0 12px;border-radius:999px;background:var(--ink-4);color:var(--ink);font-size:var(--t-sm);font-weight:600;margin:0 6px 6px 0;transition:background 200ms}
.lk:hover{background:var(--ink-3)}
.work{display:grid;grid-template-columns:320px minmax(0,1fr);gap:var(--s8);align-items:start;padding-bottom:var(--s13)}
.work h3,.sub h3{font-size:var(--t-title);letter-spacing:-.03em;line-height:1.25;font-weight:700}
.meta{font-size:var(--t-sm);color:var(--ink-2);margin-top:6px;font-weight:500}
.lead{font-size:var(--t-h);line-height:1.55;margin-top:var(--s3);letter-spacing:-.01em}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--s3);margin-top:var(--s5)}
.stats dt{white-space:nowrap;font-size:24px;font-weight:700;letter-spacing:-.03em;line-height:1.1;font-variant-numeric:tabular-nums}
.stats dd{font-size:var(--t-sm);color:var(--ink-2);margin-top:6px;max-width:13em;line-height:1.4}
.notes{margin-top:var(--s5);display:grid;gap:var(--s2)}
.notes p{display:grid;grid-template-columns:96px minmax(0,1fr);gap:var(--s2);color:var(--ink-2)}
.notes b{color:var(--ink);font-weight:700}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:var(--s3)}
.chip{font-size:var(--t-micro);font-weight:600;height:26px;display:inline-flex;align-items:center;padding:0 10px;border-radius:999px;background:var(--ink-4);color:var(--ink-2)}
.more{margin-top:var(--s3)}
.subs{display:grid;grid-template-columns:1fr 1fr;gap:var(--s8)}
.sub{display:grid;grid-template-columns:180px minmax(0,1fr);gap:var(--s3);align-items:start}
.sub h3{font-size:var(--t-h)}.sub .lead{font-size:var(--t-body);margin-top:var(--s2);color:var(--ink-2)}
.sub .notes{margin-top:var(--s2);gap:var(--s1)}.sub .notes p{grid-template-columns:64px minmax(0,1fr);gap:var(--s1);font-size:var(--t-sm)}
.tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s8) var(--s5)}
.tool img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:var(--r-s);background:var(--ink-4)}
.tool h3{font-size:var(--t-h);letter-spacing:-.02em;font-weight:700;margin-top:var(--s2);line-height:1.3}
.tool p{color:var(--ink-2);margin-top:var(--s1);font-size:var(--t-sm);line-height:1.6}
.tool ul{list-style:none;margin-top:var(--s2);display:grid;gap:4px;font-size:var(--t-sm);font-weight:600}
.tool .lk{margin-top:var(--s2)}
.series{display:grid;grid-template-columns:320px minmax(0,1fr);gap:var(--s8);align-items:start}
.eps{display:flex;gap:var(--s1);margin-top:var(--s2)}
.ep{position:relative;flex:1;border-radius:var(--r-s);overflow:hidden;background:var(--frame);aspect-ratio:9/16;opacity:.55;transition:opacity 200ms}
.ep.on,.ep:hover{opacity:1}.ep img{width:100%;height:100%;object-fit:cover}
.ep span{position:absolute;left:6px;bottom:5px;color:#fff;font-size:11px;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,.7);display:flex;align-items:center;gap:3px}
.ep span:before{content:"";border-left:6px solid #fff;border-block:4px solid transparent}
.epn{font-size:var(--t-sm);font-weight:600;margin-top:var(--s1)}.epn small{color:var(--ink-2);font-weight:500;font-size:var(--t-micro);margin-left:6px}
.pipe{list-style:none;counter-reset:p;display:grid;grid-template-columns:1fr 1fr;gap:var(--s3) var(--s5);margin-top:var(--s5)}
.pipe li{counter-increment:p;display:grid;grid-template-columns:28px minmax(0,1fr);gap:var(--s1)}
.pipe li:before{content:counter(p);font-weight:700;color:var(--ink-2);font-variant-numeric:tabular-nums}
.pipe b{display:block}.pipe span{color:var(--ink-2);font-size:var(--t-sm);line-height:1.55;display:block;margin-top:2px}
.post{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,.54fr) minmax(0,1.5fr);gap:var(--s5);align-items:start;margin-top:var(--s13)}
.post h3{font-size:var(--t-title);letter-spacing:-.03em;font-weight:700;line-height:1.25}
.post figcaption{font-size:var(--t-sm);color:var(--ink-2);margin-top:var(--s1)}.post figcaption b{color:var(--ink)}
.tests{display:grid;grid-template-columns:260px 240px minmax(0,1fr);gap:var(--s5) var(--s5);align-items:baseline}
.tests .q{font-weight:600}.tests .a{font-size:var(--t-title);font-weight:700;letter-spacing:-.03em;line-height:1.15}.tests .s{color:var(--ink-2)}
.stack{display:grid;grid-template-columns:200px minmax(0,1fr);gap:var(--s3) var(--s5);align-items:baseline}
.stack b{font-weight:700}.stack .chips{margin-top:0}
.cv{display:grid;grid-template-columns:200px minmax(0,1fr);gap:var(--s3) var(--s5)}
.cv b.k{font-weight:700}.cv .d{color:var(--ink-2)}.cv .d strong{color:var(--ink);font-weight:600}
.end{padding:var(--s13) 0;margin-top:var(--s13);background:var(--ink-4)}
.end h2{font-size:var(--t-disp);letter-spacing:-.03em;font-weight:700}.end p{color:var(--ink-2);margin-top:var(--s1)}.end .row{display:flex;gap:var(--s1);margin-top:var(--s3)}
.btn.ghost{background:var(--bg);color:var(--ink)}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
"""

JS = r"""
(()=>{const vs=[...document.querySelectorAll('video[data-auto]')];
const io=new IntersectionObserver(es=>es.forEach(x=>{const v=x.target;if(x.isIntersecting){if(v.preload==='none')v.preload='auto';v.play().catch(()=>{})}else v.pause()}),{threshold:.35});
vs.forEach(v=>{io.observe(v);const ph=v.closest('.ph');const b=ph&&ph.querySelector('.snd');
const set=()=>{if(b)b.textContent=v.muted?'소리 켜기':'소리 끄기';ph&&ph.classList.toggle('on',!v.muted)};
const tog=()=>{const on=v.muted;vs.forEach(o=>{o.muted=true;const p=o.closest('.ph');p&&p.classList.remove('on');const s=p&&p.querySelector('.snd');if(s)s.textContent='소리 켜기'});if(on){v.muted=false;v.play().catch(()=>{})}set()};
v.addEventListener('click',tog);b&&b.addEventListener('click',tog)});
const pl=document.getElementById('ep-player'),nm=document.getElementById('ep-name');
document.querySelectorAll('.ep').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.ep').forEach(o=>o.classList.toggle('on',o===b));
pl.poster=b.dataset.poster;pl.src=b.dataset.src;pl.play().catch(()=>{});nm.innerHTML=b.dataset.name}));
})();
"""


def build():
    o = []
    title = 'AI 콘텐츠 제작 및 기획 — 김한결 Hansy'
    desc = 'AI로 영상을 만들고, 같은 품질로 다시 만드는 방법까지 남깁니다. AI 영상 5작품, 프롬프트 템플릿과 생성 도구, 인터뷰 시리즈 제작 과정.'
    o.append(f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=1200"><meta name="color-scheme" content="light only"><meta name="robots" content="noindex,nofollow">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="https://hansy-daangn.github.io/pf/assets/poster/local-runners-teaser.jpg"><meta property="og:type" content="website">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%227%22 fill=%22%230e0e10%22/%3E%3Crect x=%228%22 y=%2213%22 width=%2216%22 height=%226%22 fill=%22%23cc1433%22/%3E%3C/svg%3E">
<style>{CSS}</style></head><body>
<header class="nav"><div class="wrap in"><a class="logo" href="{P}index.html">HANSY</a><nav class="tabs" aria-label="주요 메뉴"><a href="{P}index.html">홈</a><a href="{P}works.html">작업</a><a href="{P}tools.html">도구 · 자동화</a><a href="{P}resume.html">이력서</a></nav><a class="btn" href="{P}index.html">전체 포트폴리오</a></div></header>
<main>''')
    # hero
    reel = ''.join(
        f'<figure><div class="ph">{video_tag(w, 0, True, eager=True)}<button class="snd" type="button">소리 켜기</button></div><figcaption>{e(c)}</figcaption></figure>'
        for w, c in [('local-runners-teaser', '로컬러너스 티저 · AI 생성'), ('bakery-vlog', '빵집 셀프캠 · AI 생성'), ('sf_bizjul', '사장님 프로모션 · AI + 실사')])
    o.append(f'''<div class="hero"><div class="wrap">
<div class="eyebrow">NAVER · AI 콘텐츠 제작 및 기획</div>
<h1>AI로 영상을 만들고,<br>같은 품질로 다시 만드는 방법까지 남깁니다</h1>
<div class="g"><div>
<p class="sub">당근 마케팅팀에서 AI 영상·모션·3D 광고를 기획부터 편집까지 만들고 있습니다. 잘 나온 한 컷에서 멈추지 않고 프롬프트 규칙·템플릿·생성 도구로 굳혀 팀이 쓰게 했습니다.</p>
<div class="who"><b>김한결</b>당근 마케팅 디자이너 · 2025년 7월 ~</div>
<nav class="toc" aria-label="이 페이지"><a href="#fit">공고와 맞춰 보기</a><a href="#ai">AI 영상</a><a href="#tools">템플릿 · 도구</a><a href="#series">대규모 영상</a><a href="#tests">비교 기록</a><a href="#cv">이력</a></nav>
</div><div class="reel">{reel}</div></div></div></div>''')

    # fit
    o.append('<section id="fit"><div class="wrap"><div class="sh"><div class="no">01</div><div><h2>공고가 찾는 일, 제가 한 일</h2><p>공고 항목 순서대로 근거가 되는 작업을 붙였습니다.</p></div></div><div class="fit">')
    for gi, (grp, rows) in enumerate(FIT):
        if gi: o.append('<div class="gap"></div>')
        for ri, (req, ev, links) in enumerate(rows):
            if ri == 0: o.append(f'<div class="grp" style="--n:{len(rows)}">{e(grp)}</div>')
            o.append(f'<div class="req">{e(req)}</div><div class="ev">{e(ev)}<div class="links">' + ''.join(link(h, t) for h, t in links) + '</div></div>')
    o.append('</div></div></section>')

    # AI
    o.append('<section id="ai"><div class="wrap"><div class="sh"><div class="no">02</div><div><h2>AI 영상</h2><p>실제로 게시되거나 광고로 집행된 5작품. 막힌 곳과 푼 방법을 같이 적었습니다.</p></div></div>')
    for w in AI_MAIN:
        ex = ''.join(link(h, t, True) for h, t in w.get('extra', []))
        o.append(f'''<article class="work" id="{w['id']}"><div class="ph">{video_tag(w['wid'], 0, True)}<button class="snd" type="button">소리 켜기</button></div><div>
<h3>{e(w['title'])}</h3><div class="meta">{e(w['meta'])}</div><p class="lead">{e(w['lead'])}</p>{stats(w['stats'])}{notes(w['notes'])}{chips(w['tools'])}
<div class="more">{link(P + 'works.html?w=' + w['wid'], '상영관에서 크게 보기')}{ex}</div></div></article>''')
    o.append('<div class="subs">')
    for w in AI_SUB:
        o.append(f'''<article class="sub" id="{w['id']}"><div class="ph">{video_tag(w['wid'], w['n'], True)}<button class="snd" type="button">소리 켜기</button></div><div>
<h3>{e(w['title'])}</h3><div class="meta">{e(w['meta'])}</div><p class="lead">{e(w['lead'])}</p>{notes(w['notes'])}{chips(w['tools'])}
<div class="more">{link(P + 'works.html?w=' + w['wid'], '상영관에서 보기')}</div></div></article>''')
    o.append('</div></div></section>')

    # tools
    o.append('<section id="tools"><div class="wrap"><div class="sh"><div class="no">03</div><div><h2>템플릿 · 프롬프트 · 생성 도구</h2><p>한 번 잘 나온 결과를 다음에도, 다른 사람도 낼 수 있게 굳힌 것들입니다. 전부 직접 만들었습니다.</p></div></div><div class="tools">')
    for t in TOOLS:
        o.append(f'''<article class="tool" id="{t['id']}"><a href="{t['href']}" target="_blank" rel="noopener"><img src="{P}assets/shots/{t['shot']}.jpg" alt="{e(t['title'])} 화면"></a>
<h3>{e(t['title'])}</h3><p>{e(t['lead'])}</p><ul>{''.join(f'<li>{e(f)}</li>' for f in t['facts'])}</ul>{link(t['href'], t['cta'], True)}</article>''')
    o.append('</div></div></section>')

    # series
    vids = W['biz-interview']['media']['videos']
    first = vids[2]  # EP2 — 조회수가 가장 높은 회차
    eps = ''.join(
        f'<button class="ep{" on" if v is first else ""}" type="button" data-src="{v.get("sd") or v["hd"]}" data-poster="{P}assets/naver/{v["vid"]}.jpg" '
        f'data-name="{e(EP_NAME[v["vid"]])}<small>{e(v["label"].split(" — ")[-1])}</small>" aria-label="{e(v["label"])}">'
        f'<img src="{P}assets/naver/{v["vid"]}.jpg" alt=""><span>{VIEWS[v["vid"]]}</span></button>' for v in vids)
    pipe = ''.join(f'<li><div><b>{e(a)}</b><span>{e(b)}</span></div></li>' for a, b in PIPE)
    o.append(f'''<section id="series"><div class="wrap"><div class="sh"><div class="no">04</div><div><h2>대규모 영상 — 촬영 준비부터 공개까지</h2><p>AI가 아닌 실사 시리즈입니다. 긴 제작 과정을 처음부터 끝까지 맡은 경험으로 넣었습니다.</p></div></div>
<div class="series"><div><div class="ph"><video id="ep-player" class="v" data-auto muted loop playsinline preload="none" poster="{P}assets/naver/{first['vid']}.jpg" src="{first.get('sd') or first['hd']}" width="1080" height="1920"></video><button class="snd" type="button">소리 켜기</button></div>
<div class="epn" id="ep-name">{e(EP_NAME[first['vid']])}<small>{e(first['label'].split(' — ')[-1])}</small></div><div class="eps">{eps}</div></div>
<div><h3 style="font-size:var(--t-title);letter-spacing:-.03em;font-weight:700;line-height:1.25">장사, 처음엔 다 그래 — 개업 사장님 인터뷰</h3>
<div class="meta">온드 인터뷰 시리즈 · 티징 + 본편 · 2026년 10~12월 · 영상 메인 제작, 서포트 1명</div>
<p class="lead">자리 잡은 동네 가게 사장님이 주황색 전화기를 들고, 장사를 처음 시작하던 과거의 나에게 전화를 겁니다. 당근 ‘동네가게 개업 패키지’ 캠페인의 인터뷰 시리즈.</p>
{stats([('3일 · 5곳', '촬영 · 매장'), ('360여 개', '촬영 클립'), ('282컷', '클립별 색보정'), ('11.5만', 'EP2 인스타그램 조회 · 12월 6일 기준')])}
<ol class="pipe">{pipe}</ol>
{chips(['DaVinci Resolve', 'Premiere Pro', '컷편 보드', 'LUT Sync', '옛날사진 스타일러', '인터뷰 촬영 스튜디오'])}
<div class="more">{link(P + 'works.html?w=biz-interview', '상영관에서 전편 보기')}</div></div></div>''')
    # post
    s1, w1, h1 = vid('td_declutter', 0, True)
    s2, w2, h2 = vid('mg_keyword_spring', 0, True)
    o.append(f'''<div class="post" id="post"><figure><div class="ph"><video class="v" data-auto muted loop playsinline preload="none" poster="{poster('td_declutter')}" src="{s1}" width="{w1}" height="{h1}"></video><button class="snd" type="button">소리 켜기</button></div>
<figcaption><b>안 쓰는 짐 정리</b> · Cinema 4D · Redshift · After Effects · 영상 3규격 + 배너 12규격 · 1인 제작</figcaption></figure>
<figure><div class="ph"><video class="v" data-auto muted loop playsinline preload="none" poster="{poster('mg_keyword_spring')}" src="{s2}" width="{w2}" height="{h2}"></video><button class="snd" type="button">소리 켜기</button></div>
<figcaption><b>당근가 키워드</b> · After Effects 익스프레션 템플릿</figcaption></figure>
<div><h3>모션 · 3D · 후반</h3>
{notes([('After Effects', '값만 넣으면 가격·콤마·‘원’이 자동으로 붙는 익스프레션 템플릿으로 여름·가을·설날·봄 4개 시즌을 같은 틀로 냈습니다.'), ('3D', 'Cinema 4D·Redshift로 공간·캐릭터·모션을 만들고 가로·세로·정방으로 전개합니다.'), ('Premiere', '편집안·자막·음악 후보를 타임라인에 바로 넣는 패널과, 다빈치 색을 같은 이름 클립에 한 번에 입히는 도구를 만들어 씁니다.')])}
<div class="more">{link(P + 'works.html?w=td_declutter', '안 쓰는 짐 정리')}{link(P + 'works.html?w=mg_keyword_spring', '키워드 템플릿')}{link(P + 'works.html', '모션 · 3D 작업 전체')}</div></div></div>
</div></section>''')

    # tests
    o.append('<section id="tests"><div class="wrap"><div class="sh"><div class="no">05</div><div><h2>먼저 써 보고 비교한 기록</h2><p>새 모델과 새 방식은 감으로 고르지 않고, 같은 조건에서 돌려 본 결과로 골랐습니다.</p></div></div><div class="tests">')
    for q, a, s in TESTS:
        o.append(f'<div class="q">{e(q)}</div><div class="a">{e(a)}</div><div class="s">{e(s)}</div>')
    o.append('</div></div></section>')

    # stack
    o.append('<section id="stack"><div class="wrap"><div class="sh"><div class="no">06</div><div><h2>쓰는 도구</h2></div></div><div class="stack">')
    for k, items in STACK:
        o.append(f'<b>{e(k)}</b>{chips(items)}')
    o.append('</div></div></section>')

    # cv
    o.append(f'''<section id="cv"><div class="wrap"><div class="sh"><div class="no">07</div><div><h2>이력</h2></div></div><div class="cv">
<b class="k">경력</b><div class="d"><strong>당근마켓 마케팅실 마케팅 디자인 파트 · 마케팅 디자이너</strong> · 2025.07 ~ 재직 중<br>구글·몰로코·메타 광고 소재(모션·3D·AI 영상), 온드 영상, 생성·리포팅 도구 개발</div>
<b class="k">병역</b><div class="d"><strong>육군사관학교 영상콘텐츠디자이너병</strong> · 2021.03 ~ 2022.09 · 병장 만기전역</div>
<b class="k">학력</b><div class="d"><strong>동아방송예술대학교 콘텐츠제작학과(전공심화)</strong> · 2024 ~ 2025<br><strong>동아방송예술대학교 영상제작과</strong> · 2019 ~ 2024 · 졸업작품 단편영화 감독·편집</div>
<b class="k">논문</b><div class="d"><strong>생성형 AI를 활용한 3D 스캐닝 기반의 가상 현실 제작 연구</strong> · 2024 · 제1저자<br>한국방송미디어공학회 대학생 및 주니어 논문 경진대회 최우수</div>
<b class="k">수상</b><div class="d">12건 — 3D 5 · 모션 3 · 단편영화 1 · 홍보 1 · 촬영 1 · 논문 1</div>
</div></div></section>
<div class="end"><div class="wrap"><h2>김한결</h2><p><a href="mailto:hansy@daangn.com">hansy@daangn.com</a></p><div class="row"><a class="btn" href="{P}index.html">전체 포트폴리오</a><a class="btn ghost" href="{P}resume.html">이력서</a><a class="btn ghost" href="{P}tools.html">도구 · 자동화</a></div></div></div>
</main><script>{JS}</script></body></html>''')
    out = REPO / 'naver' / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(''.join(o), encoding='utf-8')
    (REPO / 'naver.html').write_text('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=naver/"><link rel="canonical" href="https://hansy-daangn.github.io/pf/naver/"><title>이동 중…</title></head><body><a href="naver/">naver/로 이동</a></body></html>', encoding='utf-8')
    print('written', out, out.stat().st_size)


if __name__ == '__main__':
    build()
