/* 작업·도구 탭 — 들어오면 전부가 썸네일로 보이고, 올린 것만 또렷해지며 그 자리에서 재생된다.
   작업: 누르면 상영관(site.js Theater). 도구: 누르면 시연 화면 → 「직접 써 보기」로 진짜 도구.
   자료·상영관·소리는 site.js(window.PF)의 것을 그대로 쓴다. 순서는 data/home.json 의 tabs, 글은 data/words.json */
(() => {
'use strict';
const PF = window.PF, G = document.getElementById('gal'); if (!PF || !G) return;
const TOOL = G.dataset.mode === 'tool', { url, esc, ico } = PF, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (s, r = G) => r.querySelector(s), $$ = (s, r = G) => [...r.querySelectorAll(s)], mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const X = PF.S.X, BY = PF.BY, CH = PF.S.H.tabs || {}, dm = k => +(document.body.dataset[k] || 1), cl = (v, a, b) => v < a ? a : v > b ? b : v;
const SEC = c => c.startsWith('d.') ? c + '.t' : c, CAMP = c => c.startsWith('d.');   // 구역 이름은 홈과 같은 글(words.json)을 씀
const dot = x => /[다요죠]$/.test(x || '') ? x + '.' : x || '', split = w => { const [a, ...b] = String(w.title).split(' — '); return [a, b.join(' — ')]; };

/* ---------- 칸 만들기: 내용이 다른 영상은 저마다 한 칸(규격만 다르면 한 칸) ---------- */
const chaps = TOOL ? [['', CH.tools || []]] : (CH.works || []).map(c => [c[0], c[1].slice()]);
{ const seen = new Set(chaps.flatMap(c => c[1])), rest = PF.DATA.filter(w => PF.isTool(w) === TOOL && !seen.has(w.id)).map(w => w.id); if (rest.length) chaps.push([TOOL ? '' : 'g.rest', rest]); }
const DK = {}; (PF.S.H.decks || []).forEach(d => (d.cards || []).forEach((c, n) => { const k = c.v || 0; DK[`${c.w}:${k}`] = `e.${d.id}.${n}`; if (!(c.w in DK)) DK[c.w] = k; }));   // 홈 묶음의 카드 이름과 규격을 그대로 따름
const epT = (id, k, x) => PF.t(DK[`${id}:${k}`] || '') || x;
const cells = [];
chaps.forEach(([ch, ids], ci) => ids.filter(i => BY[i]).forEach(id => {
  const w = BY[id], d = X[id] || {}, st = d.st || {}, m = w.media || {}, vs = m.videos || [], [a, b] = split(w), base = { w, id, ci, ch, k: 0 };
  if (TOOL) { cells.push({ ...base, t: a, s: b || w.type, img: d.tf ? d.tf.img : m.shot || m.poster, v: d.tf && d.tf.src, ar: 1.6 }); return; }
  /* 캠페인 구역에서는 편 이름이 굵은 글(캠페인 이름은 구역 제목에 있음), 종류 구역과 걸러 본 화면에서는 작품 이름이 굵은 글 */
  const E = PF.epsOf(w), C = CAMP(ch), one = (k, ep, o) => cells.push({ ...base, k, ek: k, t: C ? ep || a : a, ep: C ? '' : ep, ft: a, fe: ep, ...o });
  if (E) { E.forEach(e => one(e.k, epT(id, e.k, e.t), { img: e.v.thumb || (st[e.k] || {}).src || m.poster, c: (st[e.k] || {}).c, v: e.v.sd || e.v.hd, at: e.v.thumb ? 0 : (st[e.k] || {}).at || 0, ar: (e.v.w || 9) / (e.v.h || 16) })); return; }
  const k = C && st[DK[id]] ? DK[id] : 0, s = st[k] || {}, v = vs[k];
  one(k, b, { img: s.src || m.poster || m.shot, c: s.c, v: v && (v.sd || v.hd), at: s.at || 0, ar: !v && m.youtube ? 16 / 9 : s.ar || 16 / 9 });
}));

/* ---------- 틀 ---------- */
const FLT = TOOL ? [] : [['', () => 1], ...['3d', 'ai', 'motion', 'live', 'image'].map(k => [k, w => w.kinds.includes(k)]), ['own', w => w.group === 'personal']], fk = k => k ? `k.${k}` : 'g.all';
const parse = () => { const o = { kind: '', q: '', made: '' }; location.hash.slice(1).split('&').filter(Boolean).forEach(p => { const i = p.indexOf('='), k = i < 0 ? 'kind' : p.slice(0, i); let v = i < 0 ? p : p.slice(i + 1); try { v = decodeURIComponent(v); } catch (e) { } if (k === 'tool' || k === 'ch') o.q = v; else if (k in o) o[k] = v; }); return o; }, H = parse();   // #tool=·#ch=(상영관·이력서의 툴·매체 값)는 찾기 칸으로
let kind = FLT.some(f => f[0] === H.kind) ? H.kind : '', made = BY[H.made] ? H.made : '';
G.innerHTML = `<div class="wrap"><header class="gh">${TOOL ? PF.tt('h1', 'g.tool') : PF.tt('h1', 'g.work')}${TOOL ? PF.tt('p', 'g.toolp') : `<div class="gf" role="group" aria-label="분류">${FLT.map(f => `<button type="button" data-f="${f[0]}"><span data-t="${fk(f[0])}">${esc(PF.t(fk(f[0])))}</span><small></small></button>`).join('')}</div><input type="search" placeholder="작품 이름이나 툴로 찾기" aria-label="작품 찾기" autocomplete="off" spellcheck="false">`}</header><div class="gw"></div><p class="gn" hidden>찾는 작품이 없습니다. <button type="button">전체 보기</button></p></div>`;
const gw = $('.gw'), qi = $('input');
let last = -1, box = null; const secs = [], half = l => l.length < 5 && l.reduce((s, c) => s + c.ar, 0) < 2.4;
cells.forEach((c, i) => {
  if (c.ci !== last) { last = c.ci; const s = mk('section', 'gs'); if (c.ch) s.append(mk('h2', '', esc(PF.t(SEC(c.ch)) || '더 보기'))); if (c.ch) s.firstChild.dataset.t = SEC(c.ch); box = mk('div', 'gr'); s.append(box); secs.push([s, cells.filter(x => x.ci === c.ci)]); }
  const e = c.e = mk('a', 'gc', `<span class="gi"${c.c ? ` style="background:${c.c}"` : ''}><img src="${esc(url(c.img))}" alt="" ${i > 14 ? 'fetchpriority="low"' : ''} decoding="async" draggable="false"></span><span class="gt"><b>${esc(c.t)}</b>${TOOL ? `<small>${esc(BY[c.id].copy.one)}</small>` : PF.subT(c.w, c.ep)}</span>`); c.box = box;
  e.href = TOOL ? `#${c.id}` : `index.html?w=${encodeURIComponent(c.id)}${c.k ? `&v=${c.k}` : ''}`; e.dataset.i = i; e.setAttribute('aria-label', TOOL ? c.t : [c.ft, c.fe].filter(Boolean).join(', ')); box.append(e);
});
/* 세로 작품 서너 편뿐인 구역 둘이 이어지면 반 폭씩 나란히(오른쪽이 비지 않게) */
for (let i = 0; i < secs.length; i++) { const [s, l] = secs[i], n = secs[i + 1]; if (!TOOL && n && half(l) && half(n[1])) { const p = mk('div', 'g2'); p.append(s, n[0]); gw.append(p); i++; } else gw.append(s); }
const flat = mk('section', 'gs'), fbox = mk('div', 'gr'); flat.append(fbox); flat.hidden = true; gw.append(flat); let isFlat = false;   // 걸러 볼 때는 구역 없이 한 줄로 이어 보여 줌

/* ---------- 줄 맞춤: 줄마다 높이를 맞춰 끝선까지 채운다 ---------- */
let shownCells = cells;
const layout = () => {
  if (TOOL) return; const gap = 16;
  $$('.gr').forEach(r => {
    const W = r.clientWidth, a = $$('.gc:not([hidden])', r).map(e => cells[+e.dataset.i]); if (!a.length || !W) return;
    const T = 232 * [1, 1, 1.45, .6][dm('gsize')], sum = a.reduce((s, c) => s + c.ar, 0), full = sum * T + gap * (a.length - 1) > W * .6, H = l => (W - gap * (l.length - 1) - .5) / l.reduce((s, c) => s + c.ar, 0);
    let rows = [a]; if (full) { const best = [[0, []]]; for (let j = 1; j <= a.length; j++) for (let i = 0; i < j; i++) { const l = a.slice(i, j), v = best[i][0] + Math.log(H(l) / T) ** 2; if (!best[j] || v < best[j][0]) best[j] = [v, [...best[i][1], l]]; } rows = best[a.length][1]; }   // 줄 높이가 가장 고르게 되는 나누기
    rows.forEach(row => { const s = row.reduce((t, c) => t + c.ar, 0), h = Math.min(full ? T * 1.75 : T, (W - gap * (row.length - 1) - .5) / s); row.forEach(c => { c.e.style.width = (c.ar * h).toFixed(2) + 'px'; c.e.firstChild.style.height = h.toFixed(2) + 'px'; }); });
  });
};
new ResizeObserver(layout).observe(gw);

/* ---------- 거르기 ---------- */
const name = c => { c.e.querySelector('b').textContent = isFlat ? c.ft : c.t; if (!TOOL) c.e.querySelector('small').outerHTML = PF.subT(c.w, isFlat ? c.fe : c.ep); };
const sift = write => {
  const f = FLT.find(x => x[0] === kind), q = qi.value.trim(), pool = PF.MDATA.filter(w => !made || (w.made_with || []).includes(made)), hit = q ? new Set(PF.find(pool, q).map(w => w.id)) : new Set(pool.map(w => w.id));
  cells.forEach(c => { c.e.hidden = !(f[1](c.w) && hit.has(c.id)); }); shownCells = cells.filter(c => !c.e.hidden); const fl = !TOOL && !!(kind || q || made);
  if (fl !== isFlat) { isFlat = fl; cells.forEach(c => { (fl ? fbox : c.box).append(c.e); name(c); }); }
  secs.forEach(x => { x[0].hidden = fl; }); $$('.g2').forEach(x => { x.hidden = fl; }); flat.hidden = !fl;
  $$('.gf button').forEach((b, i) => { b.setAttribute('aria-pressed', b.dataset.f === kind); b.lastChild.textContent = cells.filter(c => FLT[i][1](c.w) && hit.has(c.id)).length; }); $('.gn').hidden = !!shownCells.length; out(); layout();
  if (write) history.replaceState(history.state, '', location.pathname + (kind || q || made ? '#' + [kind, made && `made=${made}`, q && `q=${encodeURIComponent(q)}`].filter(Boolean).join('&') : ''));
};

/* ---------- 올리면 그 칸만 또렷 + 재생 ---------- */
let on = null, tIn = 0, tOut = 0;
const ytOf = c => !c.v && ((c.w.media || {}).youtube || ''), kill = c => { if (!c) return; if (c.yt) { c.yt(); c.yt = null; } if (!c.vd) return; const v = c.vd; c.vd = null; v.classList.remove('on'); setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }, 160); };
const over = c => { clearTimeout(tOut); if (c === on) return; kill(on); if (on) on.e.classList.remove('on'); on = c; c.e.classList.add('on'); G.classList.add('foc'); clearTimeout(tIn); if (calm || !PF.auto() || !(c.v || ytOf(c))) return;
  tIn = setTimeout(() => { if (on !== c || document.querySelector('.theater.on')) return; if (!c.v) { c.yt = PF.ytBox(c.e.firstChild, ytOf(c)); return; } const v = c.vd = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.disablePictureInPicture = true; v.setAttribute('aria-hidden', 'true'); v.src = url(c.v); if (c.at) v.currentTime = c.at; c.e.firstChild.append(v); v.addEventListener('playing', () => { if (c.vd === v) v.classList.add('on'); }, { once: true }); v.play().catch(() => { }); }, 90); };
const out = () => { clearTimeout(tIn); clearTimeout(tOut); tOut = setTimeout(() => { kill(on); if (on) on.e.classList.remove('on'); on = null; G.classList.remove('foc'); }, 110); };
gw.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const a = e.target.closest('.gc'); a ? over(cells[+a.dataset.i]) : out(); });
gw.addEventListener('pointerleave', out);
gw.addEventListener('focusin', e => { const a = e.target.closest('.gc'); if (a && a.matches(':focus-visible')) over(cells[+a.dataset.i]); });
gw.addEventListener('focusout', out);
gw.addEventListener('click', e => { const a = e.target.closest('.gc'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const c = cells[+a.dataset.i]; if (TOOL) { Tool.open(c.id); return; }
  const at = c.vd && c.vd.readyState > 1 ? c.vd.currentTime : 0; out(); PF.Theater.open(c.id, { queue: [...new Set(shownCells.map(x => x.id))], autoplay: true, ...(c.k ? { vi: c.k } : at ? { at } : {}) }); });
gw.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], a = e.target.closest('.gc'); if (!a || !d && !/^Arrow(Up|Down)$/.test(e.key)) return; const l = $$('.gc').filter(x => x.offsetParent); let n; if (d) n = l[l.indexOf(a) + d]; else { const r = a.getBoundingClientRect(), s = e.key === 'ArrowDown' ? 1 : -1; n = l.map(x => [x, x.getBoundingClientRect()]).filter(p => (p[1].top - r.top) * s > r.height * .5).sort((p, q) => Math.abs(p[1].top - r.top) - Math.abs(q[1].top - r.top) || Math.abs(p[1].left + p[1].width / 2 - r.left - r.width / 2) - Math.abs(q[1].left + q[1].width / 2 - r.left - r.width / 2))[0]; n = n && n[0]; } if (n) { e.preventDefault(); n.focus(); } });

if (!TOOL) {
  $('.gf').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.f; made = ''; sift(true); scrollTo(0, 0); } });
  let t = 0; qi.value = H.q; qi.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => sift(true), 120); });
  $('.gn button').onclick = () => { kind = made = qi.value = ''; sift(true); };
  addEventListener('hashchange', () => { const k = location.hash.slice(1), o = parse(); if (o.q || o.made) { kind = FLT.some(f => f[0] === o.kind) ? o.kind : ''; made = BY[o.made] ? o.made : ''; qi.value = o.q; sift(); } else if (FLT.some(f => f[0] === k)) { kind = k; made = ''; qi.value = ''; sift(); } else if (BY[k] && !PF.isTool(BY[k])) PF.Theater.open(k, { queue: shownCells.map(x => x.id), autoplay: true }); });
  sift(); let h0 = ''; try { h0 = decodeURIComponent(location.hash.slice(1)); } catch (e) { } const [id, n] = h0.split(':'); if (BY[id] && !PF.isTool(BY[id])) { history.replaceState(null, '', location.pathname); PF.Theater.open(id, { queue: [...new Set(cells.map(c => c.id))], autoplay: true, ...(+n > 1 ? { vi: +n - 1 } : {}) }); }
}

/* ---------- 도구 하나: 시연 → 직접 써 보기 ---------- */
/* 들어가서 가장 먼저 해 볼 일. [안내, 단추 찾기, 누른 뒤 안내] — 도구 안의 실제 단추를 찾아 둘러 준다(같은 출처만) */
const TASK = {
  'previz-studio': ['「폰 화면」을 누르면 폰 카메라가 보는 화면으로 들어갑니다', '#mCam', '지금 보이는 것이 폰 카메라 시점입니다. 왼쪽 장면을 누르면 저장된 구도로 바뀝니다'],
  'shopbuilder': ['매장 보기를 누르면 가게 한 채가 통째로 보입니다', '[data-view="edit"]', '오른쪽 단추로 끌면 돌아갑니다. 왼쪽 앵글을 누르면 카메라가 옮겨 갑니다'],
  'aicast': ['부위를 고르고 「생성하기」를 눌러 보세요', d => [...d.querySelectorAll('button')].filter(b => /생성하기/.test(b.textContent)).pop(), '잠시 뒤 고른 조건에 가까운 실제 캐릭터 시트가 나옵니다'],
  'karrotfield': ['입력된 프롬프트로 한 장 만들어 보세요', 'button.x-a-gen', '잠시 뒤 결과가 맨 앞에 생깁니다. 누르면 프롬프트와 첨부가 보입니다'],
  'creativenamer': ['틀린 이름이 하나 들어 있습니다. 눌러서 고쳐 보세요', '#fix', '이제 위에서 조각을 골라 이름을 바꿔 보세요'],
  'creativereporter': ['점 하나가 광고 소재 하나입니다. 가장 오른쪽 점을 눌러 봅니다', d => [...d.querySelectorAll('circle.qb')].filter(c => c.getBoundingClientRect().width).sort((a, b) => b.getBoundingClientRect().x - a.getBoundingClientRect().x)[0], '그 소재의 성과 상세입니다. 화면의 수치는 예시 데이터입니다'] };
const Tool = TOOL && (() => {
  const ids = cells.map(c => c.id), V = mk('section', 'tv'); V.hidden = true; V.setAttribute('aria-label', '도구 시연'); G.append(V); let cur = null, d = null, raf = 0, fr = null, tryOn = false, pl = 0, did = false, prev = 0;
  const embeds = w => w.links.embeds && w.links.embeds.length ? w.links.embeds : w.links.embed ? [{ label: '체험판', src: w.links.embed }] : [];
  const draw = id => {
    const w = BY[id], [a, b] = split(w), tf = (X[id] || {}).tf, caps = (tf && tf.caps) || [], i = ids.indexOf(id), E = embeds(w), used = PF.DATA.filter(x => (x.made_with || []).includes(id)).slice(0, 4), c = w.copy; cur = id; d = null; tryOn = false; clearInterval(pl); if (fr) fr = null;
    V.innerHTML = `<div class="tvt"><button type="button" class="bk">${ico('chev-l', 'sm')}전체 도구</button><nav aria-label="다른 도구">${ids.map(x => `<button type="button" data-id="${esc(x)}"${x === id ? ' aria-current="true"' : ''}>${esc(split(BY[x])[0])}</button>`).join('')}</nav></div>
<div class="tvm"><div class="tvs">${tf ? `<video src="${esc(url(tf.src))}" poster="${esc(url(tf.img))}" muted loop playsinline preload="auto" aria-label="${esc(a)} 시연"></video><span class="cu" aria-hidden="true"><i></i><svg viewBox="0 0 26 26"><path d="M4 2l16.5 9.6-7.3 1.7-3.9 6.6z" fill="#0e0e10" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg></span>` : `<img src="${esc(url(w.media.shot || w.media.poster))}" alt="">`}</div>
<aside><h2 data-w="w.${esc(id)}.title">${esc(a)}</h2>${b ? `<p class="sb">${esc(b)}</p>` : ''}<p data-w="w.${esc(id)}.one">${esc(dot(c.one))}</p><dl>${c.how ? `<dt data-t="v.how">${esc(PF.t('v.how'))}</dt><dd data-w="w.${esc(id)}.how">${esc(dot(c.how))}</dd>` : ''}${c.gain ? `<dt data-t="v.gain">${esc(PF.t('v.gain'))}</dt><dd data-w="w.${esc(id)}.gain">${esc(dot(c.gain))}</dd>` : ''}</dl>${caps.length ? `<div class="caps">${caps.map((q, k) => `<button type="button" data-c="${k}"><i></i>${esc(q[1])}</button>`).join('')}</div>` : ''}<div class="tva">${E.length ? '<button type="button" class="btn acc go">직접 써 보기</button>' : ''}${(w.story || {}).steps || (w.media.images || []).length ? '<button type="button" class="btn ghost more">자세히</button>' : ''}</div>${used.length ? `<p class="us">이 도구로 만든 작업 ${used.map(x => `<a href="index.html?w=${esc(x.id)}">${esc(split(x)[0])}</a>`).join('')}</p>` : ''}</aside></div>`;
    V.querySelector('.bk').onclick = () => close(); V.querySelectorAll('nav button').forEach(x => x.onclick = () => { if (x.dataset.id !== cur) { history.replaceState(history.state, '', '#' + x.dataset.id); draw(x.dataset.id); } });
    const mo = V.querySelector('.more'); if (mo) mo.onclick = () => PF.Theater.open(cur, { queue: ids, autoplay: false }); const go = V.querySelector('.go'); if (go) go.onclick = () => tryIt(0);
    const v = V.querySelector('video'); if (v) { v.closest('.tvs').onclick = () => v.paused ? v.play() : v.pause(); V.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { v.currentTime = caps[+x.dataset.c][0] + .01; v.play().catch(() => { }); }); if (!calm && PF.auto()) v.play().catch(() => { }); fetch(url(tf.data)).then(r => r.json()).then(j => { if (cur === id) d = j; }).catch(() => { }); cancelAnimationFrame(raf); tick(id, v, tf); }
  };
  const tick = (id, v, tf) => { if (cur !== id || V.hidden) return; raf = requestAnimationFrame(() => tick(id, v, tf)); const t = v.currentTime, D = v.duration || tf.dur, caps = tf.caps || []; let k = caps.length - 1; while (k > 0 && caps[k][0] > t + .02) k--;
    V.querySelectorAll('.caps button').forEach((b, i) => { b.classList.toggle('on', i === k); const z = caps[i + 1] ? caps[i + 1][0] : D; b.firstChild.style.transform = `scaleX(${cl((t - caps[i][0]) / (z - caps[i][0]), 0, 1).toFixed(3)})`; });
    const cu = V.querySelector('.cu'), c = d && d.cur; if (!c || !c.length || tryOn) { cu.style.opacity = 0; return; } let lo = 0, hi = c.length - 1; while (lo < hi) { const q = (lo + hi + 1) >> 1; if (c[q][0] <= t) lo = q; else hi = q - 1; } const a = c[lo], b = c[lo + 1] || a, u = b[0] > a[0] ? cl((t - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    cu.style.opacity = 1; cu.style.transform = `translate(${((a[1] + (b[1] - a[1]) * u) * v.offsetWidth - 4).toFixed(1)}px,${((a[2] + (b[2] - a[2]) * u) * v.offsetHeight - 2).toFixed(1)}px)`; if ((d.clk || []).some(x => x > prev && x <= t && t - prev < .3)) { cu.classList.remove('hit'); void cu.offsetWidth; cu.classList.add('hit'); } prev = t; };
  /* 진짜 도구를 화면 가득 연다 */
  const tryIt = k => { const w = BY[cur], E = embeds(w), T = TASK[cur] || [], s = V.querySelector('.try') || mk('div', 'try'), re = tryOn; tryOn = true; did = false; const v = V.querySelector('.tvs video'); if (v) v.pause();
    s.innerHTML = `<div class="trb"><b>${esc(split(w)[0])}</b>${/예시/.test(w.copy.try || '') ? '<span class="ex">예시 데이터</span>' : ''}${E.length > 1 ? `<span class="em">${E.map((e, i) => `<button type="button" aria-pressed="${i === k}" data-k="${i}">${esc(e.label)}</button>`).join('')}</span>` : ''}<p aria-live="polite">${esc(k ? '' : T[0] || w.copy.try || '')}</p><a href="${esc(url(E[k].src))}" target="_blank" rel="noopener">새 창</a><button type="button" class="x">닫기 <kbd>Esc</kbd></button></div><div class="trf"><span class="ld">도구를 여는 중</span><iframe title="${esc(split(w)[0])} 체험판" allow="fullscreen; clipboard-write" src="${esc(url(E[k].src))}"></iframe><div class="mark"><span>여기를 눌러 보세요</span></div></div>`;
    if (!re) { V.append(s); document.body.classList.add('trying'); history.pushState({ gal: 't', n: (history.state || {}).gal === 'v' ? 2 : 0 }, '', location.href); } fr = s.querySelector('iframe'); const f = fr, mark = s.querySelector('.mark'), say = t => { s.querySelector('.trb p').textContent = t; };
    s.querySelectorAll('[data-k]').forEach(b => b.onclick = () => tryIt(+b.dataset.k)); s.querySelector('.x').onclick = shut; s.querySelector('.x').focus({ preventScroll: true });
    let seek = 0; const spot = () => { if (!T[1] || k) return null; try { const D = f.contentDocument, n = typeof T[1] === 'function' ? T[1](D) : D.querySelector(T[1]), r = n && n.getBoundingClientRect(); if (!r || !r.width) return null; const x = r.x + r.width / 2, y = r.y + r.height / 2; if (x < 0 || y < 0 || x > f.clientWidth || y > f.clientHeight) { if (seek++ < 6) n.scrollIntoView({ block: 'center', inline: 'nearest' }); return null; } const o = D.elementFromPoint(x, y); return o && (n.contains(o) || o.contains(n) && !o.matches('html,body') || o.tagName === n.tagName) ? r : null; }   /* 화면 밖이거나 다른 것에 가려져 있으면 표시하지 않음 */ catch (e) { return null; } };
    f.onload = () => { f.classList.add('ok'); try { f.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) shut(); }); const W = f.contentWindow, H = W.history; H.pushState = H.replaceState.bind(H); W.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href]'); if (!l || e.defaultPrevented || l.target || l.hasAttribute('download') || e.metaKey || e.ctrlKey || l.origin !== location.origin) return; e.preventDefault(); W.location.replace(l.href); });   /* 도구 안 이동은 뒤로 가기 기록에 남기지 않음 */ f.contentDocument.addEventListener('pointerdown', e => { const r = spot(); if (r && e.clientX >= r.x - 6 && e.clientX <= r.right + 6 && e.clientY >= r.y - 6 && e.clientY <= r.bottom + 6) { did = true; mark.classList.remove('on'); say(T[2] || ''); } }, true); } catch (e) { } };
    clearInterval(pl); pl = setInterval(() => { const r = !did && f.classList.contains('ok') ? spot() : null; mark.classList.toggle('on', !!r); if (r) { mark.style.cssText = `left:${r.x - 6}px;top:${r.y - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`; mark.classList.toggle('up', r.bottom > f.clientHeight - 60); mark.classList.toggle('rt', r.x > f.clientWidth * .75); } }, 300); };
  const untry = () => { if (!tryOn) return false; tryOn = false; fr = null; clearInterval(pl); document.body.classList.remove('trying'); const s = V.querySelector('.try'); if (s) s.remove(); const v = V.querySelector('.tvs video'), g = V.querySelector('.go'); if (v && !calm) v.play().catch(() => { }); if (g) g.focus({ preventScroll: true }); return true; };
  const shut = () => { const h = (history.state || {}).gal === 't'; untry(); if (h) history.back(); };
  let sy = 0, leave = 0, lt = 0;   // leave: 전체 도구로 나가는 중(도구 안에서 쌓인 기록을 건너뜀)
  const show = id => { if (V.hidden) sy = scrollY; out(); V.hidden = false; G.classList.add('one'); draw(id); scrollTo(0, 0); V.querySelector('.bk').focus({ preventScroll: true }); };
  const hide = () => { if (V.hidden) return; const id = cur; cur = null; V.hidden = true; V.innerHTML = ''; G.classList.remove('one'); scrollTo(0, sy); const a = cells.find(c => c.id === id); if (a) a.e.focus({ preventScroll: true }); };
  const open = id => { history.pushState({ gal: 'v' }, '', '#' + id); show(id); }, close = () => { const s = history.state || {}; if (s.gal === 'v' || s.gal === 't' && s.n) { hide(); leave = 8; history.back(); clearTimeout(lt); lt = setTimeout(() => { if (leave && ids.includes(location.hash.slice(1))) history.replaceState(null, '', location.pathname); leave = 0; }, 400); } else { history.replaceState(null, '', location.pathname); hide(); } };
  addEventListener('popstate', () => { if (document.querySelector('.theater.on')) return; if (leave) { if ((history.state || {}).gal && --leave) history.back(); else leave = 0; return; } if (untry()) return; const id = location.hash.slice(1); if (BY[id] && ids.includes(id)) { if (cur !== id) show(id); } else hide(); });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ids.includes(id) && cur !== id) show(id); });
  addEventListener('keydown', e => { if (V.hidden || document.querySelector('.theater.on,.gs.on')) return; if (e.key === 'Escape') { e.preventDefault(); tryOn ? shut() : close(); } else if (!tryOn && /^Arrow(Left|Right)$/.test(e.key)) { const n = ids[ids.indexOf(cur) + (e.key === 'ArrowRight' ? 1 : -1)]; if (n) { history.replaceState(history.state, '', '#' + n); draw(n); V.querySelector('.bk').focus({ preventScroll: true }); } } });
  const h = location.hash.slice(1); if (ids.includes(h)) show(h);
  return { open, tryIt, redraw: () => draw(cur), get cur() { return cur; }, get tryOn() { return tryOn; } };
})();
/* 고르기 화면에서 글이나 썸네일 크기를 바꾸면 그 자리에서 다시 맞춤 */
addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.pf === 'design') setTimeout(layout, 60); });
document.addEventListener('pf:say', () => { cells.forEach(c => { const w = PF.BY[c.id]; if (!w) return; const [a, b] = split(w); c.w = w; if (TOOL) { c.t = a; name(c); c.e.querySelector('small').textContent = w.copy.one; return; } const x = PF.epsOf(w) ? epT(c.id, c.ek, c.fe) : b; c.ft = a; c.fe = x; c.t = CAMP(c.ch) ? x || a : a; c.ep = CAMP(c.ch) ? '' : x; name(c); }); if (Tool && Tool.cur && !Tool.tryOn) Tool.redraw(); layout(); });
G.gal = { cells, tool: Tool };
})();
