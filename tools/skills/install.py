#!/usr/bin/env python3
"""디자인 스킬 설치·갱신 — 공개 저장소를 받아 .claude/skills/ 로 복사.
  python3 tools/skills/install.py                전부(가벼운 판: 200KB 넘는 이미지·글꼴·데모 제외)
  python3 tools/skills/install.py taste-skill    고른 것만
  python3 tools/skills/install.py --full taste-skill archify huashu-design    제외 없이 전체판(깃에는 올리지 말 것)
  --src <폴더>  이미 받아 둔 <owner>__<repo> 폴더를 씀
안전: SKILL.md 의 hooks:(자동 실행)·allowed-tools:(자동 승인) 는 지우고 넣음. 라이선스 파일을 함께 복사."""
import pathlib, re, shutil, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / '.claude/skills'
EMIL = 'emil-design-eng animate animation-performance animation-vocabulary apple-design ask-emil break-ui choreograph find-animation-opportunities fix-layout-shift gestures improve-animations interrupt-ui learn-taste pick-ui-library prototype remove-animations review-animations ui-research'.split()
S = {  # 이름: (저장소, 저장소 안 경로, 가벼운 판에서 뺄 폴더)
 'unslop': ('heydamir/unslop', 'skills/unslop', []),
 'taste-skill': ('Leonxlnx/taste-skill', 'skills/taste-skill', ['assets']),   # assets(88MB)는 kit 작업 방식에서만 씀 → 필요하면 --full
 'impeccable': ('pbakaus/impeccable', '.claude/skills/impeccable', []),
 'make-interfaces-feel-better': ('jakubkrehel/make-interfaces-feel-better', 'skills/make-interfaces-feel-better', []),
 'web-design-guidelines': ('vercel-labs/agent-skills', 'skills/web-design-guidelines', []),
 'ui-ux-pro-max': ('nextlevelbuilder/ui-ux-pro-max-skill', '.claude/skills/ui-ux-pro-max', []),
 **{n: ('uizze/uizze', f'skills/{n}', []) for n in ('uizze-ui', 'ui-radar', 'anti-ui-slop', 'ui-design', 'image-to-ui')},
 **{n: ('emilkowalski/skills', f'skills/{n}', []) for n in EMIL},
 'archify': ('tt-a1i/archify', 'archify', ['modules/code-analysis']),
 'diagram-design': ('cathrynlavery/diagram-design', 'skills/diagram-design', []),
 'hallmark': ('Nutlope/hallmark', 'skills/hallmark', []),
 'clone-website': ('JCodesMore/ai-website-cloner-template', '.agents/skills/clone-website', []),
 'frontend-slides': ('zarazhangrui/frontend-slides', 'plugins/frontend-slides/skills/frontend-slides', []),
 'huashu-design': ('alchaincyf/huashu-design', '', ['assets', 'demos', '.git', '.github', 'node_modules']),
 **{n: ('google-labs-code/stitch-skills', f'plugins/stitch-utilities/skills/{n}', []) for n in ('taste-design', 'design-md', 'enhance-prompt')},
}
MEDIA = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov', '.mp3', '.wav', '.woff', '.woff2', '.ttf', '.otf', '.pdf', '.zip'}
def clean(p):
    t = p.read_text(encoding='utf-8'); m = re.match(r'---\n(.*?)\n---\n', t, re.S)
    if not m: return
    out, skip = [], False
    for line in m.group(1).split('\n'):
        if re.match(r'(hooks|allowed-tools):', line): skip = True; continue
        if skip and (line.startswith((' ', '\t', '-')) or not line.strip()): continue
        skip = False; out.append(line)
    p.write_text('---\n' + '\n'.join(out) + '\n---\n' + t[m.end():], encoding='utf-8')
a = sys.argv[1:]; full = '--full' in a; src = pathlib.Path(a[a.index('--src') + 1]).resolve() if '--src' in a else None
want = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] != '--src')] or list(S)
tmp = src or pathlib.Path(tempfile.mkdtemp())
for n in want:
    repo, path, drop = S[n]; d = tmp / repo.replace('/', '__')
    if not d.exists(): subprocess.run(['git', 'clone', '-q', '--depth', '1', f'https://github.com/{repo}', str(d)], check=True)
    s = d / path; o = OUT / n
    def ig(folder, names, s=s, drop=drop):
        r = set()
        for x in names:
            f = pathlib.Path(folder) / x; rel = f.relative_to(s).as_posix()
            if x in ('.git', 'node_modules', '__pycache__') or f.is_symlink() or (not full and (rel in drop or (f.is_file() and f.suffix.lower() in MEDIA and f.stat().st_size > 200_000))): r.add(x)
        return r
    if o.exists(): shutil.rmtree(o)
    shutil.copytree(s, o, ignore=ig); clean(o / 'SKILL.md')
    for l in d.glob('LICENSE*'): 
        if not (o / l.name).exists(): shutil.copy(l, o / l.name)
    ver = subprocess.run(['git', '-C', str(d), 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    (o / '.source').write_text(f'https://github.com/{repo} {path} @{ver}{"" if full else " (가벼운 판)" if drop else ""}\n', encoding='utf-8')
    print(n, ver)
