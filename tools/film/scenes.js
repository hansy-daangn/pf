// 도구별 시연 순서. cap() = 화면 옆에 뜨는 장면 이름(누르면 그 장면으로 이동)
const D = '/demos/', X = 'https://hansy-daangn.github.io/';
module.exports = {
  creativereporter: { url: D + 'cr-live/index.html', warm: 7500, poster: 1.2, before: async g => { await g.getByText('전체 목록', { exact: true }).first().click(); await g.waitForTimeout(2500); await g.locator('button:visible', { hasText: /^분석$/ }).first().click(); await g.waitForTimeout(1500); }, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    const dots = await g.evaluate(() => [...document.querySelectorAll('circle.qb')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }).filter(p => p[1] > 200 && p[1] < 640));
    const far = [...dots].sort((a, b) => b[0] - a[0])[0], up = [...dots].sort((a, b) => a[1] - b[1])[0];
    cap('효율 지도에서 튀는 소재 찾기'); await mv(up, 700); await sleep(700); await mv(dots[4], 500); await sleep(500); await mv(far, 800); await sleep(900);
    cap('누르면 소재 상세'); await click(far, 100); await sleep(1700); await wheel(420, 900); await sleep(900); await sleep(300);
    cap('전체 소재를 등급으로'); await click(g.locator('button:visible', { hasText: /^분석$/ }).first(), 600); await click(g.getByText('전체 목록', { exact: true }), 400); await wheel(-3000, 300); await sleep(700); await wheel(380, 900); await sleep(600);
    const gal = g.getByText('갤러리뷰', { exact: true }).first(); if (await gal.count()) { await wheel(-600, 400); cap('갤러리로 한눈에'); await click(gal, 600); await sleep(1800); } } },
  'previz-studio': { url: D + 'bakery-previz/index.html', slow: 5, warm: 7000, poster: 2.4, run: async ({ mv, click, drag, slide, cap, sleep }) => {
    cap('가게를 돌려 보며 자리 잡기'); await drag([700, 380], [960, 430], 1700, 'right'); await drag([960, 430], [720, 360], 1500, 'right'); await sleep(200);
    cap('폰 카메라 시점으로'); await click('#mCam', 700); await sleep(900);
    cap('렌즈·높이 맞추기'); await slide('#lens', .42, 1200); await slide('#hgt', .4, 1000); await sleep(400);
    cap('장면마다 구도 저장'); await click('button.shot >> nth=1', 700); await sleep(1100); await click('button.shot >> nth=2', 500); await sleep(1300); } },
  creativenamer: { url: X + 'Renamer/', w: 1440, warm: 4500, poster: .3, before: async g => { await g.evaluate(() => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return new Promise(r => c.toBlob(b => { const d = new DataTransfer(); ['최종_진짜최종.png', '배너 수정본(2).png', 'untitled-1.png'].forEach(n => d.items.add(new File([b], n, { type: 'image/png' }))); const t = [...document.querySelectorAll('*')].filter(e => /파일을 여기로 끌어오세요/.test(e.textContent)).pop(); ['dragenter', 'dragover', 'drop'].forEach(k => t.dispatchEvent(new DragEvent(k, { bubbles: true, cancelable: true, dataTransfer: d }))); r(); })); }); await g.waitForTimeout(1200); },
    run: async ({ g, mv, click, type, cap, sleep, wheel }) => {
      cap('제멋대로인 파일 이름'); await mv([560, 230], 700); await sleep(1500);
      cap('서비스만 고르면'); const j = g.locator('button.chip', { hasText: '알바' }).first(); await j.scrollIntoViewIfNeeded(); await sleep(400); await click(j, 700); await sleep(600);
      cap('소재명을 넣는 대로 규칙에 맞게'); const n = g.getByPlaceholder('소재명을 입력하세요'); await n.scrollIntoViewIfNeeded(); await click(n, 600); await type('겨울알바', 150); await sleep(500); await wheel(-900, 600); await mv([1100, 260], 600); await sleep(1500);
      cap('규칙 자체도 고칠 수 있음'); await click(g.getByText('네이밍 규칙', { exact: true }).first(), 700); await sleep(2000); } },
  karrotfield: { url: D + 'kf-live/index.html', warm: 5000, poster: 1, run: async ({ g, mv, click, type, cap, sleep, wheel }) => {
    cap('만들고 싶은 장면을 적고'); await click([600, 680], 700); await type('A cozy neighborhood bakery at sunrise, warm light', 32); await sleep(300);
    cap('모델을 고르면 값이 바로 계산'); await click([260, 723], 600); await sleep(900); await mv([300, 380], 500); await wheel(260, 600); await sleep(500); await g.keyboard.press('Escape'); await sleep(400);
    cap('결과를 열어 조건까지 확인'); await click([451, 180], 700); await sleep(1600); await g.keyboard.press('Escape'); await sleep(500);
    cap('같은 인물로 반복 생성 — AI Cast'); await click(g.getByText('AI Cast', { exact: true }).first(), 800); await sleep(2200); } },
  'hf-unlimited-runner': { url: D + 'hf-workspace/index.html', warm: 3500, poster: 2.2, run: async ({ g, mv, click, type, cap, sleep, wheel }) => {
    cap('라운드 결과를 훑고'); await mv([640, 600], 500); await wheel(560, 1100); await sleep(600);
    cap('크게 보며 평가'); const t = g.locator('button.thumb'); await click(t.nth(1), 600); await sleep(1100); await g.keyboard.press('ArrowRight'); await sleep(800); await g.keyboard.press('ArrowRight'); await sleep(800); await g.keyboard.press('Escape'); await sleep(400);
    cap('다음 라운드를 대기열에'); await wheel(-900, 700); await click('#genOpen', 700); await sleep(400); const ta = g.locator('textarea:visible').last(); await click(ta, 500); await type('plain backdrop, one prop, soft smile', 38); await sleep(500); await mv(g.getByText('대기열에 넣기').first(), 600); await sleep(1300); } },
  itempalette: { url: X + 'itempalette/', warm: 9000, poster: 5, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    cap('누구에게 보여 줄지 고르고'); await click(g.getByText('워너비 패피').first(), 700); await sleep(500);
    cap('테마를 누르면 매물 추천'); await click(g.locator('.v-tab').nth(2), 700); await sleep(700); await wheel(330, 800); await sleep(900); await click(g.locator('.v-tab').nth(0), 700).catch(() => { }); await sleep(1000);
    cap('표로 한눈에 비교'); await wheel(-600, 400); await g.evaluate(() => scrollTo(0, 0)); await click('#btn-matrix', 700); await sleep(1700);
    cap('실제 검색 데이터까지'); await click('#btn-data', 600); await sleep(1900); } },
  promptlibrary: { url: X + 'PromptLibrary/', warm: 4000, poster: 6, run: async ({ g, mv, click, slide, cap, sleep }) => {
    cap('묶음 하나로 프롬프트 완성'); await click(g.getByText('시네마틱 영상 세트').first(), 800); await sleep(1500);
    cap('빌더에서 하나씩 조립'); await click(g.getByText('빌더', { exact: true }).first(), 700); await sleep(700);
    for (const w of ['여자', '골든아워', '따뜻한 톤', '몽환적']) { const e = g.locator('button', { hasText: w }).first(); if (await e.count() && await e.isVisible()) { await click(e, 450); await sleep(150); } }
    cap('샷·렌즈도 밀어서'); const R = g.locator('input[type=range]'); const n = await R.count(); for (const i of [1, 4]) if (i < n) { const b = await R.nth(i).boundingBox(); if (b) { await mv([b.x + 6, b.y + b.height / 2], 500); await g.mouse.down(); await mv([b.x + b.width * .6, b.y + b.height / 2], 800); await g.mouse.up(); await sleep(300); } }
    await mv([800, 745], 600); await sleep(1500); } },
  'runner-prompt-studio': { url: D + 'runner-prompt-studio/index.html', warm: 3000, poster: 3, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    cap('조건을 고르면'); const c = t => g.locator('button.chip', { hasText: t }).first(); await click(c('20대 후반 남성'), 700); await sleep(500); await click(c('강변 보행로'), 600); await sleep(700);
    cap('문장과 규칙 검사가 바로 바뀜'); await mv([960, 520], 700); await sleep(1300); await click(c('얼굴 근접'), 700); await sleep(1300);
    cap('랜덤으로 새 조합'); await click('#shuffle', 700); await sleep(900); await click('#shuffle', 150); await sleep(900); await click('#shuffle', 150); await sleep(1500); } },
};
