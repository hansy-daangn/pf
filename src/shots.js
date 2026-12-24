// 고르기 화면(/design/)의 보기 그림 — 시안과 디자인 선택지를 실제 화면으로 찍어 assets/pick/ 에 저장
// python3 -m http.server 8123 을 켠 뒤: node src/shots.js [http://127.0.0.1:8123/] [이름 일부, 예: '^set|^cs'] (디자인을 바꿨을 때만, 전체 약 1분)
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const base = process.argv[2] || 'http://127.0.0.1:8123/', only = new RegExp(process.argv[3] || '.'), R = __dirname + '/../', out = R + 'assets/pick/', D = JSON.parse(fs.readFileSync(R + 'data/design.json'));
const PAGE = { home: 'index.html', works: 'works.html', theater: 'works.html?w=bakery-vlog' };
// 달라지는 곳만 크게: [기준이 되는 곳, 찍을 폭(px), 왼쪽 끝에서 얼마나, 위에서 얼마나]
const FAN = '.dk:nth-of-type(2) .fan', CLIP = { face: ['.me .hi', 480, -10, -10], tel: ['.me .hi', 480, -10, -10], fan: [FAN, 1040, -20, -60], tilt: [FAN, 700, -20, -20], epn: [FAN, 520, -20, 150], vbs: [FAN, 520, -20, 150], drl: ['.dk:nth-of-type(2)', 640, -20, -20], cs: ['.pk .pc', 560, -10, 60], tlv: ['.me .info', 760, -20, -20], gcap: ['#gal .gc:nth-of-type(1)', 640, -10, 110], gsize: ['#gal', 1440, -60, 0] };
const PY = 'import sys,io\nfrom PIL import Image\nim=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB")\nw=int(sys.argv[2])\nim.resize((w,round(w*.625)),Image.LANCZOS).save(sys.argv[1],quality=80,method=6)';
const jobs = D.sets.map(s => ({ f: `set_${s.id}`, page: 'home', pick: s.pick, say: s.say, w: 760 }));
for (const [k, m] of Object.entries(D.modules)) for (const v of m.th || []) jobs.push({ f: `${k}_${v}`, page: m.page, sel: m.sel, pick: { [k]: v }, say: {}, w: 380 });
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), q = jobs.filter(j => only.test(j.f)), bad = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    for (let j; (j = q.shift());) {
      const g = await c.newPage(), th = j.page === 'theater';
      try {
        await g.goto(base + PAGE[j.page], { waitUntil: 'load' }); await g.waitForTimeout(500);
        await g.evaluate(j => postMessage({ pf: 'design', pick: j.pick, say: j.say, at: j.page === 'theater' ? '' : j.sel }, location.origin), j);
        await g.waitForTimeout(1100); await g.evaluate(() => document.fonts.ready);
        let clip = { x: 0, y: 0, width: 1440, height: 900 };
        const k = j.f.replace(/_\d+$/, ''), C = CLIP[k];
        if (C) { const r = await g.locator(C[0]).first().boundingBox(), h = C[1] * .625; clip = { x: Math.min(Math.max(0, r.x + C[2]), 1440 - C[1]), y: Math.min(Math.max(0, r.y + C[3] + (C[4] || 0)), 900 - h), width: C[1], height: h }; }
        if (th) {
          const r = await g.locator(j.sel).boundingBox(); clip = { x: r.x, y: r.y, width: r.width, height: r.width * .625 };
          if (j.f.startsWith('hwv')) { const h = await g.locator('.theater .hw').boundingBox(); clip.y = Math.min(h.y - 12, 900 - clip.height); }
        }
        execFileSync('python3', ['-c', PY, `${out}${j.f}.webp`, String(j.w)], { input: await g.screenshot({ clip }) });
      } catch (e) { bad.push(`${j.f}: ${e.message.split('\n')[0]}`); }
      await g.close();
    }
  }));
  await b.close();
  const keep = new Set(jobs.map(j => j.f + '.webp')), old = fs.readdirSync(out).filter(f => !keep.has(f));
  console.log(`${jobs.length}장`, bad.length ? bad : '모두 찍음', old.length ? `안 쓰는 그림: ${old.join(' ')}` : '');
})();
