// 페이지·상영관 콘솔 오류 + 홈 묶음 동작 점검 — check.py 가 부름. 단독: node src/check.js <주소>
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
  const jobs = [...pages.map(p => () => open(p, false)), ...pages.map(p => () => open(p, true)), () => open('index.html', false, deck)];
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
  await b.close(); console.log('오류', errs.length); errs.slice(0, 20).forEach(e => console.log(' ', e)); process.exit(errs.length ? 1 : 0);
})();
