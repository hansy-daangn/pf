// 페이지·상영관 콘솔 오류 + 홈 묶음·갤러리·도구 체험판 동작 점검 — check.py 가 부름. 단독: node src/check.js <주소>
const { chromium } = require('playwright');
(async () => {
  const B = process.argv[2], errs = [], b = await chromium.launch();
  const pages = ['index.html', 'works.html', 'tools.html', 'resume.html', 'works.html?w=td_declutter', 'works.html?w=nayeon-campaign', 'index.html?w=biz-interview&v=3', 'edit/', 'design/', 'naver/'];
  const open = async (path, mob, fn) => {
    const tag = (mob ? '모바일 ' : '') + path, c = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }), g = await c.newPage();
    g.on('pageerror', e => errs.push(`${tag} ${e.message}`));
    g.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(`${tag} console: ${m.text()}`));
    g.on('response', r => r.status() >= 400 && r.url().startsWith(B) && !r.url().includes('/api/') && errs.push(`${tag} ${r.status()} ${r.url()}`));
    try { await g.goto(B + path, { waitUntil: 'domcontentloaded' }); await g.waitForTimeout(1500); if (fn) await fn(g, m => errs.push(`${tag} ${m}`)); } catch (e) { errs.push(`${tag} ${e.message.split('\n')[0]}`); }
    await c.close();
  };
  const deck = async (g, bad) => {   // 묶음: 올리면 펼쳐지고, 누르면 그 편이 상영관에서 열리는지
    const f = g.locator('.fan:not(.flip)').first(), gap = () => f.evaluate(n => { const r = [...n.querySelectorAll('.fc')].map(x => x.getBoundingClientRect().left); return r[r.length - 1] - r[0]; });
    if (!await f.count()) return bad('묶음 없음');
    const a = await gap(); await g.hover('.fan:not(.flip) .fc[data-i="0"]'); await g.waitForTimeout(900); const z = await gap();
    if (!(z > a + 4)) bad(`호버해도 안 펼쳐짐 ${a} → ${z}`);
    await g.click('.fan:not(.flip) .fc[data-i="0"]'); await g.waitForTimeout(900); if (!await g.locator('.theater.on').count()) bad('눌러도 상영관이 안 열림');
  };
  const flip = async (g, bad) => {   // 홈 찐당근: 올리면 재생, 화살표로 두 편을 오감 · 빵집: 장면 단추
    const on = () => g.evaluate(() => { const f = document.querySelector('.flip'); return { play: [...f.querySelectorAll('video')].some(v => !v.paused), nx: getComputedStyle(f.querySelector('.ar.n')).visibility + getComputedStyle(f.querySelector('.ar.n')).display + f.querySelector('.ar.n').hidden, pv: f.querySelector('.ar.p').hidden }; });
    if (!await g.locator('.flip').count()) return bad('찐당근 큰 칸 없음'); await g.hover('.flip'); await g.waitForTimeout(1500); if (!(await on()).play) bad('찐당근에 올려도 재생 안 됨');
    await g.click('.flip .ar.n'); await g.waitForTimeout(700); if (!await g.locator('.flip .ar.p').isVisible()) bad('단골 편에 왼쪽 화살표 없음'); await g.click('.flip .ar.p'); await g.waitForTimeout(600); if (!await g.locator('.flip .ar.n').isVisible()) bad('후기 편으로 안 돌아옴');
    const m = g.locator('.mkw'); if (!await m.count()) return bad('빵집 구역 없음'); await m.scrollIntoViewIfNeeded(); await g.waitForTimeout(600); const src = () => g.evaluate(() => [...document.querySelectorAll('.mkw img')].map(i => i.getAttribute('src')).join()), x = await src(); await m.locator('button').nth(1).click(); await g.waitForTimeout(600); if (await src() === x) bad('빵집 장면이 안 바뀜');
  };
  const gal = async (g, bad) => {   // 작업 탭: 전부 보이고, 올린 것만 또렷 + 재생, 누르면 상영관, 거르기
    const w = t => g.waitForTimeout(t), n = await g.locator('#gal .gc').count(); if (n < 40) bad(`칸이 적음 ${n}`);
    const c = g.locator('#gal .gc').nth(2); await c.hover(); await w(1300); const h = await g.evaluate(() => ({ play: [...document.querySelectorAll('#gal video')].filter(v => !v.paused).length, foc: document.querySelector('#gal').classList.contains('foc') })); if (h.play !== 1 || !h.foc) bad(`올려도 안 도드라짐 ${JSON.stringify(h)}`);
    await c.click(); await w(900); if (!await g.locator('.theater.on').count()) bad('눌러도 상영관이 안 열림'); await g.keyboard.press('Escape'); await w(700); if (await g.locator('.theater.on').count()) bad('상영관이 안 닫힘');
    await g.locator('#gal .gf button').nth(1).click(); await w(400); const k = await g.locator('#gal .gc:not([hidden])').count(); if (!k || k >= n) bad(`거르기 안 됨 ${k}/${n}`);
  };
  const tl = async (g, bad) => {   // 도구 탭: 전부 보임 → 시연 → 직접 써 보기 → Esc 두 번
    const w = t => g.waitForTimeout(t), n = await g.locator('#gal .gc').count(); if (n < 5) bad(`도구 칸이 적음 ${n}`); await g.locator('#gal .gc').first().click(); await w(900); if (!await g.locator('.tv:not([hidden]) h2').count()) bad('시연 화면이 안 열림');
    await g.click('.tv .go'); await w(1200); if (!await g.locator('.tv .try iframe').count()) bad('체험판이 안 열림'); await g.keyboard.press('Escape'); await w(800); if (await g.locator('.tv .try').count()) bad('Esc로 체험판이 안 닫힘'); await g.keyboard.press('Escape'); await w(700); if (await g.locator('.tv:not([hidden])').count()) bad('Esc로 전체 도구로 안 돌아감');
  };
  const jobs = [...pages.map(p => () => open(p, false)), ...pages.map(p => () => open(p, true)), () => open('index.html', false, deck), () => open('index.html', false, flip), () => open('works.html', false, gal), () => open('tools.html', false, tl)];
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await b.close(); console.log('오류', errs.length); errs.slice(0, 20).forEach(e => console.log(' ', e)); process.exit(errs.length ? 1 : 0);
})();
