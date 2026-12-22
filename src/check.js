// 페이지·상영관 콘솔 오류 + 홈 묶음·작업 채널·도구 체험판 동작 점검 — check.py 가 부름. 단독: node src/check.js <주소>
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
    const f = g.locator('.fan').first(), gap = () => f.evaluate(n => { const r = [...n.querySelectorAll('.fc')].map(x => x.getBoundingClientRect().left); return r[r.length - 1] - r[0]; });
    if (!await f.count()) return bad('묶음 없음');
    const a = await gap(); await g.hover('.fan .fc[data-i="0"]'); await g.waitForTimeout(900); const z = await gap();
    if (!(z > a + 4)) bad(`호버해도 안 펼쳐짐 ${a} → ${z}`);
    await g.click('.fan .fc[data-i="0"]'); await g.waitForTimeout(900); if (!await g.locator('.theater.on').count()) bad('눌러도 상영관이 안 열림');
  };
  const ch = async (g, bad) => {   // 작업 탭 채널: 넘기기 · 전체 보기 · 거르기 · 열기 · 뒤로 가기
    const S = () => g.evaluate(() => { const c = document.querySelector('#ch').ch; return { id: c.WK[c.cur].id, map: c.z.t < .5, play: [...document.querySelector('#ch').shadowRoot.querySelectorAll('video')].some(v => !v.paused) }; }), w = t => g.waitForTimeout(t);
    await w(1500); const a = await S(); if (a.map || !a.play) bad(`첫 작품이 재생되지 않음 ${JSON.stringify(a)}`);
    await g.keyboard.press('ArrowRight'); await w(900); const b = await S(); if (b.id === a.id) bad('다음 작품으로 안 넘어감');
    await g.keyboard.press(' '); await w(900); if (!(await S()).map) bad('전체 보기가 안 열림');
    await g.evaluate(() => document.querySelector('#ch').shadowRoot.querySelectorAll('.fl button')[3].click()); await w(700); await g.keyboard.press('Enter'); await w(1100); const d = await S(); if (d.map) bad('거른 뒤 작품이 안 열림');
    await g.goBack(); await w(900); if (!(await S()).map) bad('뒤로 가기가 전체 보기로 안 돌아감');
  };
  const tl = async (g, bad) => {   // 도구 탭: 직접 써 보기 → Esc
    const on = () => g.evaluate(() => document.querySelector('#ch').ch.tryOn); await g.waitForTimeout(2000); await g.keyboard.press('Enter'); await g.waitForTimeout(1500); if (!await on()) bad('체험판이 안 열림');
    await g.keyboard.press('Escape'); await g.waitForTimeout(900); if (await on()) bad('Esc로 체험판이 안 닫힘');
  };
  const jobs = [...pages.map(p => () => open(p, false)), ...pages.map(p => () => open(p, true)), () => open('index.html', false, deck), () => open('works.html', false, ch), () => open('tools.html', false, tl)];
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await b.close(); console.log('오류', errs.length); errs.slice(0, 20).forEach(e => console.log(' ', e)); process.exit(errs.length ? 1 : 0);
})();
