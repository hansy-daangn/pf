// 페이지·상영관 콘솔 오류 + 홈 묶음·갤러리·도구 체험판 동작 점검 — check.py 가 부름. 단독: node src/check.js <주소>
const { chromium } = require('playwright');
(async () => {
  const B = process.argv[2], errs = [], b = await chromium.launch();
  const pages = ['index.html', 'works.html', 'tools.html', 'works.html?w=td_declutter', 'works.html?w=nayeon-campaign', 'index.html?w=biz-interview&v=3', 'edit/', 'design/', 'naver/'];
  const open = async (path, mob, fn) => {
    const tag = (mob ? '모바일 ' : '') + path, c = await b.newContext(mob ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }), g = await c.newPage();
    g.on('pageerror', e => errs.push(`${tag} ${e.message}`));
    g.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errs.push(`${tag} console: ${m.text()}`));
    g.on('response', r => r.status() >= 400 && r.url().startsWith(B) && !r.url().includes('/api/') && errs.push(`${tag} ${r.status()} ${r.url()}`));
    try { await g.goto(B + path, { waitUntil: 'domcontentloaded' }); await g.waitForTimeout(1500); if (fn) await fn(g, m => errs.push(`${tag} ${m}`)); } catch (e) { errs.push(`${tag} ${e.message.split('\n')[0]}`); }
    await c.close();
  };
  const home = async (g, bad) => {   // 첫 화면(소개 + 주요 역량) · 역량끼리 위아래 선이 같음 · 묶음은 모두 같은 틀 · AI 과정 · 종류별 줄
    const h = await g.evaluate(() => ({ me: document.querySelectorAll('.me .info dd').length, h1: (document.querySelector('.me h1') || {}).textContent, pk: [...document.querySelectorAll('.pk .sg')].filter(e => e.offsetWidth).map(g => { const r = [...g.querySelectorAll('.pc')].map(e => e.getBoundingClientRect()); return [Math.round(Math.min(...r.map(x => x.top))), Math.round(Math.max(...r.map(x => x.bottom)))].join('-'); }), im: document.querySelectorAll('.ig a').length, wide: document.documentElement.scrollWidth, dk: [...document.querySelectorAll('.dk')].map(d => [...d.querySelector('.bx').children].map(e => e.className).join('+') + d.querySelectorAll('.fan .fc').length), kr: [...document.querySelectorAll('.kr')].map(r => r.querySelectorAll('.pc').length), nav: document.querySelectorAll('.nav a').length, junk: /쇼릴|HANSY|마케팅 디자이너|마케팅 디자인 파트|이력서|군필|병장|입사|Veo/.test(document.body.innerText) }));
    if (h.me < 4 || !h.h1) bad(`소개가 비어 있음 ${JSON.stringify(h.me)}`); if (h.pk.length < 3 || new Set(h.pk).size !== 1 || +h.pk[0].split('-')[1] > 950) bad(`주요 역량이 첫 화면을 넘거나 줄이 안 맞음 ${h.pk}`); if (h.im < 30) bad(`이미지가 빠짐 ${h.im}`); if (h.wide > 1440) bad(`옆으로 넘침 ${h.wide}`); if (h.dk.length < 5 || new Set(h.dk.map(x => x.replace(/\d+$/, ''))).size !== 1) bad(`묶음 틀이 서로 다름 ${h.dk}`);
    if (h.kr.length !== 5 || Math.min(...h.kr) < 2) bad(`종류별 줄 ${h.kr}`); if (h.nav !== 4) bad(`상단에 로고와 탭 세 개 말고 다른 것이 있음 ${h.nav}`); if (h.junk) bad('뺀 글이 다시 보임');
    const m = g.locator('.mk'); await m.scrollIntoViewIfNeeded(); await g.waitForTimeout(500); const src = () => g.evaluate(() => [...document.querySelectorAll('.mk .bx:not(.cp) img')].map(i => i.getAttribute('src')).join()), x = await src(); await m.locator('.ch button').nth(1).click(); await g.waitForTimeout(500); if (await src() === x) bad('AI 과정 장면이 안 바뀜');
  };
  const fan = async (g, bad) => {   // 겹친 카드: 한 장마다 넉넉히 보이고, 그 자리에 올리면 바로 그 카드가 맨 앞으로 · 누르면 그 편이 열림
    const n = await g.locator('.fan').count();
    for (let k = 0; k < n; k++) {
      const f = g.locator('.fan').nth(k); await f.scrollIntoViewIfNeeded(); await g.waitForTimeout(150);
      const c = await f.evaluate(e => { const r = e.getBoundingClientRect(), a = [...e.querySelectorAll('.fc')]; return { id: e.dataset.deck, n: a.length, l: r.left, w: a[a.length - 1].offsetLeft + a[0].offsetWidth, st: a[1].offsetLeft - a[0].offsetLeft, y: r.top + a[0].querySelector('.fa').offsetHeight / 2 }; });
      if (c.st < 90) bad(`${c.id}: 카드가 너무 겹침 ${Math.round(c.st)}px`);
      const seen = new Set(), xs = Array.from({ length: c.n * 3 }, (_, i) => c.l + c.w * (i + .5) / (c.n * 3)); await g.mouse.move(5, 5);
      for (const x of [...xs, ...xs.slice().reverse()]) {   // 왼쪽 → 오른쪽 → 왼쪽으로 훑으며: 눈에 보이던 카드 = 고른 카드
        const see = await g.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), c = e && e.closest('.fc'); return c ? +c.dataset.i : -1; }, [x, c.y]); await g.mouse.move(x, c.y); await g.waitForTimeout(30);
        const at = await f.evaluate(e => { const x = e.querySelector('.fc.at'); return x ? +x.dataset.i : -1; }); seen.add(at); if (see >= 0 && see !== at) bad(`${c.id}: ${see + 1}번째 카드에 올렸는데 ${at + 1}번째가 나옴`);
      }
      if (seen.size !== c.n) bad(`${c.id}: 올려 볼 수 없는 카드가 있음 ${[...seen]}`);
    }
    const f = g.locator('.fan[data-deck="open"]'); await f.scrollIntoViewIfNeeded(); await g.waitForTimeout(200); const q = await f.evaluate(e => { const r = e.getBoundingClientRect(), a = e.querySelectorAll('.fc'); return [r.left + a[3].offsetLeft + a[3].offsetWidth - 40, r.top + 160]; }); await g.mouse.move(q[0], q[1]); await g.waitForTimeout(1500); if (await f.evaluate(e => [...e.querySelectorAll('video')].filter(v => !v.paused).length) !== 1) bad('카드에 올려도 재생이 안 됨');
    const pt = await f.evaluate(e => +e.querySelector('.fc.at').dataset.i); await g.mouse.click(q[0], q[1]); await g.waitForTimeout(900); if (!await g.locator('.theater.on').count() || !g.url().includes(`v=${pt}`)) bad(`눌러도 그 편이 안 열림 ${pt} ${g.url()}`);
  };
  const pick = async (g, bad) => {   // 고르기 화면: 시안 → 되돌리기 → 글 누르기 → 다른 안 → 디자인
    const F = () => g.frames().find(f => f !== g.mainFrame()), w = t => g.waitForTimeout(t); await w(1200); const n = await g.locator('[data-set]').count(); if (n < 5) return bad(`시안이 적음 ${n}`);
    await g.locator('[data-set="3"]').click(); await w(600); if (await F().evaluate(() => document.body.dataset.tone) !== '4') bad('시안을 눌러도 안 바뀜'); await g.click('#undo'); await w(400); if (await F().evaluate(() => document.body.dataset.tone) !== '1') bad('되돌리기 안 됨');
    await g.click('#t-say'); await w(300); await F().locator('h1[data-t="hero"]').click(); await w(500); const a = await F().locator('h1').first().textContent(); if (await g.locator('.w.on').getAttribute('data-w') !== 'hero') bad('글을 눌러도 안이 안 열림'); await g.locator('.w.on .op').nth(1).click(); await w(400); if (await F().locator('h1').first().textContent() === a) bad('다른 안을 골라도 글이 안 바뀜');
    await g.click('#t-pick'); await w(300); await g.locator('[data-k="fan"][data-v="2"]').click(); await w(500); if (await F().evaluate(() => document.body.dataset.fan) !== '2') bad('디자인이 안 바뀜');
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
  const jobs = [...pages.map(p => () => open(p, false)), ...pages.map(p => () => open(p, true)), () => open('index.html', false, home), () => open('index.html', false, fan), () => open('design/', false, pick), () => open('works.html', false, gal), () => open('tools.html', false, tl)];
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await b.close(); console.log('오류', errs.length); errs.slice(0, 20).forEach(e => console.log(' ', e)); process.exit(errs.length ? 1 : 0);
})();
