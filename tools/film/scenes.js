// 도구별 시연 순서. cap() = 화면 옆에 뜨는 장면 이름(누르면 그 장면으로 이동)
const D = '/demos/', X = 'https://hansy-daangn.github.io/';
module.exports = {
  creativereporter: { url: D + 'cr-live/index.html', w: 1440, warm: 7500, poster: 1.2, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    const dots = () => g.evaluate(() => [...document.querySelectorAll('circle.qb')].map(c => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }).filter(p => p[1] > 90 && p[1] < 860).sort((a, b) => b[0] - a[0]));
    cap('매체별 성과를 한 화면에서'); await mv([700, 300], 700); await sleep(900); await mv([1100, 380], 700); await sleep(500);
    cap('튀는 소재를 점으로 찾기'); await g.evaluate(() => document.querySelector('#quad').scrollIntoView({ block: 'center', behavior: 'smooth' })); await sleep(700); let p = await dots(); await mv(p[p.length - 1], 600); await sleep(500); await mv(p[1], 700); await sleep(600);
    cap('누르면 그 소재의 이유'); p = await dots(); await click(p[0], 400); await sleep(2300); await g.keyboard.press('Escape'); await sleep(400);
    cap('전체 소재를 등급으로'); await click('#mtabs button[data-t="table"]', 700); await sleep(1300); await wheel(380, 900); await sleep(900); } },
  'previz-studio': { url: D + 'bakery-previz/index.html', slow: 5, warm: 7000, poster: 2.4, run: async ({ mv, click, drag, slide, cap, sleep }) => {
    cap('가게를 돌려 보며 자리 잡기'); await drag([700, 380], [960, 430], 1700, 'right'); await drag([960, 430], [720, 360], 1500, 'right'); await sleep(200);
    cap('폰 카메라 시점으로'); await click('#mCam', 700); await sleep(900);
    cap('렌즈·높이 맞추기'); await slide('#lens', .42, 1200); await slide('#hgt', .4, 1000); await sleep(400);
    cap('장면마다 구도 저장'); await click('button.shot >> nth=1', 700); await sleep(1100); await click('button.shot >> nth=2', 500); await sleep(1300); } },
  creativenamer: { url: D + 'renamer/index.html', w: 1200, warm: 1500, poster: .3, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    cap('틀린 이름은 이유까지'); await mv([330, 640], 700); await sleep(1300); await click('#fix', 700); await sleep(1300);
    cap('고르면 이름이 바로 완성'); const o = g.locator('[data-slot="service"] .opt'); await click(o.nth(1), 700); await sleep(600); await click(o.nth(3), 450); await sleep(1000);
    cap('파일 여러 개도 한 번에'); await click('#sample', 700); await sleep(1400); const go = g.locator('#go'); await go.scrollIntoViewIfNeeded(); await click(go, 600); await sleep(1900); } },
  shopbuilder: { url: D + 'shopbuilder/index.html', w: 1440, slow: 20, warm: 7000, poster: 2.2, run: async ({ g, mv, click, drag, cap, sleep }) => {
    cap('가게 한 채를 통째로 3D로'); await click('[data-view="edit"]', 700); await sleep(900); await drag([700, 420], [950, 470], 1500, 'right'); await sleep(400);
    cap('같은 가게를 폰 카메라로'); await click('[data-view="phone"]', 700); await sleep(900); await click('[data-ang="1"]', 600); await sleep(1000); await click('[data-ang="0"]', 500); await sleep(800);
    cap('장면마다 구도를 저장'); await click('[data-shot]:nth-child(4)', 700); await sleep(900); await click('[data-shot]:nth-child(2)', 500); await sleep(1000);
    cap('프롬프트와 첨부까지 한 장으로'); await click('[data-go="gen"]', 700); await sleep(2300); } },
  karrotfield: { url: D + 'kf-live/index.html', w: 1440, warm: 9500, poster: 1, run: async ({ g, mv, click, cap, sleep, wheel }) => {
    cap('팀이 뽑은 결과가 한 벽에'); await mv([500, 300], 600); await sleep(500); await wheel(320, 900); await sleep(500); await wheel(-600, 600);
    cap('프롬프트 그대로 만들어 보기'); await click('button.x-a-gen', 700); await sleep(4600);
    cap('결과마다 프롬프트와 첨부까지'); await click([500, 160], 700); await sleep(2200); await g.keyboard.press('Escape'); await sleep(500); } },
  aicast: { url: D + 'kf-live/index.html#/cast', w: 1440, warm: 9500, poster: 1.4, run: async ({ g, mv, click, cap, sleep }) => {
    cap('얼굴 인상을 고르고'); await click(g.locator('.kfc-tile-btn').nth(1), 700); await sleep(900);
    cap('머리와 옷까지 부위별로'); for (const [y, n] of [[393, 3], [477, 2]]) { await click([42, y], 500); await sleep(500); await click(g.locator('.kfc-tile-btn').nth(n), 500); await sleep(800); }
    cap('앞·뒤·얼굴을 한 장에 고정'); const G = g.locator('button', { hasText: '생성하기' }).last(); await click(G, 700); await sleep(3400); await click([620, 560], 700); await sleep(2200); } },
};
