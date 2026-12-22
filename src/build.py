# -*- coding: utf-8 -*-
"""HANSY portfolio — static build. data/*.json → /home/claude/pf/*.html"""
import json, html, pathlib, shutil, datetime, re, hashlib, subprocess
import os
REPO = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(os.environ.get('PF_SRC', REPO / 'src')); DATA = pathlib.Path(os.environ.get('PF_DATA', REPO / 'data')); OUT = pathlib.Path(os.environ.get('PF_OUT', REPO))
W = json.load(open(DATA/'works.json')); R = json.load(open(DATA/'resume.json'))
H = json.load(open(DATA/'home.json')) if (DATA/'home.json').exists() else {}
D = json.load(open(DATA/'design.json'))
BODY_ATTR = ''.join(f' data-{k}="{v}"' for k, v in D['pick'].items() if D['modules'][k].get('type') != 'range') + ' style="' + ''.join(f"--{k}:{v}{D['modules'][k].get('unit', '')};" for k, v in D['pick'].items() if D['modules'][k].get('type') == 'range') + '"'
W = [w for w in W if w.get('grade', 3) <= 2]
BY = {w['id']: w for w in W}
def e(s): return html.escape(str(s if s is not None else ''))
def nb(s): return ' '.join(f'<span class="nb">{e(x)}</span>' for x in str(s).split(' '))
GROUPS = {'performance': '퍼포먼스 소재', 'tools': '도구 · 자동화', 'ai': 'AI 생성', 'research': '기획 · 리서치', 'personal': '개인 작업'}
KINDS = {'3d': '3D 영상', 'ai': 'AI 영상', 'motion': '모션 영상', 'owned': '온드 콘텐츠', 'image': '이미지 소재', 'personal': '개인 작업', 'tools': '도구 · 자동화'}
SITE = 'https://pf.hansy-dawn.workers.dev/'
EMAIL = R.get('email', '')
# 원격 영상(pf-media 등 https://…)도 파생 이미지·음량 측정을 하도록 한 번 받아 .cache/remote 에 둔다(깃 제외)
_RC = REPO / '.cache' / 'remote'
def local(p):
    p = str(p or '')
    if not p.startswith('http'): return REPO / p
    _RC.mkdir(parents=True, exist_ok=True)
    out = _RC / (hashlib.sha1(p.encode()).hexdigest()[:16] + pathlib.Path(p.split('?')[0]).suffix)
    if not out.exists():
        r = subprocess.run(['curl', '-sSfL', '-A', 'curl', '--max-time', '300', '-o', str(out), p], capture_output=True, text=True)
        if r.returncode: print('remote fail', p, r.stderr[-120:]); out.unlink(missing_ok=True)
    return out
def poster(w): m = w.get('media') or {}; return m.get('poster') or m.get('shot') or ''
def small(p):
    if p and p.startswith('assets/shots/') and p.endswith('.jpg'):
        s = p[:-4] + '_s.jpg'
        if (OUT/s).exists(): return s
    return p
def has_media(w): return bool(poster(w))
from PIL import Image
_DIM = {}
def pdim(path):
    if not path or path.startswith('http'): return None
    if path not in _DIM:
        _DIM[path] = None
        for base in (REPO, OUT):
            try: _DIM[path] = Image.open(base/path).size; break
            except Exception: pass
    return _DIM[path]
def orient(w):
    d = pdim(poster(w)); return 'tall' if d and d[1] / d[0] > 1.2 else 'wide'
from PIL import ImageFilter, ImageEnhance
def is169(d): return bool(d) and abs(d[0] / d[1] - 16 / 9) < .04
def blurfill(src, out):
    """16:9가 아닌 이미지 → 1280×720 안에 원비율로 두고 빈 곳은 같은 이미지 블러로 채움"""
    sp = REPO / src; op = REPO / out
    if op.exists() and op.stat().st_mtime >= sp.stat().st_mtime: return str(out)
    im = Image.open(sp).convert('RGB'); Wd, Hd = 1280, 720
    bg = im.copy(); r = max(Wd / bg.width, Hd / bg.height); bg = bg.resize((int(bg.width * r) + 1, int(bg.height * r) + 1), Image.LANCZOS)
    bg = bg.crop(((bg.width - Wd) // 2, (bg.height - Hd) // 2, (bg.width - Wd) // 2 + Wd, (bg.height - Hd) // 2 + Hd)).filter(ImageFilter.GaussianBlur(48))
    bg = ImageEnhance.Color(ImageEnhance.Brightness(bg).enhance(0.85)).enhance(1.35)
    fg = im.copy(); r2 = min(Wd / fg.width, Hd / fg.height); fg = fg.resize((max(1, int(fg.width * r2)), max(1, int(fg.height * r2))), Image.LANCZOS)
    bg.paste(fg, ((Wd - fg.width) // 2, (Hd - fg.height) // 2)); op.parent.mkdir(parents=True, exist_ok=True); bg.save(op, quality=86)
    return str(out)
def make_poster16(w):
    """16:9 카드 썸네일 — ① poster_w(직접 지정한 16:9) ② 포스터가 16:9면 그대로 ③ 16:9 영상이 있으면 그 영상의 프레임
    ④ 없으면 포스터를 블러 배경 위에 원비율로(assets/poster16/<id>.jpg)"""
    m = w.get('media') or {}; src = poster(w)
    if m.get('poster_w') and (REPO / m['poster_w']).exists(): return m['poster_w']
    if not src: return None
    if is169(pdim(src)): return None
    v = next((v for v in videos(w) if v.get('w') and is169((v['w'], v['h']))), None)
    if v:
        t = float(m.get('poster_w_t', m.get('start') or 0) or 0) + (0 if 'poster_w_t' in m else 1.0)
        out = pathlib.Path('assets/poster16') / (f"{w['id']}_{t:g}".replace('.', 'p') + '.jpg'); op = REPO / out
        if not op.exists() or op.stat().st_mtime < (REPO / v['hd']).stat().st_mtime:
            op.parent.mkdir(parents=True, exist_ok=True)
            for old in op.parent.glob(f"{w['id']}_*.jpg"): old.unlink()
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t}', '-i', str(local(v['hd'])), '-frames:v', '1', '-vf', "scale='min(1280,iw)':-2", '-q:v', '3', str(op)], capture_output=True, text=True)
            if r.returncode or not op.exists(): print('16:9 frame fail', w['id']); return None
        return str(out)
    try: return blurfill(src, pathlib.Path('assets/poster16') / f"{w['id']}.jpg")
    except Exception as ex: print('poster16 fail', w['id'], ex); return None
def thumbs(path):
    """카드용 WebP 640·1280 (원본보다 오래되면 재생성). 반환: srcset 문자열"""
    if not path or path.startswith('http'): return ''
    sp = REPO / path
    if not sp.exists(): return ''
    out = []
    for wd in (640, 1280):
        tp = pathlib.Path('assets/thumb') / f"{hashlib.md5(path.encode()).hexdigest()[:10]}-{wd}.webp"; op = REPO / tp
        if not op.exists() or op.stat().st_mtime < sp.stat().st_mtime:
            try:
                im = Image.open(sp).convert('RGB')
                if im.width > wd: im = im.resize((wd, max(1, round(im.height * wd / im.width))), Image.LANCZOS)
                op.parent.mkdir(parents=True, exist_ok=True); im.save(op, 'WEBP', quality=80, method=5)
            except Exception as ex:
                print('thumb fail', path, ex); return ''
        out.append(f'{tp} {wd}w')
    return ', '.join(out)
def videos(w): return (w.get('media') or {}).get('videos') or []
def feat_video(w):
    """피처드에 쓸 영상: 가장 가로로 긴 버전(16:9 우선)"""
    vs = [v for v in videos(w) if v.get('w') and v.get('h')]
    return max(vs, key=lambda v: v['w'] / v['h']) if vs else None
def bb_range(w):
    m = w.get('media') or {}; v = feat_video(w); dur = (v or {}).get('dur') or 8
    a, b = (m.get('billboard') or [m.get('start') or 0, (m.get('start') or 0) + 8])[:2]
    a = max(0.0, min(float(a), dur - 1)); b = min(float(b), dur)
    if b - a < 3 - 1e-6: b = min(dur, a + 6)
    return round(a, 2), round(b, 2)
def bb_poster(w):
    """피처드 첫 화면 = 재생 구간 시작 프레임(영상이 시작될 때 장면이 튀지 않게). assets/poster/bb/<id>_<시작초>.jpg"""
    v = feat_video(w)
    if not v: return poster(w)
    a, _ = bb_range(w); src = local(v['hd']);
    if not src.exists(): return poster(w)
    out = pathlib.Path('assets/poster/bb') / f"{w['id']}_{a:g}.jpg".replace('.', 'p', 1 if '.' in f'{a:g}' else 0); op = REPO / out
    if not op.exists() or op.stat().st_mtime < src.stat().st_mtime:
        op.parent.mkdir(parents=True, exist_ok=True)
        for old in op.parent.glob(f"{w['id']}_*.jpg"): old.unlink()
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a}', '-i', str(src), '-frames:v', '1', '-q:v', '3', str(op)], capture_output=True, text=True)
        if r.returncode or not op.exists(): print('bb poster fail', w['id'], r.stderr[-200:]); return poster(w)
    return str(out)
def hv_frame(w):
    """확장 카드 첫 화면 = 호버 시작 초의 프레임(포스터와 장면이 달라 보이는 문제 방지). assets/poster/hv/<id>_<초>.jpg"""
    vs = videos(w)
    if not vs: return None
    v = vs[0]; src = local(v.get('sd') or v['hd']); t = float((w.get('media') or {}).get('start') or 0)
    if not src.exists(): return None
    out = pathlib.Path('assets/poster/hv') / (f"{w['id']}_{t:g}".replace('.', 'p') + '.jpg'); op = REPO / out
    if not op.exists() or op.stat().st_mtime < src.stat().st_mtime:
        op.parent.mkdir(parents=True, exist_ok=True)
        for old in op.parent.glob(f"{w['id']}_*.jpg"): old.unlink()
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t}', '-i', str(src), '-frames:v', '1', '-vf', "scale='min(960,iw)':-2", '-q:v', '4', str(op)], capture_output=True, text=True)
        if r.returncode or not op.exists(): return None
    return str(out)
FILM_N, FILM_H = 30, 72
def film(w):
    """편집기 타임라인용 필름스트립: 영상마다 30장면을 가로로 이어 붙인 한 장. assets/film/<id>_<k>.jpg"""
    out = []
    for k, v in enumerate(videos(w)):
        src = local(v.get('sd') or v['hd']); dur = float(v.get('dur') or 0)
        if not src.exists() or dur <= 0 or not v.get('w') or not v.get('h'): out.append(None); continue
        fw = max(2, round(FILM_H * v['w'] / v['h'] / 2) * 2)
        rel = pathlib.Path('assets/film') / f"{w['id']}_{k}.jpg"; op = REPO / rel
        if not op.exists() or op.stat().st_mtime < src.stat().st_mtime:
            op.parent.mkdir(parents=True, exist_ok=True)
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-vf', f"fps={FILM_N}/{dur:.3f},scale={fw}:{FILM_H},tile={FILM_N}x1", '-frames:v', '1', '-q:v', '5', str(op)], capture_output=True, text=True)
            if r.returncode or not op.exists(): print('film fail', w['id'], k, r.stderr[-200:]); out.append(None); continue
        out.append({'src': str(rel), 'n': FILM_N, 'fw': fw, 'fh': FILM_H, 'from': v['hd']})
    return out
def prio(w): return (w.get('priority') if isinstance(w.get('priority'), (int, float)) else 999, w.get('grade', 2), w.get('sort', 99))
def sig_wide(w):
    m = w.get('media') or {}; return f"{m.get('poster_w') or ''}|{poster(w)}|{m.get('poster_w_t', '')}"
def sig_hv(w):
    vs = videos(w); return f"{(vs[0].get('sd') or vs[0]['hd']) if vs else ''}@{(w.get('media') or {}).get('start') or 0}"
def sig_bb(w):
    v = feat_video(w); return f"{v['hd']}@{bb_range(w)[0]}" if v else ''
def avgc(path):
    """썸네일 자리표시 색(P47) — 이미지 평균색 #rrggbb(이미지가 오기 전 카드 칸을 이 색으로 칠함)"""
    try:
        im = Image.open(REPO / path); im.draft('RGB', (64, 64)); r, g, b = im.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
        return f'#{r:02x}{g:02x}{b:02x}'
    except Exception: return None
try: _OLDX = json.load(open(DATA / 'derived.json'))
except Exception: _OLDX = {}
def loud(w):
    """작품 간 소리 크기 맞춤(P48) — 영상 파일은 그대로 두고 통합 음량(LUFS)·트루 피크(dBTP)만 재서 넣음 → 재생 때 site.js Loud가 게인으로 맞춤.
    {hd 경로: [LUFS, dBTP, 파일 크기]} · 크기가 같으면 이전 측정값 재사용(빌드마다 다시 재지 않음) · 소리 없는 영상은 빠짐"""
    old = (_OLDX.get(w['id']) or {}).get('lu') or {}; out = {}
    for v in videos(w):
        p = local(v.get('hd') or '')
        if not v.get('hd') or not p.is_file(): continue
        sz = p.stat().st_size; o = old.get(v['hd'])
        if o and len(o) == 3 and o[2] == sz: out[v['hd']] = o; continue
        r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(p), '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
        s = r.stderr[r.stderr.rfind('Summary:'):] if 'Summary:' in r.stderr else ''
        mi = re.search(r'I:\s+(-?[\d.]+) LUFS', s); mp = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', s)
        if mi and mp and mp.group(1) != '-inf' and float(mi.group(1)) > -70: out[v['hd']] = [float(mi.group(1)), float(mp.group(1)), sz]
    return out
X = {}   # data/derived.json — 빌드가 만드는 파생 이미지(사이트 JS는 from이 지금 데이터와 같을 때만 사용)
for _w in W:
    _d = pdim(poster(_w)); _x = X[_w['id']] = {'pw': (_d or (0, 0))[0], 'ph': (_d or (0, 0))[1]}
    _ws = make_poster16(_w) or small(poster(_w))
    if _ws: _x['wide'] = {'src': _ws, 'srcset': thumbs(_ws), 'from': sig_wide(_w), 'c': avgc(_ws)}
    _ts = small(poster(_w))
    if _ts: _x['tall'] = {'src': _ts, 'srcset': thumbs(_ts), 'from': poster(_w), 'c': avgc(_ts)}
    _lu = loud(_w)
    if _lu: _x['lu'] = _lu
    _hv = hv_frame(_w)
    if _hv: _x['hv'] = {'src': _hv, 'from': sig_hv(_w)}
    if feat_video(_w): _x['bb'] = {'src': bb_poster(_w), 'from': sig_bb(_w)}
    _f = film(_w)
    if any(_f): _x['film'] = _f
for _d in H.get('decks') or []:   # 홈 캠페인 묶음 카드 표지: 영상마다 만든 표지(thumb)가 있으면 그것, 없으면 at 초의 프레임 → assets/deck/<id>_<번호>.webp
    for _c in _d.get('cards') or []:
        _w = BY.get(_c['w']); _k = _c.get('v', 0); _v = (videos(_w) if _w else [])[_k:_k + 1]
        if not _v or (_v[0].get('thumb') and 'at' not in _c): continue
        _v = _v[0]; _from = f"{_v.get('sd') or _v['hd']}@{_c.get('at', '')}"; _rel = f"assets/deck/{_c['w']}_{_k}_{_c.get('at', 0):g}".replace('.', 'p') + '.webp'
        if not (REPO / _rel).exists():
            (REPO / 'assets/deck').mkdir(parents=True, exist_ok=True)
            for _old in (REPO / 'assets/deck').glob(f"{_c['w']}_{_k}_*.webp"): _old.unlink()
            _r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(_c.get('at', 0)), '-i', str(local(_v['hd'])), '-frames:v', '1', '-vf', "scale='if(gt(iw,ih),min(1440,iw),min(800,iw))':-2", '-quality', '84', str(REPO / _rel)], capture_output=True, text=True)
            if _r.returncode: print('deck cover fail', _rel, _r.stderr[-150:]); continue
        X[_w['id']].setdefault('dk', {})[str(_k)] = {'src': _rel, 'from': _from}
DK_AT = {(c['w'], c.get('v', 0)): c['at'] for d in H.get('decks') or [] for c in d.get('cards') or [] if 'at' in c}
def stage(w):
    """무대(stage 2) 칸마다 첫 장면(높이 720)과 띠·자리표시용 작은 그림(높이 160). 영상은 재생을 시작할 초의 프레임이라 재생이 붙어도 장면이 안 튐. assets/stage/<id>_<k>_<초>.webp"""
    m = w.get('media') or {}; vs = videos(w); out = {}
    def put(k, src, at, sig):
        rel = f"assets/stage/{w['id']}_{k}_{at:g}".replace('.', 'p') + '.webp'; small_ = rel[:-5] + '.s.webp'; op = REPO / rel
        if not op.exists() or not (REPO / small_).exists() or (src.exists() and op.stat().st_mtime < src.stat().st_mtime):
            if not src.exists(): return
            op.parent.mkdir(parents=True, exist_ok=True)
            for old in op.parent.glob(f"{w['id']}_{k}_*.webp"): old.unlink()
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', *(['-ss', f'{at}'] if at else []), '-i', str(src), '-frames:v', '1', '-vf', "scale=-2:'min(720,ih)'", '-quality', '84', str(op), '-frames:v', '1', '-vf', 'scale=-2:160', '-quality', '72', str(REPO / small_)], capture_output=True, text=True)
            if r.returncode or not op.exists(): print('stage frame fail', w['id'], k, r.stderr[-160:]); return
        d = Image.open(op).size; out[str(k)] = {'src': rel, 's': small_, 'at': at, 'ar': round(d[0] / d[1], 4), 'c': avgc(small_), 'from': sig}
    if vs:
        st = float(m.get('cut') if 'cut' in m else (m.get('billboard') or [m.get('start') or 0])[0]); d0 = vs[0].get('dur') or 0
        st = float(DK_AT.get((w['id'], 0), st))
        for k, v in enumerate(vs):   # 길이가 같은 규격끼리는 같은 초에서 시작(나란히 맞춰 재생)
            at = st if k == 0 or abs((v.get('dur') or 0) - d0) < 1 else float(DK_AT.get((w['id'], k), 1.0))
            put(k, local(v.get('sd') or v['hd']), at, v['hd'])
    elif m.get('images') and not m.get('youtube'):
        for k, i in enumerate(m['images'][:8]): put(k, REPO / i['src'], 0, i['src'])
    else: put(0, REPO / poster(w), 0, poster(w))
    return out
for _w in W:
    if _w['group'] != 'tools': X[_w['id']]['st'] = stage(_w); continue
    _p = REPO / f"assets/tool/{_w['id']}.json"   # 도구 시연 영상(tools/film) — 장면 이름은 여기, 커서 좌표는 재생할 때 그 json에서
    if _p.exists(): _j = json.load(open(_p)); X[_w['id']]['tf'] = {'src': f"assets/tool/{_w['id']}.mp4", 'img': f"assets/tool/{_w['id']}.jpg", 'data': f"assets/tool/{_w['id']}.json", 'dur': _j['dur'], 'caps': _j['caps']}
W.sort(key=prio)
def is_video(p): return bool(p) and str(p).lower().endswith(('.mp4', '.webm', '.mov'))

ICONS = '''<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-pause" viewBox="0 0 24 24"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-prev" viewBox="0 0 24 24"><path d="M6 5v14M18 6l-9 6 9 6z"/></symbol>
<symbol id="i-next" viewBox="0 0 24 24"><path d="M18 5v14M6 6l9 6-9 6z"/></symbol>
<symbol id="i-vol" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/></symbol>
<symbol id="i-mute" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
<symbol id="i-expand" viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></symbol>
<symbol id="i-pip" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="11.5" y="11" width="7" height="5" rx="1" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-chev-l" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6"/></symbol>
<symbol id="i-chev-r" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></symbol>
</svg>'''
def ico(n, cls=''): return f'<svg class="ic {cls}" aria-hidden="true"><use href="#i-{n}"></use></svg>'

def VP():
    """모바일 보기: 공개 페이지는 데스크톱 화면을 비율 그대로 축소(폭 = 슬라이더 mvw). 편집 화면만 폰 폭(device-width)"""
    return f"width={D['pick'].get('mvw', 1200)}"
def head(title, desc, canon, og=None, vp='width=device-width,initial-scale=1,viewport-fit=cover'):
    return f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="{vp}"><meta name="color-scheme" content="light only">
<script>(d=>{{if(d.prerendering){{d.documentElement.classList.add('pre');d.addEventListener('prerenderingchange',()=>d.documentElement.classList.remove('pre'),{{once:true}})}}}})(document)</script>
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{SITE}{canon}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}{og or 'assets/poster/td_review2605_h.jpg'}"><meta property="og:type" content="website">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@type": "Person", "name": "김한결", "alternateName": "Hansy", "jobTitle": R.get("title", ""), "email": "mailto:" + EMAIL, "url": SITE, "sameAs": ["https://github.com/hansy-daangn"]}, ensure_ascii=False)}</script>
<link rel="stylesheet" href="css/site.css"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%227%22 fill=%22%230e0e10%22/%3E%3Crect x=%228%22 y=%2213%22 width=%2216%22 height=%226%22 fill=%22%23cc1433%22/%3E%3C/svg%3E"></head>'''
CHJS = '<script src="js/ch.js" defer></script>'
VSEG = '<div class="vseg" role="group" aria-label="보기 방식"><button type="button" data-v="ch" aria-pressed="true">넘겨 보기</button><button type="button" data-v="list" aria-pressed="false">목록</button></div>'
def channel(mode):
    """넘겨 보는 채널(stage 2, src/channel.js) 자리 — 조건이 붙은 주소(#kind·#tool= …)가 아니면 첫 그림부터 채널만 보이게 함"""
    ids = '|'.join(re.escape(w['id']) for w in W if (w['group'] == 'tools') == (mode == 'tool'))
    on = f'''<script>(b=>{{if(b.dataset.stage==='2'&&(!location.hash||/^#({ids})(:\\d+)?$/.test(location.hash)))b.classList.add('chv',...(innerHeight>innerWidth*.95?['cht']:[]))}})(document.body)</script>'''
    return f'{on}<section id="ch" data-mode="{mode}" aria-label="{"도구" if mode == "tool" else "작업"} 넘겨 보기"></section><noscript><style>#ch{{display:none}}</style></noscript>'
def nav(cur):
    tabs = [('index.html', '홈'), ('works.html', '작업'), ('tools.html', '도구 · 자동화'), ('resume.html', '이력서')]
    t = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{n}{"<i class=\"ul\" aria-hidden=\"true\"></i>" if h == cur else ""}</a>' for h, n in tabs)   # .ul = 현재 탭 밑줄(탭을 옮기면 새 탭으로 미끄러짐, P37)
    return f'<a class="skip" href="#main">본문 바로가기</a><header class="nav"><div class="wrap in"><a class="lg" href="index.html">Hansy<small>Kim Hangyeol</small><span class="jb">김한결, 마케팅 디자이너</span></a><nav class="tabs" aria-label="주요 메뉴">{t}</nav><div class="cta"><a class="ml" href="mailto:{e(EMAIL)}">{e(EMAIL)}</a>{APS("n")}{SBTN}{VSEG if cur in ("works.html", "tools.html") else ""}<a class="btn acc" href="index.html?reel" data-reel>{ico("play","sm")}<span>쇼릴</span></a></div></div></header>'
def APS(where):
    """미리보기 자동 재생 스위치(P39 apswitch) — 2 = 푸터(f), 3 = 내비(n). 보이는 건 site.js가 고른 번호에 맞춰 hidden을 풂"""
    knob = f'<i class="kn" aria-hidden="true">{ico("play", "on")}{ico("pause", "off")}</i>'
    if where == 'n': return f'<button class="aps n" type="button" role="switch" aria-checked="true" aria-label="미리보기 자동 재생" title="미리보기 자동 재생" hidden>{knob}</button>'
    return f'<button class="aps f" type="button" role="switch" aria-checked="true" hidden><span>미리보기 자동 재생</span>{knob}</button>'
def foot():
    return f'''<footer><div class="wrap in"><span>© {datetime.date.today().year} 김한결 Hansy</span><span>{APS("f")}<a href="mailto:{e(EMAIL)}">{e(EMAIL)}</a> · <a href="https://github.com/hansy-daangn" target="_blank" rel="noopener">GitHub ↗</a></span></div></footer>'''
def tail(extra='', edit=False):
    ALL = json.load(open(DATA/'works.json'))
    XP = X   # 필름스트립 메타(27건 ≈ 5KB)도 공개 페이지에 — 상영관 진행 바 장면 미리보기(P15), 이미지는 처음 올릴 때만 받음 · data/derived.json과 같아져 로드 직후 불필요한 다시 그리기도 없어짐
    blob = json.dumps({'works': ALL, 'home': H, 'design': D, 'derived': XP}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    spec = '' if edit else SPECRULES   # 편집 화면은 미리 렌더하지 않음
    return f'{ICONS}<script type="application/json" id="pf-data">{blob}</script><script src="js/site.js" defer></script>{extra}{spec}</body></html>'
# P37 탭 이동 즉시: 내비 탭(지금 탭 제외)에 0.2초 올리면 그 페이지를 미리 렌더(크롬 121+, 미지원 브라우저는 무시). /edit·/design·w/는 내비 탭이 아니라 대상 밖
SPECRULES = '<script type="speculationrules">{"prerender":[{"source":"document","where":{"selector_matches":".nav .tabs a:not([aria-current])"},"eagerness":"moderate"}]}</script>'

WHO = '김한결 — 모션·3D로 광고 영상을 만들고, 성과를 읽는 도구까지 직접 만드는 디자이너'
def noscript(items):
    return '<noscript><ul class="wrap">' + ''.join(f'<li><a href="w/{e(w["id"])}.html">{e(w["title"])}</a></li>' for w in items) + '</ul></noscript>'
INTRO = f'<section class="intro wrap"><h1>{e(R.get("tagline", WHO))}</h1><p>김한결 · 당근 마케팅 디자이너 · 모션, 3D, AI 영상</p></section><div class="decks"></div>'
def home(edit=False):
    feat0 = next((BY[i] for i in H.get('billboard') or [] if i in BY), None)
    body = f'''<body class="home" data-base="./"{' data-edit="1"' if edit else ''}>{nav('index.html')}<main>
{INTRO if not edit else ''}<section class="feat" aria-label="피처드 작업"></section><div class="rows"></div>{noscript(W)}
</main>{foot()}{tail('<script src="js/key.js"></script><script src="js/edit.js" defer></script>' if edit else '', edit)}'''
    h = head('Hansy — 김한결 · 모션 · 3D · AI · 도구', WHO, '', poster(feat0) if feat0 else None, 'width=device-width,initial-scale=1,viewport-fit=cover' if edit else VP())
    if edit: h = h.replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="../"><meta name="robots" content="noindex">', 1).replace('<link rel="stylesheet" href="css/site.css">', '<link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/edit.css">')
    return h + body

def works():
    body = f'''<body data-base="./">{nav('works.html')}<main>{channel('work')}<div class="wrap sec"><h1 class="pg-h">작업</h1>
<div class="lib"><aside class="rail" aria-label="분류"></aside><div data-queue><div class="tb"><input class="q" type="search" placeholder="제목·툴·매체 검색" aria-label="작업 검색"><span class="cnt"></span></div><div class="grid"></div></div></div>{noscript(W)}</div></main>{foot()}{tail(CHJS)}'''
    return head('작업 — Hansy', '김한결의 전체 작업: 3D · AI · 모션 영상, 온드 콘텐츠, 도구, 개인 작업.', 'works.html', vp=VP()) + body

SBTN = ('<button class="sbtn" type="button" data-gs hidden aria-label="검색" title="검색 (/)"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'
        '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg></button>')   # 어디서나 검색(P35 gsearch 2) — 고른 번호일 때만 CSS가 보이게 함
def tools():
    ts = [w for w in W if w['group'] == 'tools']
    first = next((w for w in ts if (w.get('links') or {}).get('embed')), ts[0])
    def tstage(w):   # 체험판 첫 화면(P42 tfacade): 2 = 도구 화면 이미지 + 「체험하기」(누르면 site.js가 실제 체험판으로), 1 = 바로 로드
        src = (w.get('links') or {}).get('embed')
        if D['pick'].get('tfacade') == 2 and src:
            s = (w.get('media') or {}).get('shot') or poster(w)
            return f'''<div class="tfc in" data-for="{e(w['id'])}"><div class="bg" style="background-image:url('{e(s)}')"></div><img src="{e(s)}" alt=""><button class="btn tgo" type="button">{ico("play","sm")} 체험하기</button></div>'''
        return f'<iframe title="{e(w["title"])}" src="{e(src or "about:blank")}" allow="fullscreen; clipboard-write" loading="eager"></iframe>'
    def tdesc(w):
        c = w.get('copy') or {}; l = w.get('links') or {}
        what = ''.join(f'<li>{e(x)}</li>' for x in c.get('what') or [])
        proof = ''.join(f'<span class="chip">{e(x)}</span>' for x in c.get('proof') or [])
        links = ''.join(f'<a class="btn ghost sm" href="{e(u)}" target="_blank" rel="noopener">{t} ↗</a>' for t, u in [('라이브', l.get('live')), ('GitHub', l.get('github')), ('원본', l.get('artifact'))] if u)
        meta = ''.join(f'<span>{k}</span><b>{e(v)}</b>' for k, v in [('종류', w.get('type')), ('기술', ' · '.join(w.get('tools') or [])), ('시기', w.get('period') or w.get('year')), ('기여도', w.get('contrib'))] if v)
        return f'''<div class="tdesc" data-for="{e(w["id"])}"{"" if w is first else " hidden"}><div><h2>{e(w["title"])}</h2><p class="one">{e(c.get("one",""))}</p>{f'<ul class="what">{what}</ul>' if what else ''}</div>
<div><div class="proof">{proof}</div><div class="meta-tbl">{meta}</div><div class="lk">{links}</div></div></div>'''
    rail = ''.join(f'<button class="ti" data-id="{e(w["id"])}" aria-pressed="{"true" if w is first else "false"}"><img src="{e(small(poster(w)))}" alt="" loading="lazy" width="128" height="80"><span><b>{e(w["title"].split(" — ")[0])}</b><small>{e(w.get("type",""))}</small></span></button>' for w in ts)
    embs = (first.get('links') or {}).get('embeds') or []
    chips = ''.join(f'<button class="chip" data-src="{e(x["src"])}" aria-pressed="{"true" if i == 0 else "false"}">{e(x["label"])}</button>' for i, x in enumerate(embs))
    body = f'''<body data-base="./">{nav('tools.html')}<main>{channel('tool')}<div class="wrap sec"><h1 class="pg-h">도구 · 자동화</h1>
<div class="tl" data-queue><aside class="trail" aria-label="도구 목록">{rail}</aside>
<div class="tmain"><div class="tbar"><span class="chips">{chips}</span><span class="r"><button class="btn ghost sm big" type="button">크게 보기</button><a class="btn ghost sm open" href="{e((first.get('links') or {}).get('embed') or '#')}" target="_blank" rel="noopener">새 창 ↗</a></span></div>
<div class="tstage" data-id="{e(first['id'])}">{'' if D['pick'].get('stage') == 2 else tstage(first)}</div>
{''.join(tdesc(w) for w in ts)}</div></div></div></main>{foot()}{tail(CHJS)}'''
    return head('도구 · 자동화 — Hansy', '김한결이 직접 만든 업무 도구: CreativeReporter, Renamer, KarrotField, 3D 구도실, HF Unlimited Runner 등 — 바로 써볼 수 있는 체험판.', 'tools.html', vp=VP()) + body

def ym(s):
    s = str(s or '').strip()
    s = re.sub(r'(\d{4})-(\d{2})-\d{2}', r'\1.\2', s); s = re.sub(r'(\d{4})-(\d{2})', r'\1.\2', s)
    return s
ALLBY = {w["id"]: w for w in W}
def cvw(i):   # 이력서 줄 옆 작품 그림 — 누르면 그 자리에서 상영관
    st = (X.get(i) or {}).get('st', {}).get('0') if i else None
    return f'<a class="cvt" data-w="{i}" href="works.html?w={i}" aria-label="{e(ALLBY[i]["title"])} 보기"><img src="{st["src"]}" alt="" loading="lazy"></a>' if st else ''
def cvproof():   # 이력서 맨 위 대표 성과 3건 — 작품이 재생되고 누르면 상영관
    li = [f'<li><a data-w="{p["w"]}" data-k="{p.get("v",0)}" href="works.html?w={p["w"]}"><span class="vz" data-v="{p["w"]}" data-k="{p.get("v",0)}"><img src="{X[p["w"]]["st"][str(p.get("v",0))]["src"]}" alt=""></span><b>{e(p["n"])}</b><span class="t">{e(p["t"])}</span><span class="s">{e(p["s"])}</span></a></li>' for p in R.get('proof', []) if X.get(p['w'], {}).get('st')]
    return '<ul class="pf3">' + ''.join(li) + '</ul>' if li else ''
def resume():
    def tbl(rows, cls=''): return f'<table class="{cls}">' + ''.join(rows) + '</table>'
    edu = [x for x in R.get('education', []) if '고등학교' not in x.get('school', '')]
    edu_t = tbl(f'<tr><td class="d">{e(ym(x["period"]))}</td><td><b>{e(x["school"])}</b><span class="sm">{e(x.get("major",""))}</span></td></tr>' for x in edu)
    car = tbl(f'<tr><td class="d">{e(ym(x["period"]))}</td><td><b>{e(x["org"])} · {e(x["title"])}</b><span class="sm">{e(x.get("desc",""))}</span></td></tr>' for x in R.get('career', []))
    PRIMARY = {'2D': 2, '3D': 2, 'AI': 1, '개발·데이터': 2}
    def skl(k, v):
        if not isinstance(v, list): return e(v)
        n = PRIMARY.get(k, 0); return ' · '.join((f'<b>{e(x)}</b>' if i < n else e(x)) for i, x in enumerate(v))
    sk = tbl((f'<tr><td class="d">{e(k)}</td><td>{skl(k, v)}</td></tr>' for k, v in (R.get('skills') or {}).items()), 'skills')
    aw = R.get('awards', [])
    uni = [a for a in aw if a.get('date', '') >= '2019-03']; hs = [a for a in aw if a.get('date', '') < '2019-03']
    def awrow(a): return f'<tr><td class="d">{e(ym(a.get("date","")))}</td><td>{cvw(a.get("w"))}<b>{e(a.get("name",""))}</b> <b class="pz">{e(a.get("prize",""))}</b><span class="sm">{e(a.get("field",""))} · {e(a.get("role",""))} · {e(a.get("host",""))}</span></td></tr>'
    awards = f'<h3 id="cv-awards">수상 <small>{len(aw)}건 — 대학 이후 {len(uni)} · 고교 {len(hs)}</small></h3>' + tbl(awrow(a) for a in uni) + (f'<details><summary>고교 시절 {len(hs)}건</summary>' + tbl(awrow(a) for a in hs) + '</details>' if hs else '')
    papers = ''.join(f'<tr><td class="d">{e(p.get("year",""))}</td><td><b>{e(p.get("title",""))}</b><span class="sm">{e(p.get("role",""))} · {e(p.get("venue",""))} · {e(p.get("award",""))}</span><span class="sm">{e(p.get("summary",""))}</span></td></tr>' for p in R.get('papers', []))
    summary = ' '.join(R['summary']) if isinstance(R.get('summary'), list) else R.get('summary', '')
    toc = '<nav class="toc" aria-label="이력서 목차">' + ''.join(f'<a href="#cv-{k}">{n}</a>' for k, n in [('career', '경력'), ('edu', '학력'), ('skills', '기술'), ('awards', '수상')] + ([('papers', '논문')] if papers else [])) + '</nav>'   # cvtoc 2에서만 보임
    body = f'''<body data-base="./">{nav('resume.html')}<main><div class="wrap sec cvw"><div class="cv">
<header class="idc"><img src="assets/img/profile.jpg" alt="김한결" width="104" height="136"><a class="cvr" href="index.html?reel" aria-label="쇼릴 보기"></a><div><h1 class="nm">{e(R["name"])}</h1><div class="jb">{e(R.get("title",""))}</div><div class="em"><a href="mailto:{e(EMAIL)}">{e(EMAIL)}</a> · <a href="https://github.com/hansy-daangn" target="_blank" rel="noopener">github.com/hansy-daangn</a></div><div class="base">{e(R.get("base_line","병역 육군 병장 만기전역 · 입사 가능 시기 협의 후 즉시"))}</div></div>{toc}</header>
<p class="tag">{e(R.get("tagline",""))}</p><p class="ds">{e(summary)}</p>
{cvproof()}
<h3 id="cv-career">경력</h3>{car}
<h3 id="cv-edu">학력</h3>{edu_t}
<h3 id="cv-skills">기술</h3>{sk}
{awards}
{f'<h3 id="cv-papers">논문</h3><table>{papers}</table>' if papers else ''}
</div></div></main>{foot()}{tail()}'''
    return head('이력서 — 김한결 Hansy', '김한결(Hansy) 이력서 — 경력, 학력, 기술, 수상, 논문.', 'resume.html', vp=VP()) + body

(OUT/'css').mkdir(exist_ok=True); (OUT/'js').mkdir(exist_ok=True)
(OUT/'css/site.css').write_text('\n'.join(f'/* ===== {f.name} ===== */\n' + f.read_text(encoding='utf-8') for f in sorted((SRC/'css').glob('*.css'))), encoding='utf-8'); shutil.copy(SRC/'site.js', OUT/'js/site.js')
(OUT/'js/ch.js').write_text((SRC/'channel.js').read_text(encoding='utf-8').replace('"__CSS__"', json.dumps((SRC/'channel.css').read_text(encoding='utf-8'), ensure_ascii=False)), encoding='utf-8')   # 채널 스타일은 섀도 DOM 안에 넣음
json.dump(X, open(DATA/'derived.json', 'w'), ensure_ascii=False, indent=1)
for f in ('edit.js',):
    if (SRC/f).exists(): shutil.copy(SRC/f, OUT/'js'/f)
for f in ('edit.css',):
    if (SRC/f).exists(): shutil.copy(SRC/f, OUT/'css'/f)
(OUT/'edit').mkdir(exist_ok=True); (OUT/'edit/index.html').write_text(home(edit=True).replace('<body', '<body' + BODY_ATTR, 1).replace('<main>', '<main id="main">', 1), encoding='utf-8')
if (SRC/'design.html').exists():
    (OUT/'design').mkdir(exist_ok=True); (OUT/'design/index.html').write_text((SRC/'design.html').read_text(encoding='utf-8'), encoding='utf-8')
(OUT/'edit.html').write_text('<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=edit/"><title>편집으로 이동</title>', encoding='utf-8')
for name, fn in [('index.html', home), ('works.html', works), ('tools.html', tools), ('resume.html', resume)]:
    (OUT/name).write_text(fn().replace('<body', '<body' + BODY_ATTR, 1).replace('<main>', '<main id="main">', 1), encoding='utf-8')   # 본문 바로가기(P50) 목적지
if (OUT/'about.html').exists(): (OUT/'about.html').write_text('<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=resume.html"><title>이력서로 이동</title>', encoding='utf-8')
(OUT/'.nojekyll').write_text('')
# 작품별 공유 페이지(카톡·슬랙 미리보기용) — 열면 상영관으로 이동
(OUT/'w').mkdir(exist_ok=True)
for old in (OUT/'w').glob('*.html'): old.unlink()
for w in W:
    if not has_media(w): continue
    c = w.get('copy') or {}; m = w.get('media') or {}; og = m.get('poster16') or poster(w)
    desc = c.get('one') or w.get('type') or ''
    (OUT/'w'/f"{w['id']}.html").write_text(f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>{e(w["title"])} — Hansy</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{SITE}works.html?w={e(w["id"])}">
<meta property="og:title" content="{e(w["title"])} — 김한결 Hansy"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}{e(og)}"><meta property="og:type" content="video.other"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=../works.html?w={e(w["id"])}"></head><body><a href="../works.html?w={e(w["id"])}">{e(w["title"])}</a><script>location.replace('../works.html?w={e(w["id"])}'+(location.search?'&'+location.search.slice(1):''))</script></body></html>''', encoding='utf-8')
urls = ['', 'works.html', 'tools.html', 'resume.html'] + [f"w/{w['id']}.html" for w in W if has_media(w)]
(OUT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{u}</loc></url>' for u in urls) + '</urlset>\n', encoding='utf-8')
(OUT/'robots.txt').write_text(f'User-agent: *\nDisallow: /edit/\nDisallow: /design/\nDisallow: /upload/\nSitemap: {SITE}sitemap.xml\n', encoding='utf-8')
(OUT/'404.html').write_text(head('페이지를 찾을 수 없음 — Hansy', '김한결 포트폴리오', '404.html').replace('href="css/site.css"', 'href="/css/site.css"') + f'''<body{BODY_ATTR}><main><div class="wrap sec"><h1 class="pg-h">페이지를 찾을 수 없습니다</h1><p><a class="btn" href="/">홈으로</a></p></div></main></body></html>''', encoding='utf-8')
def files(w):
    m = w.get('media') or {}
    yield poster(w)
    for v in m.get('videos') or []: yield v.get('hd'); yield v.get('sd')
    for i in m.get('images') or []: yield i.get('src')
missing = [(w['id'], p) for w in W for p in files(w) if p and not str(p).startswith('http') and not (OUT/p).exists()]
print('built', len(W), 'works; media-less:', [w['id'] for w in W if not has_media(w)], '; missing files:', missing[:10])
