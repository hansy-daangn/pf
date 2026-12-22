// 도구 시연 영상 녹화 — 실제 체험판을 조작하는 모습을 그대로 찍음(가짜 화면 없음). 커서는 굽지 않고 좌표만 남겨 사이트가 그 위에 그림(늘 선명·60fps)
// 사용: node tools/film/film.js <로컬 주소> [도구 id …]   → assets/tool/<id>.mp4 · <id>.jpg · <id>.json(장면 이름·커서 좌표)
// 저장·전송 요청(GET 외)은 전부 막고 찍으므로 실제 서비스 데이터는 바뀌지 않음
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'assets/tool'), TMP = path.join(ROOT, '.cache/film');
const [, , BASE, ...ONLY] = process.argv, OW = 1600, OH = 1000;
const SCENES = require('./scenes.js');
const sleep = t => new Promise(r => setTimeout(r, t)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
async function film(b, id) {
  const S = SCENES[id], W = S.w || 1280, H = W * 10 / 16, X = S.slow || 2, dir = path.join(TMP, id); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: OW / W, locale: 'ko-KR', timezoneId: 'Asia/Seoul' }), g = await cx.newPage();
  await cx.route('**/*', r => ['GET', 'HEAD', 'OPTIONS'].includes(r.request().method()) ? r.continue() : r.abort());
  await g.goto(/^https?:/.test(S.url) ? S.url : BASE + S.url, { waitUntil: 'domcontentloaded' }); await g.waitForTimeout(S.warm || 3500); if (S.before) await S.before(g).catch(e => console.log(id, '준비 실패', String(e.message).split('\n')[0]));
  let pos = [W * .62, H * .7], t0 = 0; const caps = [], cur = [], clk = [], now = () => +((Date.now() - t0) / 1000 / X).toFixed(3), hold = t => sleep(t * X), put = async () => { await g.mouse.move(...pos); if (t0) cur.push([now(), +(pos[0] / W).toFixed(4), +(pos[1] / H).toFixed(4)]); };
  const at = async t => { if (Array.isArray(t)) return t; const l = typeof t === 'string' ? g.locator(t).first() : t; const r = await l.boundingBox({ timeout: 4000 }); if (!r) throw Error('안 보임: ' + t); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 400)]; };
  const mv = async (t, ms = 650) => { const to = await at(t), fr = pos, s = Date.now(); for (;;) { const k = Math.min(1, (Date.now() - s) / (ms * X)), e = ease(k); pos = [fr[0] + (to[0] - fr[0]) * e, fr[1] + (to[1] - fr[1]) * e]; await put(); if (k >= 1) break; await sleep(14); } };
  const api = { g, W, H, sleep: hold, mv, cap: x => caps.push([now(), x]),
    click: async (t, ms) => { await mv(t, ms); await hold(90); clk.push(now()); await g.mouse.down(); await sleep(60); await g.mouse.up(); await hold(350); },
    drag: async (a, z, ms = 1100, button = 'left') => { await mv(a); clk.push(now()); await g.mouse.down({ button }); await mv(z, ms); await g.mouse.up({ button }); await hold(200); },
    slide: async (sel, f, ms = 900) => { const r = await g.locator(sel).first().boundingBox(), v = await g.locator(sel).first().evaluate(e => (e.value - e.min) / (e.max - e.min)); const x = k => r.x + 8 + (r.width - 16) * k; await mv([x(v), r.y + r.height / 2]); clk.push(now()); await g.mouse.down(); await mv([x(f), r.y + r.height / 2], ms); await g.mouse.up(); await hold(200); },
    type: async (x, d = 65) => { await g.keyboard.type(x, { delay: d * X }); await hold(250); },
    wheel: async (dy, ms = 900) => { const n = Math.round(ms * X / 30); for (let i = 0; i < n; i++) { await g.mouse.wheel(0, dy / n); await sleep(30); } await hold(200); } };
  await g.mouse.move(...pos); await sleep(200);
  const cdp = await cx.newCDPSession(g), fr = []; await cdp.send('Animation.enable').catch(() => { }); await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / X }).catch(() => { }); cdp.on('Page.screencastFrame', f => { const n = path.join(dir, String(fr.length).padStart(5, '0') + '.jpg'); fr.push([f.metadata.timestamp, n]); fs.writeFile(n, Buffer.from(f.data, 'base64'), () => { }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: OW, maxHeight: OH, everyNthFrame: 1 }); await sleep(150); t0 = Date.now(); const w0 = t0 / 1000; await put();
  let err = ''; try { await S.run(api); } catch (e) { err = String(e.message).split('\n')[0]; }
  await hold(500); const end = Date.now() / 1000; await cdp.send('Page.stopScreencast'); await sleep(200); await cx.close();
  const L = fr.filter((f, i) => f[0] >= w0 || (fr[i + 1] || [0])[0] >= w0); let txt = ''; L.forEach((f, i) => { const s = Math.max(f[0], w0), e = L[i + 1] ? L[i + 1][0] : end; txt += `file '${f[1]}'\nduration ${Math.max(.001, (e - s) / X).toFixed(4)}\n`; }); txt += `file '${L[L.length - 1][1]}'\n`;
  fs.writeFileSync(path.join(dir, 'l.txt'), txt); fs.mkdirSync(OUT, { recursive: true }); const mp4 = path.join(OUT, id + '.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'l.txt'), '-vf', `fps=30,scale=${OW}:${OH}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-g', '30', '-movflags', '+faststart', '-an', mp4]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(S.poster ?? .1), '-i', mp4, '-frames:v', '1', '-q:v', '4', path.join(OUT, id + '.jpg')]);
  const dur = +((end - w0) / X).toFixed(2); fs.rmSync(dir, { recursive: true, force: true });
  console.log(id, dur + 's', L.length + '프레임', Math.round(L.length / dur) + 'fps', Math.round(fs.statSync(mp4).size / 1024) + 'KB', err ? '!! ' + err : ''); const thin = cur.filter((c, i) => !i || i === cur.length - 1 || i % 3 === 0 || Math.abs((cur[i + 1] || c)[0] - c[0]) > .1);   // 멈추기 직전·직후 점은 꼭 남김
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ dur, caps, cur: thin, clk })); }
(async () => {
  const ids = ONLY.length ? ONLY : Object.keys(SCENES), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  for (let i = 0; i < ids.length; i += 2) await Promise.all(ids.slice(i, i + 2).map(x => film(b, x).catch(e => console.log(x, '실패', String(e.message).split('\n')[0]))));
  await b.close();
})();
