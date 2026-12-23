#!/usr/bin/env python3
"""AI 생성 결과를 프롬프트·첨부와 함께 작품에 넣는다.
  python3 src/gen_add.py <작품 id> <폴더> [모델 이름]
폴더 규칙(이름이 같으면 한 묶음):
  a.png | a.mp4            결과
  a.txt                    그때 쓴 프롬프트(없으면 폴더의 prompt.txt)
  a.ref1.png, a.ref2.jpg   함께 넣은 첨부
결과는 assets/gen/<작품 id>/ 에 가볍게 저장되고 data/gen.json 에 적힌다. 같은 이름을 다시 넣으면 바뀐다. 상영관 정보 맨 아래에 보인다."""
import json, pathlib, re, subprocess, sys, time

R = pathlib.Path(__file__).resolve().parent.parent
IMG, VID = {'.png', '.jpg', '.jpeg', '.webp'}, {'.mp4', '.mov', '.webm'}


def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)


def img(s, o): ff('-i', s, '-frames:v', '1', '-vf', "scale='min(1080,iw)':-2", '-c:v', 'libwebp', '-quality', '82', o)


def size(f):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', str(f)], text=True)
    return [int(x) for x in out.strip().split('x')[:2]]


def main(wid, folder, model=''):
    if wid not in {w['id'] for w in json.load(open(R / 'data/works.json'))}: sys.exit(f'작품 id가 없음: {wid}')
    D = pathlib.Path(folder).resolve(); J = R / 'data/gen.json'; G = json.load(open(J)) if J.exists() else {}
    L = G.setdefault(wid, []); O = R / 'assets/gen' / wid; O.mkdir(parents=True, exist_ok=True)
    common = (D / 'prompt.txt').read_text('utf-8').strip() if (D / 'prompt.txt').exists() else ''; n = 0
    for f in sorted(D.iterdir()):
        ext = f.suffix.lower()
        if ext not in IMG | VID or re.search(r'\.ref\d+$', f.stem): continue
        t = f.with_suffix('.txt'); prompt = t.read_text('utf-8').strip() if t.exists() else common
        if not prompt: print('프롬프트가 없어 건너뜀:', f.name); continue
        slug = re.sub(r'[^\w가-힣-]+', '-', f.stem).strip('-')
        g = {'src': '', 'w': 0, 'h': 0, 'model': model or '모델 미기록', 'date': time.strftime('%Y-%m-%d', time.localtime(f.stat().st_mtime)), 'prompt': prompt}
        if ext in VID:
            out, th = O / f'{slug}.mp4', O / f'{slug}.webp'
            ff('-i', f, '-vf', "scale='min(720,iw)':-2", '-c:v', 'libx264', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', out); img(f, th); g['thumb'] = str(th.relative_to(R))
        else: out = O / f'{slug}.webp'; img(f, out)
        g['src'] = str(out.relative_to(R)); g['w'], g['h'] = size(out); refs = []
        for r in sorted(D.iterdir()):
            m = re.fullmatch(re.escape(f.stem) + r'\.ref(\d+)', r.stem)
            if m and r.suffix.lower() in IMG: o = O / f'{slug}.ref{m[1]}.webp'; img(r, o); refs.append(str(o.relative_to(R)))
        if refs: g['refs'] = refs
        L[:] = [x for x in L if x['src'] != g['src']] + [g]; n += 1
    json.dump(G, open(J, 'w'), ensure_ascii=False, indent=1); print(f'{wid}: {n}개 넣음(모두 {len(L)}개). 이제 python3 src/build.py')


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    main(*sys.argv[1:4])
