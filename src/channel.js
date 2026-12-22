/* 넘겨 보는 채널(stage 2) — 작업·도구 탭의 첫 화면. 한 카메라로 넘기고(pos) 물러난다(z). 모든 움직임은 스프링이라 언제든 붙잡고 되돌릴 수 있음.
   자료·상영관·소리·자동 재생 스위치는 site.js(window.PF)의 것을 그대로 쓰고, 화면은 섀도 DOM 안에만 그려 기존 스타일과 섞이지 않음. 순서는 data/home.json의 ch */
(() => {
'use strict';
const PF = window.PF, HOST = document.getElementById('ch'); if (!PF || !HOST) return;
const TOOL = HOST.dataset.mode === 'tool', BD = document.body, root = HOST.attachShadow({ mode: 'open' });
root.innerHTML = `<style>${"__CSS__"}</style><div id="st" tabindex="0" role="group" aria-label="${TOOL ? '도구' : '작업'} 넘겨 보기. 방향키로 넘기고 스페이스로 전체를 봅니다"></div><p id="live" class="sr" aria-live="polite"></p>`;
const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const calm = matchMedia('(prefers-reduced-motion:reduce)'), url = PF.url, at0 = e => e.composedPath()[0], mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const TH = document.querySelector('.theater');
let shown = false, away = false; const busy = () => !shown || away || document.hidden || !!document.querySelector('.theater.on,.gs.on');

/* ---------- 자료 ---------- */
const DV = PF.S.X, ALL = PF.DATA, BY = Object.fromEntries(ALL.map(w => [w.id, w])), CH = PF.S.H.ch || {};
const CHAPS = (TOOL ? [['', CH.tools || []]] : CH.works || []).map(c => [c[0], c[1].slice()]);
{ // 새로 생긴 작품은 맨 뒤에 붙는다
  const seen = new Set(CHAPS.flatMap(c => c[1])), rest = ALL.filter(w => PF.isTool(w) === TOOL && !seen.has(w.id)).map(w => w.id);
  if (rest.length) CHAPS.push([CHAPS.length ? '더 보기' : '', rest]);
}
const short = l => { // '봄 중고거래 · 9:16 — 세로 · 영상' → '봄 중고거래 · 9:16'
  const p = String(l || '').replace(/ · (영상|이미지)$/, '').split(' — '); return /^(세로|가로|정방|배너)/.test(p[1] || '') || !p[1] ? p[0] : /^[A-Z]$/.test(p[1]) ? p.join(' ') : p[0]; };
const WK = []; CHAPS.forEach(([name, ids], ci) => ids.filter(i => BY[i]).forEach((id, k) => {
  const w = BY[id], d = DV[id] || {}, st = d.st || {}, m = w.media, it = [];
  const cmp = TOOL && !d.tf && m.videos?.length === 2;   // 작업 화면 ↔ 완성 렌더(AE·C4D): 두 영상을 한 자리에 겹쳐 비교
  if (cmp) it.push({ sp: 'wipe', v: m.videos[1].hd, v2: m.videos[0].hd, img: m.poster, ar: m.videos[1].w / m.videos[1].h, at: 0, dur: m.videos[1].dur, l: '', nw: 1e4 });
  else if (d.tf) it.push({ v: d.tf.src, img: d.tf.img, ar: 1.6, at: 0, dur: d.tf.dur, l: '', c: '#eee', nw: 1600 });
  else if (m.videos?.length) m.videos.forEach((v, i) => { const s = st[i]; it.push({ v: v.sd || v.hd, img: s?.src || (i ? null : d.hv?.src || m.poster), s: s?.s, ar: v.w / v.h, at: s?.at || 0, dur: v.dur, l: short(v.label), c: s?.c, nw: 1e4, au: !!(d.lu || {})[v.hd] }); });
  const vn = it.length;
  if (!d.tf && !cmp) (m.images || []).forEach((g, i) => { const s = vn ? null : st[i]; it.push({ s: s?.s, img: s?.src || g.src, full: g.src, ar: g.w / g.h, l: short(g.label), c: s?.c, nw: g.w }); });
  if (!vn && !m.images?.length) it.push({ s: st[0]?.s, img: st[0]?.src || m.poster || m.shot, ar: st[0]?.ar || 1.778, l: '', c: st[0]?.c, nw: 1e4, yt: m.youtube });
  if (id === 'bakery-vlog') it.push({ sp: 'sweep', ar: 16 / 9, l: '3D 구도와 완성 컷 비교', c: '#c9c2ba', nw: 1e4 });
  const [t, sub] = w.title.split(/ — (.+)/), mine = (w.story?.roles?.mine || []).map(x => x.split(' — ')[0]);
  WK.push({ id, w, t, sub: sub || '', ci, ch: name, chk: k, chn: ids.length, items: it, vn, mine, sel: 0, tf: d.tf, el: [] });
}));
const N = WK.length, K0 = WK.slice(); let LIM = N, FN = '';   // LIM: 지금 거르기에 맞는 편 수(전체면 N)

/* ---------- 스프링 ---------- */
class Sp { constructor(x, r = .4, z = 1) { this.x = this.t = x; this.v = 0; this.set(r, z); }
  set(r, z = 1) { const o = 2 * Math.PI / r; this.k = o * o; this.c = 2 * z * o; return this; }
  jump(x) { this.x = this.t = x; this.v = 0; }
  step(dt) { if (this.x === this.t && !this.v) return false; for (let n = Math.ceil(dt / .004), h = dt / n; n--;) { this.v += (this.k * (this.t - this.x) - this.c * this.v) * h; this.x += this.v * h; } if (Math.abs(this.t - this.x) < this.e && Math.abs(this.v) < this.e * 12) { this.x = this.t; this.v = 0; } return true; } }
Sp.prototype.e = .0008;
class Rs { constructor(r) { this.s = [r.x, r.y, r.w, r.h].map(n => { const s = new Sp(n, .46); s.e = .05; return s; }); }
  to(r) { [r.x, r.y, r.w, r.h].forEach((n, i) => this.s[i].t = n); } jump(r) { [r.x, r.y, r.w, r.h].forEach((n, i) => this.s[i].jump(n)); }
  step(dt) { let a = false; for (const s of this.s) a = s.step(dt) || a; return a; } get r() { const s = this.s; return { x: s[0].x, y: s[1].x, w: s[2].x, h: s[3].x }; } }

/* ---------- 틀 ---------- */
const st = $('#st'), L0 = mk('div'), lab = mk('div'), selB = mk('div'), infL = mk('div'), live = $('#live');
L0.style.cssText = infL.style.cssText = 'position:absolute;inset:0'; infL.style.pointerEvents = 'none'; L0.style.isolation = 'isolate'; L0.id = 'L0'; lab.id = 'lab'; selB.id = 'sel';
const ARW = d => `<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></span>`;
const ln = mk('div', '', '<i></i>'); ln.id = 'ln'; const pp = mk('div', '', '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" fill="#fff"/></svg>'); pp.id = 'pp';
const foot = mk('div'); foot.id = 'foot';
const eP = mk('button', 'edge p', ARW(-1)), eN = mk('button', 'edge n', ARW(1)); eP.setAttribute('aria-label', TOOL ? '이전 도구' : '이전 작품'); eN.setAttribute('aria-label', TOOL ? '다음 도구' : '다음 작품');
const mm = mk('button'); mm.id = 'mm';
const FLT = TOOL ? [] : [['전체', () => 1], ['성과 있음', w => w.highlight], ['3D', w => w.kinds.includes('3d')], ['AI', w => w.kinds.includes('ai')], ['모션', w => w.kinds.includes('motion')], ['온드', w => w.kinds.includes('owned')], ['개인 작업', w => w.group === 'personal']];
const mh = mk('div', '', TOOL ? '' : `<div class="fl">${FLT.map((f, i) => `<button type="button" data-f="${i}" aria-pressed="${!i}">${f[0]}<small>${WK.filter(k => f[1](k.w)).length}</small></button>`).join('')}</div><input type="search" placeholder="작품 이름·툴로 찾기" aria-label="작품 찾기" autocomplete="off" spellcheck="false">`); mh.id = 'mh'; const qi = $('input', mh), nope = mk('p', 'nope', '맞는 작품이 없습니다. 다른 이름이나 툴로 찾아 보세요'); nope.hidden = true; let fx = 0;
const sift = () => { const v = (qi?.value || '').trim(), f = FLT[fx][1], a = K0.filter(k => f(k.w)), ok = v ? new Set(PF.find(a.map(k => k.w), v).map(w => w.id)) : new Set(a.map(k => k.id)); mh.classList.toggle('no', !ok.size); nope.hidden = !!ok.size; st.classList.toggle('none', !ok.size); $$('.fl button', mh).forEach((b, i) => b.setAttribute('aria-pressed', i === fx)); only(ok.size ? ok : null, v ? `‘${v}’` : fx ? FLT[fx][0] : ''); if (!ok.size) speak(); };
/* 맞는 작품만 앞으로 모은다. 지도에는 그 작품들만 커져서 남고, 넘기기도 그 안에서만 움직인다 */
const only = (ok, name) => { if (!ok) return; const full = LIM === N; if (full) only.b = WK[mapSel]; const back = ok.size === N && !full && only.b, c = back || WK[cur], m = back || WK[mapSel], a = K0.filter(k => ok.has(k.id)); LIM = a.length; FN = LIM < N ? name : ''; WK.splice(0, N, ...a, ...K0.filter(k => !ok.has(k.id))); WK.forEach((k, j) => k.el.forEach(o => { if (o) { o.j = j; o.e.dataset.j = j; } }));
  const at = k => { const i = WK.indexOf(k); return i < LIM ? i : 0; }; cur = at(c); mapSel = at(m); pos.jump(cur); near(); relay(true); foots(); ui(); media(); poke(); };
const V0 = () => WK.slice(0, LIM);
const relay = soft => { mapLayout(); WK.forEach((k, j) => { k.g0 = k.gc || MAP[j] || { x: W / 2, y: H / 2, w: 16, h: 9, r: 0 }; k.a0 = k.gc ? k.ac : j < LIM ? 1 : 0; k.a1 = j < LIM ? 1 : 0; k.g = MAP[j] || (MAP[j] = { ...k.g0 }); k.far = k.a1 && Math.hypot(k.g.x - k.g0.x, k.g.y - k.g0.y) > 90; }); if (soft && lab.firstChild && z.x < .1 && !calm.matches) { const g = lab.cloneNode(true); lab.after(g); g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }).onfinish = () => g.remove(); } labels(); if (soft && !calm.matches) { const go = mv.x !== mv.t; mv.jump(0); mv.t = 1; if (go) mv.v = 3; } else mv.jump(1); };
if (!TOOL) { $$('.fl button', mh).forEach((b, i) => b.onclick = () => { fx = i; sift(); }); qi.oninput = sift; qi.onkeydown = e => { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter' && nope.hidden) { e.preventDefault(); qi.blur(); openAt(mapSel); } else if (e.key === 'Escape') { e.preventDefault(); if (qi.value) { qi.value = ''; sift(); } else st.focus(); } else if (e.key === 'ArrowDown') { e.preventDefault(); st.focus(); } e.stopPropagation(); }; }
const step = d => cl(mapSel + d, 0, LIM - 1);
const cu = mk('div', '', '<i></i><svg viewBox="0 0 26 26"><path d="M4 2l16.5 9.6-7.3 1.7-3.9 6.6z" fill="#0e0e10" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>'); cu.id = 'cu';
const tr = mk('section', '', '<div class="tb"></div><div class="fr"></div><div class="msg">불러오는 중</div>'); tr.id = 'try'; tr.setAttribute('aria-label', '체험판');
const IC = { p: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor" stroke="none"/>', r: '<path d="M7 4.6l12 7.4-12 7.4z" fill="currentColor" stroke="none"/>', off: '<path d="M4 9.5v5h3.6L12 18.6V5.4L7.6 9.5zM16 9.6l5 5M21 9.6l-5 5"/>', on: '<path d="M4 9.5v5h3.6L12 18.6V5.4L7.6 9.5zM15.6 9a4.4 4.4 0 010 6M18 6.6a7.8 7.8 0 010 10.8"/>' }, svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const vc = mk('div', '', `<button class="sb" type="button"></button><button class="pb" type="button"></button>`); vc.id = 'vc'; const sb = vc.firstChild, pb = vc.lastChild;   // 재생·소리
st.append(L0, lab, selB, infL, cu, ln, pp, foot, eP, eN, vc, mh, nope, mm, tr);

/* ---------- 자리 계산 ---------- */
let GL = 28, L28 = 28, W = 0, H = 0, TALL = false, MAP = [], MB = 0, cur = 0, mapSel = 0;
let SB = 92, TB = 116, MW = 252; const PT = TOOL ? 14 : 0, TRY = 52;   // SB·TB 아래 정보띠 높이, TRY 체험판 위 막대
const LEFT = () => Math.max(330, W * .235), RIGHT = () => Math.max(MW + 16, W * .18);
/* 작품 한 개가 화면을 채우는 자리. bar = 정보가 아래 띠, 아니면 정보가 양옆 */
function focus(it) {
  if (TOOL) { const a = { y: PT, h: H - PT - TB }; let h = a.h, w = h * it.ar; if (w > W - 112) { w = W - 112; h = w / it.ar; } return { x: (W - w) / 2, y: a.y + (a.h - h) / 2, w, h, bar: true, sb: TB }; }
  if (TALL) { let h = H - SB, w = h * it.ar; if (w > W) { w = W; h = w / it.ar; } return { x: (W - w) / 2, y: (H - SB - h) / 2, w, h, bar: true, sb: SB }; }
  if (it.ar >= 1.45) { const ah = H - SB; let w = W, h = W / it.ar; if (h > ah) { if (h / ah < 1.045) h = ah; else { h = ah; w = h * it.ar; } } if (w < W && w > W - 2 * GL) { w = W - 2 * GL; h = w / it.ar; } const cap = it.nw * 1.25; if (w <= cap || cap > W * .7) return { x: (W - w) / 2, y: (ah - h) / 2, w, h, bar: true, sb: SB }; }
  const mw = W - LEFT() - RIGHT(); let y0 = 0, w, h, x;
  for (let p = 0; p < 2; p++) { h = H - y0; w = Math.min(h * it.ar, mw, it.nw * 1.25); h = w / it.ar; x = Math.max(LEFT(), (W - w) / 2); break; }
  return { x, y: h > H - y0 - 2 ? y0 : (H - h) / 2, w, h, bar: false };
}
function pack(a, cw, ch, max) { // 규격 묶음을 세로 칸 안에 가장 크게
  for (let t = max; t > 26; t -= 3) { const rows = []; let r = [], x = 0; for (const i of a) { const w = Math.min(t * i.ar, cw); if (x + w > cw + .5) { rows.push(r); r = []; x = 0; } r.push([x, w, w / i.ar, i]); x += w + 12; } rows.push(r);
    const cap = a.length <= 9 ? 26 : 0, hh = rows.map(r => Math.max(...r.map(q => q[2]))), tot = hh.reduce((s, h) => s + h + cap + 12, -12); if (tot > ch && t > 29) continue;
    let y = (ch - tot) / 2; const out = []; rows.forEach((r, k) => { r.forEach(q => out.push({ x: q[0], y: y + hh[k] - q[2], w: q[1], h: q[2], it: q[3], cap: cap && q[1] > 20 })); y += hh[k] + cap + 12; }); return out; } return [];
}
const lay = j => { // 고른 규격 기준으로 큰 자리 + 나머지 자리
  const K = WK[j], F = focus(K.items[K.sel]), o = K.items.map((it, k) => ({ it, k, ar: it.ar })).filter(q => q.k !== K.sel), slots = {}; let hidden = 0;
  if (F.bar) { const h = TALL ? 104 : 60, y = TALL ? H - h - 18 : H - F.sb + (F.sb - h) / 2; let x = 0, ws = []; const lim = TALL ? W - MW - 120 : W * .21; for (const q of o) { const w = h * q.ar; if (x + w > lim) { hidden++; continue; } ws.push([q, x, w]); x += w + 8; } const x0 = W - MW - 8 - x + 8 - (hidden ? 52 : 0); for (const [q, a, w] of ws) slots[q.k] = { x: x0 + a, y, w, h }; F.sx = TALL ? W - MW - 20 : W - MW - 36 - lim; if (TALL) for (const [q, a] of ws) slots[q.k].x = 28 + a; F.more = hidden; F.first = o.find(q => !slots[q.k])?.k; }
  else { const x = F.x + F.w + 40, cw = W - x - Math.max(40, GL); for (const s of pack(o, cw, H - 56 - 112, H * .4)) slots[s.it.k] = { x: x + s.x, y: 44 + s.y, w: s.w, h: s.h, cap: s.cap }; F.rx = x; F.rw = cw; }
  return { F, slots };
};
function mapLayout() {
  const X = LIM < WK.length ? L28 : GL, top = TOOL ? 28 : TALL ? 150 : 64, fw = W - 2 * X, G = 8, GC = 30, LH = TOOL ? 0 : 25, NL = TOOL ? 0 : TALL ? 34 : 34; MAP = []; const V = WK.slice(0, LIM), N = LIM, A = V.map(k => cl(k.items[0].ar, .5625, 1.9));
  if (TOOL) { const c = 3, r = Math.ceil(N / 3), cap = 30, gx = 28, h = Math.min((H - top - TB - r * cap - (r - 1) * 14) / r, (fw - gx * 2) / 3 / 1.6), w = h * 1.6, ox = (W - 3 * w - 2 * gx) / 2; WK.forEach((k, i) => { const a = Math.min(1.6, A[i]); MAP.push({ x: ox + (i % c) * (w + gx), y: top + (i / c | 0) * (h + cap + 14), w: h * a, h, r: i / c | 0 }); }); MB = 0; return; }
  const gap = i => i && WK[i].ci !== WK[i - 1].ci ? GC : G, avail = H - top - SB - 4; let best;
  const MH = Math.min(avail * .62, TALL ? 420 : 300); for (let R = 1; R <= Math.min(N, TALL ? 11 : 7); R++) { // 줄 높이가 고르게 나뉘는 자리에서 줄바꿈
    const f = Array.from({ length: R + 1 }, () => Array(N + 1).fill(1e9)), b = f.map(r => r.map(() => 0)); f[0][0] = 0;
    const tot = A.reduce((s, a) => s + a, 0) / R, hh = (i, j) => { let s = 0, g = 0; for (let q = i; q < j; q++) { s += A[q]; if (q > i) g += gap(q); } return (fw - g) / s; };
    const ideal = fw / tot; for (let r = 1; r <= R; r++) for (let j = r; j <= N; j++) for (let i = Math.max(r - 1, j - 22); i < j; i++) { if (f[r - 1][i] > 1e8) continue; const c = f[r - 1][i] + (hh(i, j) / ideal - 1) ** 2; if (c < f[r][j]) { f[r][j] = c; b[r][j] = i; } }
    const cuts = [N]; for (let r = R, j = N; r; r--) cuts.unshift(j = b[r][j]); const hs = cuts.slice(1).map((e, r) => hh(cuts[r], e)), sc = Math.min(1, MH / Math.max(...hs), (avail - (R * (LH + NL) + (R - 1) * 10)) / hs.reduce((s, h) => s + h, 0)), area = sc * sc * hs.reduce((s, h) => s + (LIM < WK.length ? h : h * h), 0);
    if (!best || area > best.area) best = { area, cuts, hs, sc };
  }
  const used = best.hs.reduce((s, h) => s + h * best.sc + LH + NL, 0), rg = best.hs.length > 1 ? Math.min(26, (avail - used) / (best.hs.length - 1)) : 0; let y = top + (LIM < WK.length ? 12 : Math.max(0, (avail - used - rg * (best.hs.length - 1)) / 2));
  best.hs.forEach((h0, r) => { const h = h0 * best.sc; let x = X + (LIM < WK.length ? 0 : (1 - best.sc) * fw / 2); y += LH; for (let i = best.cuts[r]; i < best.cuts[r + 1]; i++) { if (i > best.cuts[r]) x += gap(i) * best.sc; const w = A[i] * h; MAP.push({ x, y, w, h, r }); x += w; } y += h + NL + rg; });
}

/* ---------- 요소 ---------- */
function mkEl(j, k) { const K = WK[j]; if (K.el[k]) return K.el[k]; const it = K.items[k], e = mk('div', 'it'); e.dataset.j = j; e.dataset.k = k; if (it.c) e.style.backgroundColor = it.c; if (it.s) e.style.backgroundImage = `url(${url(it.s)})`; const o = { e, it, j, k, bw: 0, bh: 0, rs: null }; if (it.img) { o.img = mk('img'); o.img.alt = ''; o.img.draggable = false; o.img.decoding = 'async'; o.img.src = url(it.img); e.append(o.img); } if (it.sp) o.sp = it.sp === 'sweep' ? Sweep(o, K) : Wipe(o); L0.append(e); K.el[k] = o; return o; }
const main = j => WK[j].el[WK[j].sel];

/* 영상: 필요한 것만 붙이고, 첫 장면이 그려진 뒤에 드러낸다(그 전엔 같은 장면 그림) */
function vid(o, at) {
  if (o.v || !o.it.v) return; const v = o.v = mk('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = o === main(cur) ? 'auto' : 'metadata'; v.disablePictureInPicture = true; v.setAttribute('aria-hidden', 'true'); const t = at ?? o.it.at; v.src = url(o.it.v); if (t) v.currentTime = t; o.e.append(v);
  const show = () => { if (o.v === v && v.readyState >= 2 && !v.seeking && !(tryOn && o === main(cur))) { v.classList.add('on'); } };
  v.addEventListener('loadeddata', () => requestAnimationFrame(show)); v.addEventListener('seeked', () => requestAnimationFrame(show)); v.addEventListener('playing', () => { show(); if (!v.muted) PF.loud.apply(v); });
}
function unvid(o) { if (!o?.v) return; o.v.pause(); o.v.removeAttribute('src'); o.v.load(); o.v.remove(); o.v = null; }
const play = o => { if (o?.v && o.v.preload !== 'auto' && o === main(cur)) o.v.preload = 'auto'; if (o?.v && o.v.paused && !busy()) o.v.play().catch(e => { if (e.name === 'NotAllowedError' && !o.v?.muted && o.v) { sound = false; o.v.muted = true; o.v.play().catch(() => { }); vcUI(); } }); };
let paused = calm.matches || !PF.auto(), settled = 0;
let sound = false;   // 소리는 지금 작품 하나만. 켜면 다음 작품에도 이어지고 상영관과 같은 값을 씀
const hear = on => { sound = on; PF.snd.set(!on); if (on && paused) paused = false; media(); vcUI(); };
function vcUI() { const it = main(cur).it, k = `${paused}|${sound}|${!!it.au}`; if (vcUI.k === k) return; vcUI.k = k; pb.innerHTML = svg(paused ? IC.r : IC.p); pb.setAttribute('aria-label', paused ? '재생' : '일시정지'); sb.hidden = !it.au; sb.innerHTML = svg(sound ? IC.on : IC.off) + (sound ? '' : '<span>소리 켜기</span>'); sb.setAttribute('aria-label', sound ? '소리 끄기' : '소리 켜기'); }
function media() { // 지금·앞뒤·지도에서 가리킨 것만 살린다
  if (busy()) { for (const K of WK) for (const o of K.el) { if (o?.v && !o.v.paused) o.v.pause(); o?.sp?.run(false); } return; }
  const want = new Map(), z1 = z.t > .5; want.set(main(cur), !paused && !tryOn);
  if (!tryOn) { for (const d of [1, -1]) { const j = cur + d; if (j < LIM && WK[j]) want.set(main(j), z1 && Math.abs(pos.x - j) < .97 && !calm.matches); } if (!z1 && z.x < .6) want.set(main(mapSel), !paused); }
  if (z1 && settled && !tryOn && !WK[cur].F?.bar) { const K = WK[cur]; let n = 0; K.items.forEach((it, k) => { if (k !== K.sel && it.v && K.el[k] && K.slots?.[k] && n < 3) { n++; want.set(K.el[k], !paused); } }); }
  for (const K of WK) for (const o of K.el) if (o?.v && !want.has(o)) unvid(o);
  const M = main(cur); for (const K of WK) for (const o of K.el) if (o) { if (o.v) { const m = !(sound && o === M && z1 && !tryOn); if (o.v.muted !== m) { o.v.muted = m; if (!m) PF.loud.apply(o.v); } } o.sp?.run(o === M && z1 && z.x > .98 && !paused); }
  for (const [o, on] of want) { if (!o.v && calm.matches && (o !== M || paused)) continue; const same = o !== M && o.j === cur && Math.abs((o.it.dur || 0) - (M.it.dur || 0)) < .7; vid(o, same && M.v ? M.v.currentTime : undefined); if (on && !(tryOn && o !== M)) play(o); else if (o.v && !o.v.paused) o.v.pause();
    if (same && on && M.v && o.v.readyState > 2 && Math.abs(o.v.currentTime - M.v.currentTime) > .18 && !o.v.seeking && Math.abs(o.v.currentTime - M.v.currentTime) < (M.it.dur || 9) - 1) o.v.currentTime = M.v.currentTime + .04; }
  pp.classList.toggle('on', paused && z1 && !!M.it.v && !tryOn); vcUI();
}
/* 유튜브 작품: 실제로 재생이 시작된 뒤에만 포스터 위로 드러낸다 */
let yt = null;
function tube() { const o = main(cur), id = o.it.yt; if (yt && (yt.o !== o || z.t < .5)) { yt.f.remove(); yt = null; } if (!id || yt || z.x < .98 || calm.matches) return;
  const f = mk('iframe'); f.allow = 'autoplay; encrypted-media'; f.tabIndex = -1; f.title = WK[cur].t; f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; yt = { o, f }; const y = yt; f.onload = () => { const s = () => f.contentWindow?.postMessage('{"event":"listening","id":1}', '*'); s(); setTimeout(s, 800); }; y.h = e => { if (yt === y && e.source === f.contentWindow && /"playerState":1/.test(e.data)) setTimeout(() => f.classList.add('on'), 3200); }; o.e.append(f); }
addEventListener('message', e => yt?.h?.(e));

/* ---------- 글 ---------- */
const hl = s => { const [a, b] = String(s).split(/ — (?=[A-Z])/); return `<p>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</p>`; };
const links = K => TOOL ? ALL.filter(w => (w.made_with || []).includes(K.id)).map(w => [`works.html#${w.id}`, w.title.split(' — ')[0]]) : (K.w.made_with || []).filter(i => BY[i]).map(i => [`tools.html#${i}`, BY[i].title.split(' — ')[0]]);
const win = w => w.highlight ? `<b class="r">성과</b>${w.highlight.split(/ — (?=[A-Z])/).map((x, i) => i ? ', ' + esc(x) : `<b>${esc(x)}</b>`).join('')}` : esc(w.copy.one.replace(/ — /g, ', '));
const DET = '<button class="bt det" type="button">자세히</button>';
const barHTML = (K, map) => { const w = K.w, sw = !map && K.items[K.sel].sp === 'sweep', lk = links(K);
  return `<div class="b1"><h2>${esc(K.t)}<small>${sw ? '3D로 잡은 구도와 완성 컷' : esc([K.sub, w.type].filter(Boolean).join(' · '))}</small></h2><p>${sw ? '<b class="scn"></b> 좌우로 움직이면 13장면이 지나갑니다' : win(w)}</p></div><div class="b2"><p class="j1">${esc(w.contrib)}</p><p>${lk.length && !map ? `직접 만든 도구: ${lk.map(l => `<a class="lk" href="${l[0]}">${esc(l[1])}</a>`).join(', ')}` : esc(K.mine.join(', '))}</p></div>${map ? '' : sw && P3 ? `<div class="act">${DET}<button class="go s3" type="button">이 구도를 3D로 열기</button></div>` : DET}`; };
const main_det = b => { const d = $('.det', b); if (d) d.onclick = detail; const g = $('.s3', b); if (g) { g.onclick = () => tryScene(); g.onpointerenter = g.onfocus = () => { if (!tryOn) warm(P3, 0); }; } };
function info(j) { // 작품 하나의 글 배치
  const K = WK[j], w = K.w, { F, slots } = lay(j), first = !K.inf; K.F = F; K.slots = slots; const I = K.inf || (K.inf = mk('article', 'inf')); I.innerHTML = ''; I.classList.remove('sw', 'sc'); if (first) infL.append(I);
  const at = (e, o) => { Object.assign(e.style, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v + 'px']))); return e; };
  if (TOOL) toolInfo(K, I, F, at);
  else if (F.bar) { const b = mk('div', 'bar', barHTML(K)); at(b, { width: F.sx - 28, height: F.sb, paddingLeft: GL }); I.append(b); main_det(b); K.items[K.sel].sp && mkEl(j, K.sel).sp.say?.(); if (F.more) { const m = at(mk('button', 'more', `+${F.more}`), { left: W - MW - 8 - 44, top: TALL ? H - 90 : H - F.sb + 27 }); m.setAttribute('aria-label', `나머지 규격 ${F.more}개 보기`); m.onclick = () => pick(F.first); I.append(m); } }
  else {
    const sat = Object.keys(slots).length, lk = links(K);
    const s = at(mk('div', 'side', `<h2>${esc(K.t)}${K.sub ? `<small>${esc(K.sub)}</small>` : ''}</h2>${w.highlight ? `<div class="win"><span class="k">성과</span>${hl(w.highlight)}${PF.views(w) ? `<p class="vt">${esc(PF.views(w))}</p>` : ''}</div>` : `<p class="one">${esc(w.copy.one.replace(/ — /g, ', '))}</p>`}<div class="job"><span class="k">맡은 일</span><p>${esc(w.contrib)}</p>${sat && K.mine.length ? `<p>${esc(K.mine.slice(0, 4).join(', '))}</p>` : ''}</div>${lk.length ? `<div><span class="k">만드는 데 쓴 직접 만든 도구</span>${lk.map(l => `<a class="lk" href="${l[0]}">${esc(l[1])}</a>`).join('<br>')}</div>` : ''}<div>${DET}</div>`), { left: GL, top: 28, width: Math.min(F.x - GL - 40, 430), height: H - 56 }); I.append(s); main_det(s);
    if (!sat && K.mine.length) I.append(at(mk('ul', 'did', `<span class="k">한 일</span>` + K.mine.slice(0, 5).map(m => `<li>${esc(m)}</li>`).join('')), { left: F.rx + 8, top: 40, width: Math.min(F.rw - 30, 340), height: H - 40 - 112 }));
    for (const k in slots) if (slots[k].cap) { const c = slots[k]; const p = at(mk('p', 'cap', esc(K.items[k].l)), { left: c.x, top: c.y + c.h + 4, width: Math.max(c.w, 40) }); I.append(p); }
  }
  for (const k in slots) { const has = K.el[k], o = mkEl(j, +k); if (!o.rs) o.rs = new Rs(slots[k]); else if (has && has.main !== undefined) o.rs.to(slots[k]); else o.rs.jump(slots[k]); o.main = false; o.e.title = K.items[k].l || ''; }
  const M = mkEl(j, K.sel); if (!M.rs || j !== cur || z.x < .05 || first) { M.rs = M.rs || new Rs(F); M.rs.jump(F); } else M.rs.to(F); M.main = true;
}
function drop(j) { const K = WK[j]; if (!K.inf) return; K.inf.remove(); K.inf = null; if (K.sel) { K.sel = 0; mkEl(j, 0); } K.el.forEach((o, k) => { if (o && k !== K.sel) { unvid(o); o.e.remove(); K.el[k] = null; } }); }
function near() { for (let j = 0; j < N; j++) { const n = Math.abs(j - cur) <= 1 && j < LIM; if (n && !WK[j].inf) info(j); else if (!n && WK[j].inf && (Math.abs(j - pos.x) > 1.5 || j >= LIM)) drop(j); } }

/* ---------- 상태 ---------- */
const pos = new Sp(0, .58), z = new Sp(1, .7), res = new Sp(0, .7), off = i => WK[i].F || focus(WK[i].items[WK[i].sel]);
let old = null, cam = { s: 1, x: 0, y: 0 }, last = 0, raf = 0, dirty = true, tryOn = false; const tt = new Sp(0, .5), mv = new Sp(1, .55); pos.e = z.e = .0003;
/* 한 편이 화면 밖까지 나가는 거리: 오른쪽에서 올 때 / 왼쪽으로 나갈 때. 잡은 작품은 손과 정확히 같은 거리로 움직인다 */
const run = (j, t) => { const f = off(j); return t > 0 ? W - f.x + 24 : f.x + f.w + 24; }, shift = j => { const t = j - pos.x; return t * run(j, t); };
const poke = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

function setCur(j) { // 기준 작품이 바뀌어도 화면은 이어진다
  if (j === cur) return; if (z.x < .985 && z.x > .015) { old = { ...cam }; res.jump(1); res.t = 0; } const p = cur; cur = j; near(); if (z.x < .985) { /* 지도 쪽에서 바꿈 */ pos.jump(j); }
  settled = 0; paused = calm.matches || !PF.auto(); seen(); ui(); }
function go(d, v) { const j = cl(cur + d, 0, LIM - 1); if (j === cur) { // 끝: 살짝 밀렸다 돌아옴
    pos.t = cur; pos.v += d * 1.6; poke(); return; }
  setCur(j); pos.set(.58); pos.t = j; if (v) pos.v = v; seen(); media(); poke(); clearTimeout(adT); adT = setTimeout(addr, 100); }
function zoom(to, j) { if (tryOn) return; if (to > .5) { if (j != null && j !== cur) { setCur(j); pos.jump(j); } } else { only.b = null; if (WK[cur].sel && z.x > .1) pick(0, true); mapSel = cur; moved = false; } z.t = to; st.classList.toggle('map', to < .5); idle(); pos.t = cur; near(); foots(); ui(); media(); poke(); }
function pick(k, still) { const K = WK[cur], b0 = K.F?.bar; if (k == null || k === K.sel || !K.items[k]) return; const a = main(cur), t = a.v?.currentTime, b = mkEl(cur, k); if (!b.rs) b.rs = new Rs(K.slots[k] || { x: W - 280, y: H - 60, w: 40, h: 40 }); if (still) b.rs.jump(a.rs.r); K.sel = k; seen();
  info(cur); K.inf.classList.add(!!b0 === !!K.F.bar ? 'sc' : 'sw'); a.main = false; if (K.slots[a.k]) a.rs.to(K.slots[a.k]); if (b.it.v && Math.abs((b.it.dur || 0) - (a.it.dur || 0)) < .7 && t != null) { if (!b.v) vid(b, t); }
  addr(); ui(); media(); poke(); }
let fresh = true; function seen() { if (fresh) { fresh = false; ui(); } }

/* ---------- 그리기 ---------- */
const X6 = s => s.toFixed(2);
function put(o, r, op, zi, bh) {
  const e = o.e; if (op <= .004 || r.x > W + 40 || r.x + r.w < -40 || r.y > H + 40 || r.y + r.h < -40) { if (!o.off) { o.off = true; e.style.display = 'none'; } return; } if (o.off !== false) { o.off = false; e.style.display = ''; }
  const bw = bh * r.w / r.h; if (Math.abs(o.bh - bh) > .5) { o.bh = bh; e.style.height = X6(bh) + 'px'; o.bw = 0; } if (Math.abs(o.bw - bw) > .3) { o.bw = bw; e.style.width = X6(bw) + 'px'; }
  const s = r.h / o.bh, t = `translate(${X6(r.x)}px,${X6(r.y)}px) scale(${s.toFixed(5)})`; if (o.t !== t) e.style.transform = o.t = t; op = op > .996 ? 1 : +op.toFixed(3); if (o.op !== op) e.style.opacity = o.op = op; if (o.z !== zi) e.style.zIndex = o.z = zi;
}
let MR = null, sR = null, sv = 0;
function draw() {
  { const u = mv.x; WK.forEach((k, j) => { const a = k.g0, b = k.g; k.gc = MAP[j] = u === 1 ? b : { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u), r: b.r }; k.ac = lerp(k.a0, k.a1, cl(u * (k.a1 ? 1 : 1.8), 0, 1)); }); }
  const zz = z.x, C = main(cur), F = C.rs.r, m = MAP[cur], q = tt.x; let f = F; if (q > 0) f = { x: lerp(F.x, 0, q), y: lerp(F.y, TRY, q), w: lerp(F.w, W, q), h: lerp(F.h, H - TRY, q) };
  /* 카메라: 지도 위 칸(m)이 큰 자리(f)가 되도록. 배율은 지수, 중심은 배율에 비례 — 진짜로 다가가는 느낌 */
  const S = f.h / m.h, s = Math.pow(S, zz), k = Math.abs(S - 1) < .001 ? zz : (s - 1) / (S - 1), sx = shift(cur);
  const cx = lerp(m.x + m.w / 2, f.x + f.w / 2, k) + sx * ss(.8, 1, zz), cy = lerp(m.y + m.h / 2, f.y + f.h / 2, k); let c = { s, x: cx - (m.x + m.w / 2) * s, y: cy - (m.y + m.h / 2) * s };
  if (res.x > 0 && old) { const e = res.x * (1 - ss(.9, 1, zz)); c = { s: Math.exp(lerp(Math.log(c.s), Math.log(old.s), e)), x: lerp(c.x, old.x, e), y: lerp(c.y, old.y, e) }; } cam = c;
  const strip = ss(.78, 1, zz), fade = 1 - ss(.58, .86, zz), cr = lerp(m.w, f.w / S, ss(0, .7, zz)), io = ss(.72, 1, zz) * (1 - ss(0, .25, q));
  MR = null;
  for (let j = 0; j < N; j++) {
    const o = main(j), g = MAP[j], dj = Math.abs(j - pos.x); let r, op = 1;
    if (j === cur) { const w = cr * c.s; r = { x: c.x + (g.x + g.w / 2) * c.s - w / 2, y: c.y + g.y * c.s, w, h: g.h * c.s }; if (zz === 1 && !res.x) r = { x: f.x + sx, y: f.y, w: f.w, h: f.h }; MR = r; }
    else { r = { x: c.x + g.x * c.s, y: c.y + g.y * c.s, w: g.w * c.s, h: g.h * c.s }; op = dj < 1.7 ? 1 - q : fade; if (dj < 1.7 && strip > 0) { const l = off(j), a = { x: l.x + shift(j), y: l.y, w: l.w, h: l.h }; r = strip === 1 ? a : { x: lerp(r.x, a.x, strip), y: lerp(r.y, a.y, strip), w: lerp(r.w, a.w, strip), h: lerp(r.h, a.h, strip) }; } else if (strip === 1) op = 0; }
    op *= WK[j].ac; const big = Math.abs(j - cur) <= 1; put(o, r, op, j === cur && zz > .02 ? 5 : mv.x !== 1 && WK[j].far ? 3 : 1, big && (zz > .001 || z.t > .5) ? off(j).h : g.h);
  }
  for (let j = 0; j < LIM; j++) { const K = WK[j], dd = j - pos.x, a = io * (j === cur && zz > .98 ? cl(1.12 - Math.abs(dd) * 4, 0, 1) : cl(1 - Math.abs(dd) * 2.6, 0, 1)); if (!K.inf) continue; const ox = shift(j) * (K.F?.bar ? .25 : 1); if (K.inf) { K.inf.style.opacity = a.toFixed(3); K.inf.style.visibility = a > .01 ? '' : 'hidden'; K.inf.style.transform = `translateX(${X6(ox)}px)`; }
    if (K.inf) K.el.forEach((o, k) => { if (!o || k === K.sel) return; const r = o.rs.r, sl = K.slots[k], big = r.h > (sl ? sl.h * 1.15 : 60); put(o, { ...r, x: r.x + ox }, sl ? big ? Math.max(a, .001) : a : a * cl((r.h - 40) / 200, 0, 1), big ? 4 : 2, sl ? sl.h : 60); }); }
  const lo = 1 - ss(.02, .3, zz); lab.style.opacity = (lo * ss(.55, 1, mv.x)).toFixed(3); lab.style.transform = `translate(${X6(c.x)}px,${X6(c.y)}px) scale(${c.s.toFixed(4)})`; mh.style.opacity = lo.toFixed(3); foot.style.opacity = (1 - ss(.03, .14, zz)).toFixed(3); mh.style.pointerEvents = lo > .9 ? 'auto' : 'none'; mh.style.visibility = lo > .02 ? '' : 'hidden';
  { const g = sR ? sR.r : MAP[mapSel], b = 4; selB.style.opacity = lo.toFixed(3); if (lo > 0) { selB.style.transform = `translate(${X6(c.x + g.x * c.s - b)}px,${X6(c.y + g.y * c.s - b)}px)`; selB.style.width = X6(g.w * c.s + 2 * b) + 'px'; selB.style.height = X6(g.h * c.s + 2 * b) + 'px'; } }
  const vo = C.it.v && q === 0 ? ss(.9, 1, zz) * (1 - cl((Math.abs(sx) - 4) / 86, 0, 1)) * ss(250, 330, MR.w) : 0, lv = vo > 0; ln.style.opacity = vo.toFixed(3); ln.style.pointerEvents = vo > .9 ? 'auto' : 'none'; if (lv) { ln.style.width = X6(MR.w) + 'px'; ln.style.transform = `translate(${X6(MR.x)}px,${X6(MR.y + MR.h - 18)}px)`; }
  { vc.style.opacity = vo.toFixed(3); vc.style.pointerEvents = vo > .9 ? 'auto' : 'none'; if (vo) vc.style.transform = `translate(${X6(MR.x + 14)}px,${X6(MR.y + MR.h - 66)}px)`; }
  pp.style.transform = `translate(${X6(MR.x + MR.w / 2)}px,${X6(MR.y + MR.h / 2)}px)`; const eo = ss(.9, 1, zz) * (1 - ss(0, .2, q)); eP.style.opacity = cur ? eo : 0; eN.style.opacity = cur < LIM - 1 ? eo : 0; eP.style.visibility = eN.style.visibility = eo > .02 ? '' : 'hidden'; vc.style.visibility = ln.style.visibility = vo > .02 ? '' : 'hidden'; mm.style.opacity = 1 - ss(0, .3, q); mm.style.visibility = q > .3 ? 'hidden' : '';
}
let slow = 0;
function tick(t) {
  const dt = Math.min(.034, Math.max(.001, (t - last) / 1000)); last = t; let a = false;
  if (calm.matches) for (const s of [pos, z, res, tt, mv]) { if (s !== pos || !drag) s.x = s.t, s.v = 0; } if (!(drag?.on)) a = pos.step(dt) || a; a = z.step(dt) || a; a = res.step(dt) || a; a = tt.step(dt) || a; a = mv.step(dt) || a; if (z.x < .98 && MAP[mapSel]) { if (!sR) sR = new Rs(MAP[mapSel]); if (z.x > .05 || mv.x !== 1 || calm.matches) sR.jump(MAP[mapSel]); else sR.to(MAP[mapSel]); a = sR.step(dt) || a; } for (let j = Math.max(0, cur - 1); j <= Math.min(LIM - 1, cur + 1); j++) for (const o of WK[j].el) if (o?.rs) { if (calm.matches) o.rs.s.forEach(s => s.jump(s.t)); a = o.rs.step(dt) || a; }
  if (a || dirty) { dirty = false; st.classList.toggle('mv', a); draw(); if (!(++slow % 6)) media(); }
  if (a || drag?.on) raf = requestAnimationFrame(tick); else { raf = 0; rest(); }
}
let restT, adT; const addr = () => { const h = '#' + adr(); if (shown && z.t > .5 && !TH?.classList.contains('on') && location.hash !== h) history.replaceState(history.state, '', location.pathname + h); };
const adr = () => WK[cur].id + (WK[cur].sel ? ':' + (WK[cur].sel + 1) : '');
function rest() { near(); draw(); clearTimeout(restT); restT = setTimeout(() => { settled = 1; media(); tube(); const o = main(cur); if (o.it.full && z.x === 1 && !o.hq) { o.hq = 1; const i = new Image(); i.src = url(o.it.full); i.decode().then(() => { if (o.img) o.img.src = i.src; }).catch(() => { }); } if (TOOL && z.x === 1) { curData(WK[cur]); if (!tryOn && !busy() && !(navigator.connection || {}).saveData) restT = setTimeout(() => { if (!tryOn && !busy()) warm(WK[cur], 0); }, 2500); } }, 140); media(); addr(); speak(); }
let spT; const speak = () => { clearTimeout(spT); spT = setTimeout(() => { const i = z.t > .5 ? cur : mapSel, s = !nope.hidden ? nope.textContent : `${z.t > .5 ? '' : (FN || '전체') + ` ${LIM}개 중 `}${WK[i].w.title}, ${i + 1} / ${LIM}`; if (live.textContent !== s) live.textContent = s; }, 200); };
setInterval(() => { if (settled && !raf) media(); }, 700);
/* 재생 눈금 + 도구 녹화의 커서 */
(function prog() { requestAnimationFrame(prog); if (!shown) return; const o = main(cur), v = o?.v; if (!v || z.x < .98) { cu.style.opacity = 0; return; } const d = v.duration || o.it.dur || 1, t = v.currentTime; ln.firstChild.style.transform = `scaleX(${(t / d).toFixed(4)})`; if (TOOL) toolTick(WK[cur], t, d); })();

/* ---------- 고정 글 ---------- */
const mmS = mk('span'), mmT = mk('span', 't'); mm.append(mmT, mmS);
function ui() { const K = WK[cur], m = z.t < .5; mmT.innerHTML = m ? `닫기<small>${''}</small>`.replace(/<small>.*/, `<small>${mapSel + 1} / ${LIM}</small>`) : `전체 보기<small>${fresh ? (touch ? '밀면' : '휠을 굴리면') + ' 다음 ' + (TOOL ? '도구' : '작품') : `${FN ? esc(FN) + ' · ' : K.ch ? K.ch + ' · ' : ''}${cur + 1} / ${LIM}`}</small>`; $$('rect', mmS).forEach((r, i) => r.classList.toggle('c', i === (m ? mapSel : cur))); vcUI(); eP.disabled = !cur; eN.disabled = cur >= LIM - 1; WK.forEach((k, j) => { const e = main(j)?.e; if (e) { e.tabIndex = -1; e.setAttribute('role', 'img'); e.setAttribute('aria-label', k.w.title); } }); }
function foots() { if (TOOL) { const K = WK[mapSel]; foot.innerHTML = `<div class="bar" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)"><div style="min-width:0"><h2>${esc(K.t)}<small>${esc(K.w.type)}</small></h2><p>${esc(K.w.copy.one)}</p></div><div><p class="j1">${esc(K.w.contrib)}</p><p>${esc((K.w.copy.proof || []).slice(0, 2).join(', '))}</p></div></div>`; return; } foot.innerHTML = `<div class="bar">${barHTML(WK[mapSel], true)}</div>`; }
function hover(j) { if (j === mapSel) return; mapSel = j; foots(); ui(); clearTimeout(hover.t); hover.t = setTimeout(media, 90); poke(); }
function labels() { const WK = V0(), MAP = WK.map(k => k.g); lab.innerHTML = ''; { const l = LIM < N ? L28 : L28 = Math.max(GL, Math.min(...MAP.map(g => g.x))); mh.style.left = mh.style.right = nope.style.right = l + 'px'; } if (TOOL) WK.forEach((K, i) => { const g = MAP[i], e = mk('p', 'tl', `<b>${esc(K.t)}</b>${K.t.length > 16 ? '' : esc(K.w.type)}`); e.style.cssText = `left:${g.x}px;top:${g.y + g.h + 7}px;width:${Math.max(g.w, g.h * 1.6)}px`; lab.append(e); }); else { WK.forEach((K, i) => { const g = MAP[i], e = mk('p', 'nm', esc(WK.filter(k => k.t === K.t).length > 1 && K.sub ? K.t.split(' ')[0] + ' ' + K.sub.replace('유저향 ', '') : K.t)); e.dataset.i = i; e.style.cssText = `left:${g.x}px;top:${g.y + g.h + 3}px;width:${g.w}px`; lab.append(e); }); WK.forEach((k, i) => { const p = WK[i - 1], nw = !p || p.ci !== k.ci; if (!k.ch || !nw && MAP[i].r === MAP[i - 1].r) return; const e = mk('p', 'ch', `${esc(k.ch)}${nw ? `<b>${WK.filter(x => x.ci === k.ci).length}</b>` : ''}`); e.style.cssText = `left:${MAP[i].x}px;top:${MAP[i].y - 23}px`; lab.append(e); }); }
  const w = 104, x0 = Math.min(...MAP.map(g => g.x)), x1 = Math.max(...MAP.map(g => g.x + g.w)), y0 = Math.min(...MAP.map(g => g.y)), y1 = Math.max(...MAP.map(g => g.y + g.h)), s = Math.min(w / (x1 - x0), 60 / (y1 - y0), 15 / MAP[0].h * (TOOL ? 2 : 1)); mmS.innerHTML = `<svg width="${((x1 - x0) * s).toFixed(1)}" height="${((y1 - y0) * s).toFixed(1)}" aria-hidden="true">${MAP.map(g => `<rect x="${((g.x - x0) * s).toFixed(1)}" y="${((g.y - y0) * s).toFixed(1)}" width="${(g.w * s - .6).toFixed(1)}" height="${(g.h * s).toFixed(1)}"/>`).join('')}</svg>`; }

/* ---------- 도구 ---------- */
const embeds = K => K.w.links.embeds?.length ? K.w.links.embeds : K.w.links.embed ? [{ label: '체험판', src: K.w.links.embed }] : [];
function toolInfo(K, I, F, at) {
  const w = K.w, E = embeds(K), caps = K.tf?.caps, b = at(mk('div', 'bar'), { width: (caps ? W - MW - 12 : F.sx) - 28, height: TB, paddingLeft: GL }), lk = links(K); b.classList.add('tb3');
  b.innerHTML = `<div style="min-width:0"><h2>${esc(K.t)}</h2><p>${esc(w.copy.one)}</p><p style="-webkit-line-clamp:1"><b>${esc(w.contrib.split(' · ')[0])}</b> · ${esc(w.period.trim())}</p></div><div style="min-width:0">${caps ? `<div class="caps">${caps.map((c, i) => `<button data-c="${i}">${esc(c[1])}<i></i></button>`).join('')}</div>` : ''}<p style="margin-top:${caps ? 8 : 0}px;-webkit-line-clamp:${caps ? 1 : 3}">${caps ? '' : '<b>화면 위에서 좌우로 움직이면</b> 작업 화면과 완성 렌더가 같은 순간으로 비교됩니다. '}${esc((caps ? w.copy.proof : w.copy.proof || []).join(', '))}</p></div><div>${DET}${E.length ? '<button class="go" type="button">직접 써 보기</button>' : ''}</div>`; $('div:last-child', b).className = 'act'; main_det(b); if (mock(K)) { const e = mk('p', 'exs ex', '예시 데이터'); e.style.cssText = `right:${W - F.x - F.w + 12}px;top:${F.y + 12}px`; I.append(e); }
  if (caps) $$('.caps button', b).forEach((e, i) => e.onclick = () => { const v = main(cur).v; if (v) { v.currentTime = caps[i][0] + .01; paused = false; media(); } });
  const g = $('.go', b); if (g) { g.onclick = () => tryIt(); g.onpointerenter = () => warm(K, 0); g.onfocus = () => warm(K, 0); } I.append(b);
}
function curData(K) { if (!K.tf || K.cd) return; K.cd = {}; fetch(url(K.tf.data)).then(r => r.json()).then(d => K.cd = d).catch(() => { }); }
let lastT = 0, inF = false;
function toolTick(K, t, d) {
  const caps = K.tf?.caps, I = K.inf; if (!I || !MR) return; if (caps) { let k = caps.length - 1; while (k && caps[k][0] > t + .02) k--; $$('.caps button', I).forEach((b, i) => { if (b.classList.contains('on') !== (i === k)) b.classList.toggle('on', i === k); const a = caps[i][0], z = caps[i + 1]?.[0] ?? d; b.lastChild.style.transform = `scaleX(${cl((t - a) / (z - a), 0, 1).toFixed(3)})`; }); }
  const c = K.cd?.cur; if (!c?.length || tryOn || Math.abs(pos.x - cur) > .01 || calm.matches) { cu.style.opacity = 0; return; } let lo = 0, hi = c.length - 1; while (lo < hi) { const q = (lo + hi + 1) >> 1; if (c[q][0] <= t) lo = q; else hi = q - 1; } const a = c[lo], b = c[lo + 1] || a, u = b[0] > a[0] ? cl((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
  cu.style.opacity = inF ? .25 : 1; cu.style.transform = `translate(${X6(MR.x + lerp(a[1], b[1], u) * MR.w - 4)}px,${X6(MR.y + lerp(a[2], b[2], u) * MR.h - 2)}px)`; if ((K.cd.clk || []).some(x => x > lastT && x <= t && t - lastT < .3)) { cu.classList.remove('hit'); void cu.offsetWidth; cu.classList.add('hit'); } lastT = t;
}
let fr = null; // {id,k,f,ok}
const msg = $('.msg', tr), tb = $('.tb', tr), mark = mk('div', '', '<span></span>'); mark.id = 'mark'; if (TOOL) $('.fr', tr).append(mark);
/* 들어가서 가장 먼저 해 볼 일. at이 있으면 도구 안의 실제 단추를 찾아 둘러 줌(같은 출처만), 외부 주소 도구는 글로만 */
const TASK = {
  'previz-studio': ['「폰 화면」을 누르면 폰 카메라가 보는 화면으로 들어갑니다', '#mCam', '지금 보이는 것이 폰 카메라 시점입니다. 왼쪽 장면을 누르면 저장된 구도로 바뀝니다'],
  'runner-prompt-studio': ['「랜덤 변주」를 누르면 문장이 통째로 다시 써집니다', '#shuffle', '새 조합의 문장이 나왔고 원칙 검사도 다시 돌았습니다'],
  'karrotfield': ['모델을 바꾸면 Generate 단추의 값이 다시 계산됩니다', d => [...d.querySelectorAll('button')].find(b => /^Soul 2\.0/.test(b.textContent.trim()) && b.getBoundingClientRect().width > 40), '고른 모델에 맞춰 값이 다시 계산됩니다'],
  'hf-unlimited-runner': ['「생성」을 눌러 다음 라운드를 대기열에 걸어 봅니다', '#genOpen', '요청을 적어 넣으면 예시 대기열에 쌓입니다'],
  'creativereporter': ['점 하나가 광고 소재 하나입니다. 가장 오른쪽 점을 눌러 봅니다', d => [...d.querySelectorAll('circle.qb')].filter(c => { const r = c.getBoundingClientRect(); return r.width && r.y > 120 && r.y < innerHeight; }).sort((a, b) => b.getBoundingClientRect().x - a.getBoundingClientRect().x)[0], '그 소재의 성과 상세입니다. 화면의 수치는 예시 데이터입니다'],
  'creativenamer': ['서비스에서 「알바」를 고르면 규칙에 맞는 파일 이름이 바로 바뀝니다'],
  'itempalette': ['「워너비 패피」를 고르면 광고에 넣을 매물이 추천됩니다'],
  'promptlibrary': ['「시네마틱 영상 세트」를 누르면 프롬프트 한 줄이 조립됩니다'] };
let did = false; const task = t => { const e = $('.tk', tb); if (e) e.textContent = t; };
const mock = K => /예시/.test(K.w.copy.try || '');   // 실제 수치가 아닌 도구에는 늘 표시
function warm(K, k) { const e = embeds(K)[k]; if (!e) return; if (fr && fr.id === K.id && fr.k === k) return fr; fr?.f.remove(); const f = mk('iframe'), me = fr = { id: K.id, k, f, ok: false, bad: false }; f.title = `${K.t} ${e.label}`; f.allow = 'fullscreen; clipboard-write'; f.inert = true; const u = url(e.src);
  const start = () => { f.src = u; }; f.onload = () => { if (!f.src) return; me.ok = true; try { const d = f.contentDocument; f.contentWindow.addEventListener('keydown', x => { if (x.key === 'Escape' && !x.defaultPrevented) untry(); }); d.addEventListener('pointerdown', x => { const r = spot(); if (r && x.clientX >= r.x - 6 && x.clientX <= r.right + 6 && x.clientY >= r.y - 6 && x.clientY <= r.bottom + 6) { did = true; mark.classList.remove('on'); task(TASK[K.id][2]); } }, true); } catch { } setTimeout(() => { f.classList.add('ok'); if (fr === me) { clearTimeout(slowT); msg.classList.remove('on'); } }, 120); };
  const go = () => setTimeout(start, tryOn && tt.x < .9 && !calm.matches ? 480 : 0);   // 커지는 동안에는 무거운 도구를 불러오지 않음
  if (/^https?:/.test(e.src)) fetch(u, { mode: 'no-cors' }).then(go).catch(() => { me.bad = true; if (fr === me && tryOn) bad(); }); else go(); $('.fr', tr).prepend(f); return me; }
const bad = () => { msg.textContent = '지금 연결되지 않습니다. 오른쪽 위 「새 창」으로 열어 주세요'; msg.classList.add('on'); };
const spot = () => { const t = fr && TASK[fr.id]; if (!t?.[1] || fr.k) return null; try { const d = fr.f.contentDocument, n = typeof t[1] === 'function' ? t[1](d) : d.querySelector(t[1]), r = n?.getBoundingClientRect(); return r?.width ? r : null; } catch { return null; } };
const place = () => { const r = tryOn && !did && fr?.ok && tr.classList.contains('live') ? spot() : null; mark.classList.toggle('on', !!r); if (r) { mark.style.cssText = `left:${r.x - 6}px;top:${r.y - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`; mark.classList.toggle('up', r.bottom > H - TRY - 60); mark.classList.toggle('rt', r.x > W * .75); } };
let slowT, plT, stack = 0;   // stack: 뒤로 가기로 체험판이 닫히게 쌓은 주소
function tryIt(k = 0, s3) { const K = s3 ? P3 : WK[cur], E = s3 ? embeds(K).slice(0, 1) : embeds(K); if (!E.length) return; const re = tryOn; tryOn = true; did = !!s3; seen(); if (s3) scene3(s3); const f = warm(K, k); clearTimeout(slowT); msg.classList.remove('on'); if (!f.ok) slowT = setTimeout(() => { if (tryOn && !f.ok && !f.bad) { msg.textContent = '도구를 여는 중'; msg.classList.add('on'); } }, 600); if (f.bad) bad();
  tb.innerHTML = `<b>${esc(K.t)}</b>${mock(K) ? '<span class="exs">예시 데이터</span>' : ''}${E.length > 1 ? `<span class="em">${E.map((e, i) => `<button type="button" class="${i === k ? 'on' : ''}" aria-pressed="${i === k}">${esc(e.label.replace(' (GitHub Pages)', ''))}</button>`).join('')}</span>` : ''}<p class="tk" aria-live="polite">${esc(s3 ? '이 장면을 잡은 폰 카메라 화면입니다. 「편집 뷰」를 누르면 매장 전체가 보입니다' : k ? '' : (TASK[K.id] || [K.w.copy.try || ''])[0])}</p><a class="lk" target="_blank" rel="noopener" href="${url(E[k].src)}">새 창</a><button class="x" type="button">닫기${/^https?:/.test(E[k].src) ? '' : ' <kbd>Esc</kbd>'}</button>`; $$('.em button', tb).forEach((b, i) => b.onclick = () => tryIt(i)); $('.x', tb).onclick = () => untry(); tr.classList.add('on');
  const M = main(cur); if (M.v) { M.v.pause(); M.v.classList.remove('on'); }   // 녹화를 걷고 첫 화면으로 → 같은 첫 화면의 실제 도구로 이어짐
  if (!re) { addr(); stack = 1; history.pushState({ ch: 't' }, '', location.href); tt.set(.52).t = 1; $('.x', tb).focus({ preventScroll: true }); } setTimeout(() => { if (tryOn && fr) { tr.classList.add('live'); fr.f.inert = false; place(); } }, calm.matches || re ? 0 : 430); clearInterval(plT); plT = setInterval(place, 300); media(); poke(); }
function untry(pop) { if (!tryOn) return; tryOn = false; clearInterval(plT); clearTimeout(slowT); mark.classList.remove('on'); tr.classList.remove('live'); msg.classList.remove('on'); if (fr) fr.f.inert = true; setTimeout(() => { if (!tryOn) tr.classList.remove('on'); }, 230); tt.set(.46).t = 0; st.focus({ preventScroll: true }); if (!pop && stack && history.state?.ch === 't') history.back(); stack = 0; main(cur).v?.classList.add('on'); media(); poke(); const f = fr; setTimeout(() => { if (!tryOn && fr === f && f && WK[cur].id !== f.id) { f.f.remove(); fr = null; } }, 20000); }
addEventListener('popstate', () => { if (tryOn) { untry(true); return; } if (!shown || TH?.classList.contains('on')) return; const m = history.state?.ch === 'm', h = '#' + adr(); if (backing) { backing = false; if (z.t > .5) history.pushState({ ch: 'w' }, '', h); else history.replaceState(history.state, '', h); return; } if (m) { if (z.t > .5) zoom(0); history.replaceState(history.state, '', h); } else if (!m && z.t < .5) { if (WK.findIndex(k => k.id === fromHash()) >= LIM) wide(); zoom(1, Math.max(0, WK.findIndex(k => k.id === fromHash()))); } });

/* 채널 ↔ 상영관: 보던 그림이 그대로 자리만 옮긴다(비율이 같을 때). 새 영상이 준비될 때까지는 보던 장면을 덮어 둔다 */
const snap = (src, w, h) => { const c = mk('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; return c; }, EZ = 'cubic-bezier(.32,.72,0,1)';
function fly(open) { const M = main(cur), r = M.e.getBoundingClientRect(), src = M.v?.readyState > 1 ? M.v : M.img; open(); if (!TH || calm.matches || !src || z.x !== 1) return; const s = TH.querySelector('.stage'), v = TH.querySelector('.vw'), vd = v?.querySelector(':scope>video'); if (!s || !vd) return;
  TH.style.transition = s.style.transition = 'none'; TH.style.opacity = s.style.opacity = 1; s.style.transform = 'none'; const b = v.getBoundingClientRect(); let cv; const off = () => { cv?.remove(); vd.style.background = ''; M.e.style.visibility = ''; TH.style.transition = TH.style.opacity = ''; s.style.cssText = ''; };
  if (!b.width || Math.abs(b.width / b.height / (r.width / r.height) - 1) > .03) return off(); try { cv = snap(src, r.width, r.height); } catch { return off(); } vd.style.background = 'none'; v.prepend(cv); M.e.style.visibility = 'hidden';
  TH.animate([{ backgroundColor: 'rgba(11,11,13,0)' }, { backgroundColor: 'rgb(11,11,13)' }], { duration: 260 }); for (const x of TH.querySelectorAll('.top,.meta,.ctl,.panel,.veil')) x.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: 520 });
  const a = v.animate([{ transformOrigin: '0 0', borderRadius: 0, boxShadow: 'none', transform: `translate(${r.x - b.x}px,${r.y - b.y}px) scale(${r.width / b.width},${r.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: EZ }); a.onfinish = a.oncancel = off; }
function land() { const v = TH.querySelector('.vw'), vd = v?.querySelector(':scope>video'), M = main(cur), F = WK[cur].F; if (!vd || !vd.videoWidth || !M.v || !F || z.x !== 1 || calm.matches) return; const b = v.getBoundingClientRect(), h = HOST.getBoundingClientRect(); if (!b.width || Math.abs(b.width / b.height / (F.w / F.h) - 1) > .03) return; let cv; try { cv = snap(vd, F.w, F.h); } catch { return; }
  M.e.append(cv); const off = () => cv.remove(); M.v.addEventListener('seeked', () => requestAnimationFrame(off), { once: true }); setTimeout(off, 1200); M.v.currentTime = vd.currentTime; M.rs.jump({ x: b.x - h.x, y: b.y - h.y, w: b.width, h: b.height }); M.rs.to(F); TH.querySelector('.stage').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); TH.style.transition = 'opacity .22s linear,visibility 0s .22s'; setTimeout(() => { TH.style.transition = ''; }, 300); }
/* 자세히: 기존 상영관을 보던 장면부터 엶(소리·조회수·만든 과정·공유 주소는 상영관 것) */
function detail() { const K = WK[cur], M = main(cur), nv = K.sel < K.vn; seen(); fly(() => PF.Theater.open(K.id, { queue: V0().map(k => k.id), autoplay: !TOOL, ...(nv && K.sel && !K.items[K.sel].sp ? { vi: K.sel } : M.v && !TOOL ? { at: M.v.currentTime } : {}) })); media(); }

/* 비교 화면에서 누른 장면을 3D 구도실로. 작품 화면이 그대로 도구가 된다 */
const P3 = BY['previz-studio'] && { id: 'previz-studio', t: '3D 구도실', w: BY['previz-studio'] };
const scene3 = id => { let n = 0; clearInterval(scene3.t); scene3.t = setInterval(() => { try { const d = fr.f.contentDocument, e = d.querySelector(`#p-shots [data-shot="${id}"]`); if (e) { clearInterval(scene3.t); e.click(); d.querySelector('#mCam')?.click(); } } catch { } if (++n > 80 || !tryOn) clearInterval(scene3.t); }, 150); };
const tryScene = () => { const s = main(cur).sp?.scene?.(); if (s && P3) tryIt(0, s[0].replace(/s$/, '')); };

/* ---------- 비교 화면 ---------- */
const ARR = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/></svg>';
const aimer = (o, fn) => { const e = o.e, p = x => { const r = e.getBoundingClientRect(); return cl((x.clientX - r.left) / r.width, .004, .996); }, ok = () => o === main(cur) && z.t > .5 && z.x > .98 && !drag?.on; let d = 0;
  e.addEventListener('pointermove', x => { if (ok() && (x.pointerType === 'mouse' || d)) fn(p(x)); }); e.addEventListener('pointerdown', x => { if (!ok() || x.pointerType === 'mouse') return; d = 1; e.setPointerCapture(x.pointerId); fn(p(x)); }); ['pointerup', 'pointercancel'].forEach(k => e.addEventListener(k, () => { d = 0; })); };
/* 같은 순간의 작업 화면(왼쪽)과 완성 렌더(오른쪽) */
function Wipe(o) { const box = mk('div', 'wp', `<video muted playsinline loop preload="metadata" aria-hidden="true"></video><div class="cl"><span class="tagl">작업 화면</span><span class="tagr">완성 렌더</span>${ARR}</div>`), a = box.firstChild, l = $('.cl', box); a.muted = true; o.e.append(box); const sp = new Sp(.5, .28); sp.e = .0004; let on = false, id = 0, touched = false;
  const set = x => { a.style.clipPath = `inset(0 ${(100 - x * 100).toFixed(2)}% 0 0)`; l.style.left = (x * 100).toFixed(2) + '%'; }; set(.5);
  const tick = t => { id = 0; if (!on) return; const b = o.v; if (b && b.classList.contains('on') && !b.paused) { if (a.paused) a.play().catch(() => { }); const d = a.currentTime - b.currentTime; if (Math.abs(d) < 1 && !a.seeking) { if (Math.abs(d) > .2) a.currentTime = b.currentTime; else a.playbackRate = Math.abs(d) > .02 ? cl(1 - d * 3, .7, 1.4) : 1; } } if (!touched && !calm.matches) sp.t = .5 + Math.sin(t / 1400) * .22; if (sp.step(.016)) set(sp.x); id = requestAnimationFrame(tick); };
  aimer(o, x => { touched = true; sp.t = x; if (calm.matches) { sp.jump(x); set(x); } });
  return { run(v) { if (v === on) return; on = v; if (on) { if (!a.src) a.src = url(o.it.v2); if (!id) id = requestAnimationFrame(tick); } else a.pause(); } }; }
/* 빵집: 3D 구도실에서 잡은 13장면 ↔ 완성 컷(site.js sweep). 누르면 그 장면의 구도가 3D 구도실에서 열린다 */
const Sweep = (o, K) => PF.sweep(o.e, K.w.media.videos[0].sd || K.w.media.videos[0].hd, { ok: () => o === main(cur) && z.t > .5 && z.x > .98 && !drag?.on && !tryOn, mini: () => !o.main, say: (i, s) => { const e = K.inf && $('.scn', K.inf); if (e) e.textContent = `${i + 1}/13 ${s[2]}`; } });

/* ---------- 손 ---------- */
let drag = null, moved = false, pts = new Map(), pin = null, idleT;
const ctl = e => e.target.closest?.('button:not(.edge),a,#ln,#try,#vc');
function idle() { st.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (!TOOL && z.t > .5 && WK[cur].F?.bar) st.classList.add('idle'); }, 2400); }
const press = (e, t) => { const x = e.clientX, it = t.closest?.('.it'), eg = t.closest?.('.edge'); if (z.t < .5) { if (it) openAt(+it.dataset.j); return; } if (eg) return go(eg === eN ? 1 : -1); if (!it) return x < 72 ? go(-1) : x > W - 72 ? go(1) : 0; if (+it.dataset.j !== cur) return go(Math.sign(+it.dataset.j - cur)); const k = +it.dataset.k; if (k !== WK[cur].sel) return pick(k); if (TOOL && embeds(WK[cur]).length) return tryIt(); if (main(cur).it.v) { if (!main(cur).sp) { paused = !paused; media(); } } else if (!main(cur).sp) detail(); else tryScene(); };
st.addEventListener('pointerdown', e => { if (e.button || ctl(e) || tryOn) return; seenMove(e); if (e.pointerType !== 'mouse' && main(cur).sp && z.t > .5 && main(cur).e.contains(e.target)) return;   // 손가락은 비교 선을 움직임
  pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: z.x }; drag = null; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.target, on: false, sp: !!main(cur).sp && z.t > .5 && main(cur).e.contains(e.target), h: [[e.timeStamp, e.clientX]], b: Math.round(pos.x), p: 0 }; });
addEventListener('pointermove', e => { if (!shown) return; if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pin && pts.size === 2) { const [a, b] = [...pts.values()]; if (z.x < .02 && pin.z < .02 && mapSel !== cur) { setCur(mapSel); pos.jump(cur); } z.jump(cl(pin.z + Math.log2(Math.hypot(a[0] - b[0], a[1] - b[1]) / pin.d) * .8, 0, 1)); poke(); return; }
  if (!drag || e.pointerId !== drag.id) { seenMove(e); return; }
  const dx = e.clientX - drag.x; if (drag.sp) { if (Math.hypot(dx, e.clientY - drag.y) > 6) drag.no = true; return; } if (!drag.on) { if (Math.abs(dx) < 6 || z.x < .9) { if (Math.abs(dx) > 6 || Math.abs(e.clientY - drag.y) > 6) drag.no = true; return; } drag.on = true; drag.x = e.clientX - Math.sign(dx) * 0; drag.b = cur; drag.s = shift(cur); pos.v = 0; st.setPointerCapture(e.pointerId); seen(); poke(); }
  const d = e.clientX - drag.x; drag.h.push([e.timeStamp, e.clientX]); if (drag.h.length > 8) drag.h.shift(); const s = drag.s + d; let p = drag.b - s / run(drag.b, s); const lo = Math.max(0, drag.b - 1), hi = Math.min(LIM - 1, drag.b + 1), rb = o => o * .3 / (1 + o * 1.2); p = p < lo ? lo - rb(lo - p) : p > hi ? hi + rb(p - hi) : p; pos.x = pos.t = p; dirty = true; if (!raf) poke(); });
const up = e => { pts.delete(e.pointerId); if (pin) { if (pts.size < 2) { pin = null; zoom(z.x > .5 ? 1 : 0); } return; } const g = drag; if (!g || e.pointerId !== g.id) return; drag = null; if (!g.on) { if (!g.no && e.type === 'pointerup') press(e, g.t); return; }
  const h = g.h.filter(q => e.timeStamp - q[0] < 120), a = h[0], v = a && h.length > 1 ? (h.at(-1)[1] - a[1]) / Math.max(8, h.at(-1)[0] - a[0]) * 1000 : 0, dd = run(g.b, g.b - pos.x || -v), mv = pos.x - g.b, proj = pos.x - v * .3 / dd + (Math.abs(mv) > .08 && -v * mv > -200 * Math.abs(mv) ? .36 * Math.sign(mv) : 0); const j = e.type === 'pointercancel' ? g.b : cl(Math.round(proj), Math.max(0, g.b - 1), Math.min(LIM - 1, g.b + 1)), px0 = pos.x; if (j !== cur) setCur(j); pos.x = px0; pos.set(.5, Math.abs(v) > 900 ? .88 : 1); pos.t = j; pos.v = cl(-v / dd, -9, 9); media(); poke(); };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
/* 마우스로 누른 단추에 초점이 남으면 다음 글쇠를 단추가 가져간다 → 무대로 돌려줌. 초점 테두리는 Tab으로 왔을 때만 */
root.addEventListener('click', e => { const b = e.detail && e.composedPath().find(x => x.tagName === 'BUTTON'); if (b && !tryOn && !busy()) st.focus({ preventScroll: true }); });
addEventListener('keyup', e => { if (e.key === 'Tab') st.classList.toggle('kb', root.activeElement === st); }); st.addEventListener('blur', () => st.classList.remove('kb')); st.addEventListener('pointerdown', () => st.classList.remove('kb'));
let lx = -1, ly = -1;
function seenMove(e) { if (e.clientX === lx && e.clientY === ly) return; lx = e.clientX; ly = e.clientY; moved = true; idle(); if (z.t < .5) { const it = at0(e).closest?.('.it'); if (it && z.x < .35) hover(+it.dataset.j); return; }
  if (e.pointerType === 'touch' || tryOn) return; const eg = at0(e).closest?.('.edge'), w = eg ? (eg === eN ? 1 : -1) : 0; if (!drag && !raf || w !== peek) { if (w !== peek) { peek = w; if (!gest.on && z.t === 1) { pos.set(.58); pos.t = cl(cur + w * .06, 0, LIM - 1); poke(); } } }
  if (TOOL) { const it = at0(e).closest?.('.it'); inF = !!it && +it.dataset.j === cur && +it.dataset.k === WK[cur].sel; } }
let peek = 0;
st.addEventListener('pointerleave', () => { if (peek) { peek = 0; if (!drag) { pos.t = cur; poke(); } } });
for (const b of [eP, eN]) b.addEventListener('click', e => { if (!e.detail) go(b === eN ? 1 : -1); });
mm.addEventListener('click', e => { if (e.detail) mm.blur(); toggle(); });
const wide = () => { fx = 0; if (qi) qi.value = ''; sift(); };   // 거르기 풀기
let backing = false;
const openAt = j => { if (!nope.hidden) { const k = WK[mapSel]; wide(); j = WK.indexOf(k); } if (j >= LIM) return; zoom(1, j); if (!drag && !backing) history.pushState({ ch: 'w' }, '', '#' + adr()); }, toMap = () => { addr(); zoom(0); if (backing) return; if (history.state?.ch === 'w') { backing = true; history.back(); } else history.pushState({ ch: 'm' }, '', location.href); };
const toggle = () => z.t > .5 ? toMap() : openAt(mapSel);

/* 휠: 한 번 밀면 한 편. 관성으로 남은 신호는 버리고, 다시 밀면(세기가 다시 커지면) 바로 받는다 */
const gest = { on: false, lock: false, sum: 0, t: 0, m: 0, at: 0, d: 0, n: 0 }; let gT, pT;
st.addEventListener('wheel', e => { if (tryOn || busy()) return; if (stacked && !e.ctrlKey) return; e.preventDefault(); const u = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
  if (e.ctrlKey) { idle(); const d = cl(e.deltaY * u, -40, 40); if (z.x < .02 && d < 0 && mapSel !== cur) { setCur(mapSel); pos.jump(cur); } z.jump(cl(z.x - d * .011, 0, 1)); gest.z = (gest.z || 0) * .6 - d; st.classList.toggle('map', z.x < .5); poke(); clearTimeout(pT); pT = setTimeout(() => { const q = z.x + gest.z * .012; gest.z = 0; zoom(q > .5 ? 1 : 0); }, 130); return; }
  if (z.t < .5) return; const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * u; if (!d) return; const t = performance.now(), a = Math.abs(d), G = gest, gap = t - G.t; G.t = t;
  if (gap > 150 && t - G.at > 280) { G.on = true; G.lock = false; G.sum = 0; G.m = 0; G.n = 0; }
  if (G.lock) { const since = t - G.at, notch = a >= 60 && a === Math.abs(G.d), again = a > G.m * 1.35 + 6 && G.n > 2; G.m = Math.max(a, G.m * .86) * .5 + a * .5; G.n++; const flip = Math.sign(d) !== Math.sign(G.d) && a > 8; G.d = d; if (!(since > 420 && notch) && !(since > 300 && again) && !(since > 120 && flip)) { arm(); return; } G.lock = false; G.sum = 0; }
  G.d = d; G.m = Math.max(G.m, a); G.sum += d; if (Math.abs(G.sum) >= 32) { G.lock = true; G.at = t; G.n = 0; go(Math.sign(G.sum)); G.sum = 0; } else { pos.t = cl(cur + G.sum / 520, -.05, LIM - .95); poke(); } arm(); }, { passive: false });
function arm() { clearTimeout(gT); gT = setTimeout(() => { gest.on = false; if (!gest.lock && !drag) { pos.t = cur; poke(); } gest.lock = false; gest.sum = 0; }, 160); }

/* 글쇠 */
let sp = null, kt = 0;
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || busy()) return; const k = e.key, tg = at0(e); if (tg.closest?.('input,textarea,select,[contenteditable]') || (stacked && !HOST.matches(':focus-within'))) return; if (tryOn) { if (k === 'Escape') untry(); return; } const b = tg.closest?.('button,a'); if (b && (k === ' ' || k === 'Enter')) return; idle();
  const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[k];
  if (d) { e.preventDefault(); const t = performance.now(); if (e.repeat && t - kt < 240) return; kt = t; if (z.t > .5) return go(d); if (k === 'ArrowUp' || k === 'ArrowDown') { const g = MAP[mapSel], c = g.x + g.w / 2, r = MAP.map((m, i) => [m, i]).filter(q => q[0].r === g.r + d && q[1] < LIM).sort((a, b) => Math.abs(a[0].x + a[0].w / 2 - c) - Math.abs(b[0].x + b[0].w / 2 - c))[0]; if (r) hover(r[1]); } else hover(step(d)); return; }
  if (k === ' ') { e.preventDefault(); if (e.repeat) return; sp = { t: performance.now(), out: z.t > .5 }; if (sp.out) seen(); toggle(); }
  else if (k === 'Enter') { e.preventDefault(); if (z.t < .5) openAt(mapSel); else if (TOOL) tryIt(); else if (main(cur).sp) tryScene(); else detail(); } else if (k === 'Escape') { if (z.t < .5) toggle(); } else if ((k === 'm' || k === 'M') && z.t > .5 && main(cur).it.au) hear(!sound); else if (k === 'Home' || k === 'End') { e.preventDefault(); const j = k === 'Home' ? 0 : LIM - 1; if (z.t < .5) hover(j); else if (j !== cur) { const s = Math.sign(j - cur); setCur(j); pos.jump(j - s); pos.t = j; near(); poke(); } }
  else if (/^[1-9]$/.test(k) && z.t > .5) pick(+k - 1); else if (qi && z.t < .5 && (k.length === 1 || k === 'Process') && !e.repeat) qi.focus(); });   // 지도에서 아무 글자나 치면 찾기

addEventListener('keyup', e => { if (e.key !== ' ' || !sp) return; const s = sp; sp = null; if (s.out && performance.now() - s.t > 320 && moved && z.t < .5) openAt(mapSel); }); // 누른 채 가리키고 떼면 바로 들어간다

/* 재생 위치 */
ln.addEventListener('pointerdown', e => { const v = main(cur).v; if (!v) return; ln.setPointerCapture(e.pointerId); ln.classList.add('d'); const s = x => { const r = ln.getBoundingClientRect(); v.currentTime = cl((x.clientX - r.left) / r.width, 0, .995) * (v.duration || 1); }; s(e); ln.onpointermove = s; ln.onpointerup = ln.onpointercancel = () => { ln.onpointermove = null; ln.classList.remove('d'); }; });

new IntersectionObserver(es => { const a = stacked && es.at(-1).intersectionRatio < .25; if (a !== away) { away = a; media(); } }, { threshold: [0, .25, .5] }).observe(HOST);

/* ---------- 시작 ---------- */
pb.onclick = () => { paused = !paused; media(); vcUI(); }; sb.onclick = () => hear(!sound);
const touch = matchMedia('(pointer:coarse)').matches; let stacked = false;
function size() { const w = HOST.clientWidth, h = HOST.clientHeight; if (!w || !h) return; W = w; H = h; TALL = stacked && innerHeight > innerWidth * .95; st.classList.toggle('pan', stacked); SB = TALL ? 310 : 92; TB = TALL ? 330 : 116; GL = TALL ? 28 : cl(Math.round(document.querySelector('.nav .lg')?.getBoundingClientRect().left || 28), 28, 57); MW = TALL ? 330 : 228 + GL; mm.style.width = MW + 'px'; mm.style.paddingRight = (TALL ? 24 : GL) + 'px'; foot.style.right = MW + 'px'; foot.style.paddingLeft = GL + 'px'; st.classList.toggle('tall', TALL); WK.forEach(k => { k.F = null; }); WK.forEach(k => { k.gc = null; }); relay(); WK.forEach((k, j) => { if (k.inf) { info(j); k.el.forEach((o, i) => o?.rs && o.rs.jump(i === k.sel ? k.F : k.slots[i] || o.rs.r)); } }); foots(); ui(); poke(); }
const jumpTo = id => { if (WK.findIndex(k => k.id === id) >= LIM) wide(); const j = WK.findIndex(k => k.id === id); if (j < 0 || j === cur) return j; if (tryOn) untry(true); setCur(j); pos.jump(j); mapSel = j; near(); foots(); ui(); poke(); return j; };
const hsh = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }, hp = () => hsh().split(':'), fromHash = () => WK.some(k => k.id === hp()[0]) ? hp()[0] : '', part = () => { const n = +hp()[1] - 1, K = WK[cur]; if (n > 0 && K.items[n] && K.id === hp()[0]) { mkEl(cur, n); K.sel = n; } }, isList = () => !!hsh() && !fromHash();

/* 넘겨 보기 ↔ 목록(기존 필터 목록·도구 설명). 조건이 붙은 주소(works.html#tool=…)는 목록부터 */
const SEG = [...document.querySelectorAll('.vseg button')];
function view(v, user) { const on = BD.dataset.stage === '2' && v === 'ch'; if (tryOn) untry(true);
  BD.classList.toggle('chv', on); const tl = innerHeight > innerWidth * .95; stacked = tl || innerHeight < 560; BD.classList.toggle('cht', on && stacked); BD.classList.toggle('chl', on && stacked && !tl); shown = on; SEG.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'ch') === on)));
  if (on) { if (user) { scrollTo(0, 0); history.replaceState(null, '', location.pathname + '#' + adr()); } size(); near(); if (TOOL) scrollTo(0, 0); media(); poke(); if (user) st.focus({ preventScroll: true }); }
  else { media(); if (user) { scrollTo(0, 0); history.replaceState(null, '', location.pathname + (TOOL ? '#' + WK[cur].id : '#view=list')); } if (TOOL && BD.dataset.stage === '2') PF.tools?.pick(fromHash() || WK[cur].id, false); } }
SEG.forEach(b => b.addEventListener('click', () => { if (b.dataset.v === 'list' && BD.classList.contains('cht')) { document.querySelector('main>.wrap').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); return; } view(b.dataset.v, true); }));

WK.forEach((k, j) => mkEl(j, 0)); { const j = WK.findIndex(k => k.id === fromHash()); cur = mapSel = j < 0 ? 0 : j; pos.jump(cur); part(); }
const first = !fromHash() && !calm.matches && PF.auto() && !sessionStorage.getItem('pf.ch' + TOOL); if (first) z.jump(0);
const S3 = hp()[2]; view(isList() ? 'list' : 'ch'); idle(); PF.vwReady?.then(() => { if (!TOOL) WK.forEach((k, j) => { if (k.inf) info(j); }); poke(); }); if (S3 && main(cur).sp?.scene && P3 && shown) setTimeout(() => tryIt(0, S3), 700);
if (first && shown) { sessionStorage.setItem('pf.ch' + TOOL, 1); z.t = 0; st.classList.add('map'); setTimeout(() => { if (z.t < .5 && mapSel === cur) { z.set(.85); zoom(1); setTimeout(() => z.set(.7), 1100); } }, 380); } else z.jump(1);   // 첫 등장: 전체가 한눈에 보인 뒤 첫 작품으로 다가감
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (shown) view('ch'); }, 60); });
new MutationObserver(() => view(shown ? 'ch' : isList() ? 'list' : 'ch')).observe(BD, { attributes: true, attributeFilter: ['data-stage'] });
let hold = 0; addEventListener('hashchange', () => { if (performance.now() < hold) return; if (isList()) { if (shown && !stacked) view('list'); return; } if (shown && !busy()) { const n = +hp()[1] - 1; if (fromHash()) { jumpTo(fromHash()); if (n > 0) pick(n); } } });
if (TH) { let was = false; new MutationObserver(() => { const on = TH.classList.contains('on'); if (on === was) return; was = on; if (!on && shown) { const id = TH.dataset.cur; hold = performance.now() + 900; if (PF.snd.get() !== null && navigator.userActivation?.hasBeenActive !== false) sound = PF.snd.get() === '0'; jumpTo(id); land(); st.focus({ preventScroll: true }); setTimeout(() => { if (!TH.classList.contains('on')) history.replaceState(history.state, '', location.pathname + '#' + adr()); }, 350); } media(); vcUI(); poke(); }).observe(TH, { attributes: true, attributeFilter: ['class'] }); }
addEventListener('blur', () => setTimeout(() => { if (shown && !tryOn && fr && root.activeElement === fr.f) st.focus({ preventScroll: true }); }, 0));
addEventListener('scroll', () => { if (shown && !stacked && scrollY) scrollTo(0, 0); });   // 체험판이 스스로 스크롤할 때 바깥까지 따라가지 않게
document.addEventListener('visibilitychange', () => media());
setTimeout(seen, 9000);
setTimeout(async () => { for (let j = 0; j < N; j++) await main(j).img?.decode().catch(() => { }); }, 900);
HOST.ch = { pos, z, WK, go, pick, zoom, tryIt, untry, view, get cur() { return cur; }, get tryOn() { return tryOn; }, get sound() { return sound; }, get shown() { return shown; } };   // 점검용
})();
