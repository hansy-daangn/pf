"""옛 GitHub Pages 주소 → 새 주소로 넘기는 페이지만 만든다. 사용: python3 deploy/redirect.py <출력 폴더>
경로·?w=·#k= 를 그대로 옮긴다. 파일 자체(영상·이미지·json)의 옛 주소는 404가 되고, 브라우저로 열면 404 페이지가 새 주소로 넘긴다."""
import html, pathlib, sys
SITE, BASE = 'https://pf.hansy-dawn.workers.dev/', '/pf/'
root, out = pathlib.Path(__file__).resolve().parents[1], pathlib.Path(sys.argv[1])
def page(to):
    return f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>주소가 바뀌었습니다 — 김한결 Hansy</title><meta name="robots" content="noindex"><link rel="canonical" href="{html.escape(to)}">
<script>(function(){{var p=location.pathname;if(p.indexOf('{BASE}')===0)p=p.slice({len(BASE)});else p=p.replace(/^\\//,'');location.replace('{SITE}'+p+location.search+location.hash)}})()</script>
<noscript><meta http-equiv="refresh" content="0;url={html.escape(to)}"></noscript></head><body><p>포트폴리오 주소가 바뀌었습니다. <a href="{html.escape(to)}">새 주소로 가기</a></p></body></html>
'''
SKIP = {'.git', '.github', '.claude', 'masters', 'deploy', 'docs', 'src', 'tools', 'node_modules'}
n = 0
for f in root.rglob('*.html'):
    rel = f.relative_to(root)
    if SKIP & set(rel.parts) or out.resolve() in f.resolve().parents: continue
    to = rel.as_posix(); to = to[:-10] if to.endswith('index.html') else to
    (out / rel).parent.mkdir(parents=True, exist_ok=True); (out / rel).write_text(page(SITE + to), encoding='utf-8'); n += 1
(out / '404.html').write_text(page(SITE), encoding='utf-8'); (out / '.nojekyll').write_text('')
print('넘김 페이지', n)
