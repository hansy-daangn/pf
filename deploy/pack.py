"""사이트 폴더 → Cloudflare 정적 자산 목록. 사용: python3 deploy/pack.py <사이트 폴더> <출력 폴더>
출력: manifest.json(올릴 목록) · files.json(해시 → 실제 파일) · meta.js(워커가 읽는 영상 크기·조각 정보) · parts/(큰 영상 조각)"""
import hashlib, json, mimetypes, pathlib, sys
root, out = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True); (out / 'parts').mkdir(exist_ok=True)
SKIP = {'.git', '.github', '.claude', '.cache', 'masters', 'deploy', 'node_modules', '.gitignore', '.nojekyll', 'CLAUDE.md', 'skills-lock.json', '__pycache__'}
ROOT_SKIP = {'src', 'docs', 'tools', 'README.md'}   # 사이트가 쓰지 않는 소스·문서는 올리지 않음
LIMIT, CHUNK = 25 * 1024 * 1024, 4 * 1024 * 1024   # 영상은 8MB부터 4MB씩 나눔 → 구간 이동 때 앞부분을 헛되이 읽지 않음
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.py': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.xml': 'application/xml'}
man, files, parts, sizes = {}, {}, {}, {}
def add(rel, path, data, mime):
    h = hashlib.sha256(data + mime.encode()).hexdigest()[:32]
    man['/' + rel] = {'hash': h, 'size': len(data)}; files[h] = [str(path), mime]
for f in sorted(root.rglob('*')):
    rel = f.relative_to(root)
    if not f.is_file() or SKIP & set(rel.parts) or rel.parts[0] in ROOT_SKIP: continue
    data = f.read_bytes(); mime = MIME.get(f.suffix.lower()) or mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    rel = rel.as_posix()
    if len(data) > LIMIT or (mime.startswith('video/') and len(data) > 2 * CHUNK):
        ps = []
        for i in range(0, len(data), CHUNK):
            pf = out / 'parts' / (rel.replace('/', '__') + f'.p{i // CHUNK}'); pf.write_bytes(data[i:i + CHUNK])
            add(rel + f'.p{i // CHUNK}', pf, data[i:i + CHUNK], 'application/octet-stream'); ps.append(len(data[i:i + CHUNK]))
        parts[rel] = {'size': len(data), 'type': mime, 'etag': hashlib.sha256(data).hexdigest()[:16], 'parts': ps}
    else:
        add(rel, f, data, mime)
        if f.suffix.lower() in ('.mp4', '.webm', '.mov', '.m4a', '.mp3'): sizes[rel] = len(data)
json.dump(man, open(out / 'manifest.json', 'w'), ensure_ascii=False); json.dump(files, open(out / 'files.json', 'w'), ensure_ascii=False)
(out / 'meta.js').write_text('export const PARTS = ' + json.dumps(parts) + ';\nexport const SIZES = ' + json.dumps(sizes) + ';\n')
print(len(man), '개', round(sum(v['size'] for v in man.values()) / 1e6), 'MB · 조각낸 영상', len(parts))
