#!/usr/bin/env python3
"""배포 전 점검 — python src/check.py
1) 게시 용량(Cloudflare 정적 자산: 파일 2만 개·개당 25MB, 큰 영상은 deploy/pack.py 가 나눔)  2) works.json이 가리키는 파일 누락  3) 페이지·상영관 콘솔 오류(데스크톱·모바일)
"""
import json, os, pathlib, subprocess, sys, threading, http.server, socketserver, functools
REPO = pathlib.Path(__file__).resolve().parent.parent
skip = {'.git', '.claude', 'masters', 'node_modules', '.cache'}
pub = [f for f in REPO.rglob('*') if f.is_file() and not (set(f.relative_to(REPO).parts) & skip)]
print(f'게시 파일 {len(pub)}개 / 20000 · {sum(f.stat().st_size for f in pub) / 1e6:.0f}MB')
W = json.load(open(REPO / 'data' / 'works.json'))
miss = []
for w in W:
    if w.get('grade', 3) > 2: continue
    m = w.get('media') or {}
    paths = [m.get(k) for k in ('poster', 'shot')] + [v.get(k) for v in m.get('videos') or [] for k in ('hd', 'sd')] + [i.get('src') for i in m.get('images') or []]
    for p in paths:
        if p and '/' in p and not p.startswith('http') and not (REPO / p).exists(): miss.append((w['id'], p))
print('누락 파일', len(miss), miss[:10])
if '--no-browser' in sys.argv: sys.exit(1 if miss else 0)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass   # 영상을 받다 끊는 것은 정상(다른 장면으로 넘어갈 때)
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=str(REPO))); threading.Thread(target=srv.serve_forever, daemon=True).start()
r = subprocess.run(['node', str(REPO / 'src/check.js'), f'http://127.0.0.1:{srv.server_port}/'], env=os.environ)   # 브라우저 점검(playwright) — 페이지를 동시에 열어 약 15초
sys.exit(1 if (r.returncode or miss) else 0)
