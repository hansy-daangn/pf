/* KarrotField 체험판 — 원본 앱(index.html 의 module 스크립트)보다 먼저 실행된다.
   앱의 화면·동작 코드는 그대로 두고 네트워크 계층만 바꾼다.
   - 서버 요청(/functions/v1/…, /files/info, /auth/…)은 전부 이 파일이 예시로 응답한다. 밖으로 나가는 요청은 없다.
   - 결과물·프롬프트·첨부는 demo-data.js 에 있는 실제 생성 기록이다.
   - 사용자·금액·잔액·문의는 지어낸 예시다. ?as=admin 이면 관리자 화면. */
(function () {
  'use strict';
  var DATA = window.__KF_DATA;
  var ORIGIN = location.origin;
  var FN = ORIGIN + '/functions/v1/';
  var HERE = location.href.split('#')[0].split('?')[0];
  var MEDIA = new URL('./media/', HERE).href;
  var LOCAL = new URL('./', HERE).href;
  var UPL = ORIGIN + '/storage/v1/object/public/uploads/';
  var DEMO = (window.__KF_DEMO = { miss: [], calls: [], blocked: [] });

  /* ───────── 유틸 ───────── */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  var idn = 0;
  function hx(s) { var h = hash(s).toString(16); while (h.length < 8) h = '0' + h; return h; }
  function uid(p) { idn++; var a = hx(p + ':' + idn), b = hx(idn + '#' + p), c = hx(a + b); return a + '-' + b.slice(0, 4) + '-4' + b.slice(4, 7) + '-a' + c.slice(0, 3) + '-' + c.slice(3) + a.slice(0, 7); }
  var SALT = Date.now().toString(36);
  var NOW = Date.now(), HOUR = 36e5, DAY = 864e5, KST = 9 * HOUR;
  function iso(t) { return new Date(t).toISOString(); }
  function kmonth(t) { return new Date(t + KST).toISOString().slice(0, 7); }
  function monthStart() { var d = new Date(NOW + KST); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - KST; }
  function dayStart() { var d = new Date(NOW + KST); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - KST; }
  function r2(x) { return Math.round(x * 1000) / 1000; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  /* ───────── 실제 결과물 ───────── */
  var WORKS = DATA.works, BYID = {};
  WORKS.forEach(function (w) {
    w.poster = MEDIA + w.id + '.webp';
    w.url = w.kind === 'video' ? MEDIA + w.id + '.mp4' : w.poster;
    BYID[w.id] = w;
  });
  function mediaUrl(id) { return MEDIA + id + '.webp'; }
  var IMGS = WORKS.filter(function (w) { return w.kind === 'image'; });
  var VIDS = WORKS.filter(function (w) { return w.kind === 'video'; });
  var SHEETS = IMGS.filter(function (w) { return w.sheet; });
  var CUTS = IMGS.filter(function (w) { return !w.sheet; });

  /* 비슷한 결과 고르기: 프롬프트 낱말이 겹치는 정도 → 비율 → 아직 안 보여 준 것 */
  var KO = [['빵|베이커리|반죽|오븐', 'bakery bread dough owner'], ['러닝|러너|달리|뛰|운동화|신발', 'runners running sneakers'], ['횡단보도', 'crosswalk'], ['고양이', 'cat'],
    ['꽃', 'flower florist bouquet'], ['카페|커피|라떼', 'cafe coffee'], ['치킨', 'chicken'], ['과일|채소|귤', 'fruit vegetable'], ['강아지|애견|미용', 'grooming dog pet'],
    ['정비|자동차|차량', 'auto repair car mechanic'], ['케이크', 'cake'], ['여자|여성', 'woman'], ['남자|남성', 'man'], ['골목|거리|동네', 'alley street neighborhood'], ['사장', 'owner shop'], ['손님', 'customer counter']];
  function words(s) {
    s = String(s || '').toLowerCase();
    KO.forEach(function (k) { if (new RegExp(k[0]).test(s)) s += ' ' + k[1]; });
    var o = {}; (s.match(/[a-z가-힣]{3,}/g) || []).forEach(function (x) { if (!/^(the|and|with|from|that|this|for|not|are|same|image|photo|shot|real|korean|person|into|her|his|she)$/.test(x)) o[x.replace(/s$/, '')] = 1; });
    return o;
  }
  var DF = {};
  WORKS.forEach(function (w) { w.words = words(w.prompt); Object.keys(w.words).forEach(function (k) { DF[k] = (DF[k] || 0) + 1; }); w.shown = w.hold ? 0 : 1; });
  function overlap(q, w) { var s = 0; Object.keys(q).forEach(function (k) { if (w.words[k]) s += Math.log(1 + WORKS.length / DF[k]); }); return s; }
  function ratioOf(ar) { var p = String(ar || '').split(':'); var a = +p[0], b = +p[1]; return a > 0 && b > 0 ? a / b : null; }
  function pickBy(list, prompt, ar) {
    var q = words(prompt), n = Math.max(1, Object.keys(q).length), want = ratioOf(ar);
    return list.map(function (w) {
      var s = overlap(q, w) / Math.sqrt(n) * 10 - w.shown * 0.9;
      if (String(prompt || '').trim() && w.prompt.slice(0, 160) === String(prompt).trim().slice(0, 160)) s += 40;
      if (want) s -= Math.abs(Math.log(w.w / w.h / want)) * 1.5;
      return { w: w, s: s };
    }).sort(function (a, b) { return b.s - a.s; })[0].w;
  }
  /* AI Cast: 고른 성별·나이·직업에 가장 가까운 캐릭터 시트 */
  var JOBS_RE = [['bakery', /bak(er|ery)/], ['flower', /flor|flower/], ['cafe', /barista|cafe|coffee/], ['grooming', /groom|vet|pet/], ['fruit', /fruit|grocer|market|vegetable/], ['chicken', /chicken|cook|chef|kitchen|deliver/],
    ['gym', /train(er|ing)|gym|fitness|athlete|pilates|yoga/], ['taekwondo', /taekwondo|martial/], ['academy', /teach|academy|professor|office|lawyer|announcer|director/], ['auto', /mechanic|repair|engineer/], ['cake', /patiss|cake|dessert/],
    ['hair', /hair|beaut|makeup|nail/], ['interior', /interior|construct|carpent|builder/], ['pharmac', /pharmac|doctor|nurse|medical/], ['side-dish', /side.dish|cook/]];
  function pickSheet(prompt) {
    var t = String(prompt || ''), m = t.match(/Korean (teenage girl|teenage boy|woman|girl|man|boy)/), g = m ? (/girl|woman/.test(m[1]) ? 'F' : 'M') : null;
    var am = t.match(/(\d+) years old/), age = am ? +am[1] : null, jm = t.toLowerCase().match(/work(?:ing|s) as an? ([^.,;]+)/), jt = jm ? jm[1] : '';
    return SHEETS.map(function (w) {
      var s = -w.shown * 1.2;
      if (g) s += w.sheet.g === g ? 20 : 0;
      if (age) s -= Math.abs(w.sheet.age - age) * 0.15;
      if (jt) JOBS_RE.forEach(function (j) { if (j[1].test(jt) && w.sheet.job.indexOf(j[0]) >= 0) s += 8; });
      return { w: w, s: s };
    }).sort(function (a, b) { return b.s - a.s; })[0].w;
  }

  /* ───────── 외부 주소 → 로컬 파일 ───────── */
  var UI = {
    'folder-brand.webp': 1, 'empty-1.webp': 1, 'empty-2.webp': 1, 'empty-3.webp': 1, 'profile-pattern.svg': 1, 'camera-roll-animated.svg': 1,
    'aperture-auto.svg': 'cin_aperture-auto.svg', 'camera-auto.svg': 'cin_camera-auto.svg', 'camera-settings.svg': 'cin_camera-settings.svg',
    'color-palette-default.webp': 'cin_color-palette-default.webp', 'lens-auto.svg': 'cin_lens-auto.svg', 'lightning.webp': 'cin_lightning.webp'
  };
  var uploads = {};
  function mapUrl(u) {
    if (typeof u !== 'string' || !u || u.length > 4000 || u.charCodeAt(0) !== 104) return u;
    var m;
    if (u.indexOf(ORIGIN + '/') === 0) {
      if ((m = u.match(/\/studio-api\/aif\/([A-Za-z0-9_~.-]+\.webp)/))) return LOCAL + 'aif/' + m[1];
      if ((m = u.match(/\/storage\/v1\/object\/public\/uploads\/([a-z0-9-]+)/)) && uploads[m[1]]) return uploads[m[1]];
      return u;
    }
    if (!/^https?:\/\/[a-z0-9.-]+\.invalid(\/|$)/i.test(u)) return u;
    var inner = u; try { inner = decodeURIComponent(u); } catch (e) {}
    m = inner.match(/[?&]url=([^&]+)/);
    var seg = (m ? m[1] : inner.split(/[?#]/)[0]).split('/').pop();
    if (UI[seg]) return LOCAL + 'ui/' + (UI[seg] === 1 ? seg : UI[seg]);
    var stem = seg.replace(/\.[a-z0-9]+$/i, '').replace(/[-_](poster|thumbnail|thumb|cover|v\d+)$/i, '');
    if (/\.(mp4|webm|mov|mp3|wav)$/i.test(seg)) return VIDS[hash(stem) % VIDS.length].url;
    return CUTS[hash(stem) % CUTS.length].url;
  }
  DEMO.mapUrl = mapUrl;
  function hookProp(proto, prop) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, prop);
    if (!d || !d.set) return;
    Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, mapUrl(v)); } });
  }
  hookProp(HTMLImageElement.prototype, 'src');
  hookProp(HTMLMediaElement.prototype, 'src');
  hookProp(HTMLSourceElement.prototype, 'src');
  hookProp(HTMLVideoElement.prototype, 'poster');
  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) {
    if (typeof v === 'string' && (n === 'src' || n === 'poster') && v.charCodeAt(0) === 104) v = mapUrl(v);
    return setAttr.call(this, n, v);
  };
  /* 영상은 첫 장면(포스터)이 먼저 보이게: 앱이 포스터를 안 주는 자리만 채운다 */
  var vsrc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  Object.defineProperty(HTMLMediaElement.prototype, 'src', { configurable: true, enumerable: true, get: vsrc.get, set: function (v) {
    vsrc.set.call(this, v);
    var s = vsrc.get.call(this) || '';
    if (this.tagName === 'VIDEO' && !this.getAttribute('poster') && s.indexOf(MEDIA) === 0) setAttr.call(this, 'poster', s.split('#')[0].replace(/\.mp4$/, '.webp'));
  } });
  function dead(u) { return /^https?:\/\/[a-z0-9.-]+\.invalid(\/|$)/i.test(String(u || '')); }
  var wOpen = window.open;
  window.open = function (u) { if (dead(u)) { DEMO.blocked.push(String(u)); return null; } var a = [].slice.call(arguments); a[0] = mapUrl(u); return wOpen.apply(window, a); };
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && dead(a.href)) { e.preventDefault(); DEMO.blocked.push(a.href); } }, true);

  /* ───────── 예시 사용자(전부 지어냄) ───────── */
  var COLORS = ['#d1fe17', '#7aa2ff', '#ff9f6e', '#b58cff', '#5fd1c0', '#ff7aa8', '#f5c542', '#8fd16a'];
  var ORG_LIST = [{ team: '예시 1팀', depts: ['예시 가 파트', '예시 나 파트'] }, { team: '예시 2팀', depts: ['예시 다 파트', '예시 라 파트'] }, { team: '예시 3팀', depts: ['예시 마 파트'] }];
  var TEAMS = ORG_LIST.map(function (o) { return o.team; });
  var USERS = [['demo', 0, 0, 8.4, 30, 46, 9], ['mina.demo', 0, 0, 21.8, 30, 112, 9], ['joon.demo', 0, 1, 17.2, 30, 64, 14], ['sora.demo', 0, 1, 12, 30, 88, 2], ['haru.demo', 1, 0, 9.6, 50, 41, 6], ['yuna.demo', 1, 1, 6.3, 30, 37, 1], ['taeo.demo', 2, 0, 3.9, 30, 22, 0], ['dami.demo', 2, 0, 0, 30, 0, 0]].map(function (p, i) {
    return { id: '00000000-0000-4000-8000-' + ('000000000000' + (i + 11)).slice(-12), name: p[0], team: TEAMS[p[1]], dept: ORG_LIST[p[1]].depts[p[2]], month: p[3], cap_usd: p[4] === 30 ? null : p[4], img: p[5], vid: p[6], color: COLORS[i % COLORS.length],
      has_password: true, is_admin: false, created_at: iso(NOW - (60 - i * 3) * DAY), last_seen_at: iso(NOW - i * 5 * HOUR), gen_blocked: false, disabled: false, sources: i % 3 === 0 ? ['site', 'api'] : ['site'],
      key: i % 3 === 0 ? { id: 'key-' + i, status: 'active', prefix: 'demo', created_at: iso(NOW - 30 * DAY) } : null };
  });
  var ADMIN = { id: '00000000-0000-4000-8000-000000000002', name: 'Admin', color: '#888888', has_password: true, is_admin: true, created_at: iso(NOW - 90 * DAY), last_seen_at: iso(NOW) };
  var ME = USERS[0];
  function userById(id) { return id === ADMIN.id ? ADMIN : USERS.filter(function (u) { return u.id === id; })[0] || null; }

  /* ───────── 작업·결과물 기록 ───────── */
  var JOBS = [], ASSETS = [], PROJECTS = [], FOLDERS = [], ELEMENTS = [];
  function recipe(w) {
    var m = DATA.models[w.model], p = { aspect_ratio: w.sheet || w.w > w.h * 1.4 ? '16:9' : w.w === w.h ? '1:1' : '9:16' };
    if (w.kind === 'video') { p.duration = w.dur; }
    if (w.att.length) {
      var urls = w.att.map(mediaUrl);
      if (w.kind === 'video' && urls.length === 1) p[/last frame/.test(w.prompt.slice(0, 120)) ? 'end_image_url' : 'image_url'] = urls[0];
      else p.image_urls = urls;
    }
    return { model: m, params: p };
  }
  function mkAsset(job, w, t, i) {
    var r = recipe(w);
    return { id: uid('asset' + w.id + SALT), job_id: job.id, owner_id: job.owner_id, kind: w.kind, section: job.section, endpoint: r.model.endpoint, family: r.model.family, workflow: r.model.workflow, model_label: r.model.label,
      prompt: w.prompt, params: r.params, remote_url: w.url, remote_expires_at: null, drive_file_id: null, drive_url: null, width: w.w, height: w.h, mime: w.kind === 'video' ? 'video/mp4' : 'image/webp',
      cost_usd: r2(job.cost_usd / Math.max(1, job.n || 1)), favorite: false, project_id: job.project_id || null, folder_id: job.folder_id || null, created_at: iso(t + (i || 0)), deleted_at: null, mock: false };
  }
  function mkProject(owner, name, desc, t) { var p = { id: uid('p' + name), owner_id: owner.id, name: name, brief: '', settings: { description: desc }, created_at: iso(t), updated_at: iso(t + 3 * HOUR), stats: null }; PROJECTS.push(p); return p; }
  function mkFolder(owner, name, project, t) { var f = { id: uid('f' + name), owner_id: owner.id, name: name, project_id: project ? project.id : null, created_at: iso(t), updated_at: iso(t) }; FOLDERS.push(f); return f; }
  function mkElement(kind, name, desc, ids, project, soul) {
    ELEMENTS.push({ id: uid('e' + name), owner_id: ME.id, kind: kind, name: name, description: desc, project_id: project ? project.id : null,
      images: ids.map(function (id, i) { var w = BYID[id] || { w: 405, h: 720 }; return { path: 'el/' + name + '/' + i + '.webp', url: mediaUrl(id), w: w.w, h: w.h }; }),
      soul_ref: soul ? { id: uid('s' + name), status: 'completed', model_version: 'soul-2' } : null, created_at: iso(NOW - 15 * DAY), updated_at: iso(NOW - (2 + ELEMENTS.length) * DAY) });
  }
  var CAST_IDS = [];
  (function seed() {
    var at = {}; WORKS.forEach(function (w) { at[w.project] = Math.min(at[w.project] || Infinity, w.at); });
    var P = { bakery: mkProject(ME, '빵집 사장님 브이로그', '1인 빵집 사장님 셀프캠 — 같은 인물·같은 가게 유지', at.bakery * 1000 - HOUR), run: mkProject(ME, '로컬러너스', '동네 러닝 캠페인 컷', at.run * 1000 - HOUR), persona: mkProject(ME, '사장님 페르소나', '업종별 사장님 캐릭터 시트와 가게 컷', at.persona * 1000 - HOUR) };
    var F = { cuts: mkFolder(ME, '사장님 가게 컷', P.persona, at.persona * 1000), sheets: mkFolder(ME, '캐릭터 시트', P.persona, at.persona * 1000), pv: mkFolder(ME, '프리비즈에서 만든 컷', P.bakery, at.bakery * 1000), fav: mkFolder(ME, '합격 컷', null, at.run * 1000) };
    WORKS.filter(function (w) { return !w.hold; }).forEach(function (w) {
      var r = recipe(w), t = w.at * 1000, folder = w.project === 'persona' ? (w.sheet ? F.sheets : F.cuts) : w.att.length === 2 ? F.pv : w.fav ? F.fav : null;
      var j = { id: uid('job' + w.id), owner_id: ME.id, status: 'completed', section: r.model.section, endpoint: r.model.endpoint, family: r.model.family, workflow: r.model.workflow, model_label: r.model.label, output_kind: w.kind,
        input: Object.assign({ prompt: w.prompt }, r.params), project_id: P[w.project].id, folder_id: folder ? folder.id : null, cost_usd: priceOf(r.model.endpoint, r.params), created_at: iso(t - 40000), submitted_at: iso(t - 38000), finished_at: iso(t), completed_at: iso(t), error: null, mock: false, via: 'site', n: 1 };
      JOBS.push(j);
      var a = mkAsset(j, w, t); a.id = uid('asset' + w.id); a.favorite = w.fav; ASSETS.push(a);
      if (w.sheet) CAST_IDS.push(j.id);
    });
    mkElement('character', 'bakery_owner', '빵집 사장님 — 남색 모자, 크림 니트, 갈색 앞치마', ['4a2cf12d'], P.bakery, true);
    mkElement('character', 'fruit_owner', '과일가게 사장님', ['47fa90b3'], P.persona, true);
    mkElement('character', 'chicken_owner', '치킨집 사장님', ['ee31cce1'], P.persona, true);
    mkElement('character', 'cafe_owner', '카페 사장님', ['f4d17a6b'], P.persona, true);
    mkElement('location', 'bakery_shop', '빵집 매장 전경', ['efd1bd9b'], P.bakery, false);
    mkElement('location', 'crosswalk', '햇빛 드는 횡단보도', ['c3ad152f'], P.run, false);
  })();

  /* ───────── 생성 작업 진행(대기 → 진행 → 완료) ───────── */
  var LIVE = {};
  function isCast(j) { return j.family === 'ai-influencer' || /An everyday-looking Korean/.test((j.input && (j.input.prompt || j.input.brief)) || ''); }
  function advance(j) {
    var L = LIVE[j.id];
    if (!L || /completed|canceled|failed/.test(j.status)) return;
    if (Date.now() - L.t0 < L.dur) { j.status = 'in_progress'; j.submitted_at = j.submitted_at || iso(L.t0 + 200); return; }
    j.status = 'completed'; j.finished_at = j.completed_at = iso(Date.now());
    var inp = j.input || {}, n = Math.max(1, Math.min(4, Number(inp.batch_size) || Number(inp.num_images) || 1)), text = inp.prompt || inp.brief || '';
    j.n = n;
    for (var i = 0; i < n; i++) {
      var w = isCast(j) ? pickSheet(text) : pickBy(j.output_kind === 'video' ? VIDS : CUTS, text, inp.aspect_ratio);
      w.shown += 2;
      var a = mkAsset(j, w, Date.now(), i); ASSETS.push(a); L.assets.push(a.id);
    }
    L.doneAt = Date.now();
  }

  /* 금액은 화면을 채우기 위한 예시 단가다(실제 청구액 아님) */
  function priceOf(endpoint, input, videoSeconds) {
    input = input || {};
    var e = String(endpoint || ''), q = String(input.resolution || input.video_quality || input.quality || '').toLowerCase();
    var video = /video|genjutsu|cinema-studio|motion|kling-3|wan|seedance|hailuo|minimax|pixverse|ltx|happy-horse/.test(e);
    if (!video) return r2((/soul/.test(e) ? 0.04 : /seedream/.test(e) ? 0.03 : /marketing-studio|gpt/.test(e) ? 0.05 : 0.04) * (/4k|ultra/.test(q) ? 2 : 1) * Math.max(1, Number(input.batch_size) || 1));
    return r2(0.1 * (Number(String(input.duration || '').replace(/[^0-9.]/g, '')) || Number(videoSeconds) || 5) * (/4k/.test(q) ? 2.6 : /1080/.test(q) ? 1.6 : 1));
  }
  function createJob(b, me) {
    var t0 = Date.now(), input = clone(b.input || {}), kind = b.output_kind === 'video' || b.output_kind === 'audio' ? 'video' : 'image';
    var j = { id: uid('job' + SALT), owner_id: me === ADMIN ? ME.id : me.id, status: 'pending', section: b.section || kind, endpoint: b.endpoint, family: b.family, workflow: b.workflow, model_label: b.model_label || b.family, output_kind: kind, input: input,
      project_id: b.project_id || null, folder_id: b.folder_id || null, est_usd: priceOf(b.endpoint, input, b.video_seconds), cost_usd: priceOf(b.endpoint, input, b.video_seconds), created_at: iso(t0), submitted_at: null, finished_at: null, completed_at: null, error: null, mock: false, queue_pos: null, via: 'site' };
    JOBS.push(j);
    LIVE[j.id] = { t0: t0, dur: (kind === 'video' ? 5200 : 3200) + Math.floor(Math.random() * 900), assets: [] };
    /* 새 AI Cast 화면에는 결과 목록이 없어서, 만들기를 누르면 같은 AI Cast 의 기록 화면으로 옮겨 준다 */
    if (/^#\/cast\b/.test(location.hash)) setTimeout(function () { if (/^#\/cast\b/.test(location.hash)) location.hash = '#/ai-influencer'; }, 700);
    return j;
  }

  function done(j) { return j.status === 'completed'; }
  function sum(list, f) { return list.reduce(function (s, x) { return s + (Number(f(x)) || 0); }, 0); }
  function byNew(a, b) { return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0; }
  function publicUser(u) { return { id: u.id, name: u.name, color: u.color, has_password: !!u.has_password, is_admin: !!u.is_admin, created_at: u.created_at, last_seen_at: u.last_seen_at }; }
  function meStats(u) {
    var ok = JOBS.filter(function (j) { return done(j) && (j.owner_id === u.id || u === ADMIN); }), ms = monthStart(), ds = dayStart(), usd = function (j) { return j.cost_usd; };
    var month = ok.filter(function (j) { return Date.parse(j.created_at) >= ms; }), by = {}, mon = {};
    ok.forEach(function (j) { var k = j.model_label; by[k] = by[k] || { model_label: k, usd: 0, jobs: 0 }; by[k].usd = r2(by[k].usd + j.cost_usd); by[k].jobs++; k = kmonth(Date.parse(j.created_at)); mon[k] = mon[k] || { month: k, usd: 0, jobs: 0 }; mon[k].usd = r2(mon[k].usd + j.cost_usd); mon[k].jobs++; });
    var mine = ASSETS.filter(function (a) { return !a.deleted_at; });
    return { user: publicUser(u), counts: { images: mine.filter(function (a) { return a.kind === 'image'; }).length, videos: mine.filter(function (a) { return a.kind === 'video'; }).length, projects: PROJECTS.length, favorites: mine.filter(function (a) { return a.favorite; }).length, elements: ELEMENTS.length },
      day_usd: r2(sum(ok.filter(function (j) { return Date.parse(j.created_at) >= ds; }), usd)), month_usd: r2(sum(month, usd)), total_usd: r2(sum(ok, usd)), jobs_month: month.length, jobs_total: ok.length,
      by_model: Object.keys(by).map(function (k) { return by[k]; }), monthly: Object.keys(mon).sort().map(function (k) { return mon[k]; }) };
  }
  var CONFIG = { mode: 'auto', paused: false, team_monthly_cap_usd: 300, user_daily_cap_usd: 30, fx_krw: 1400, fx_source: '예시 환율', fx_date: '', max_concurrent: 4, archive_enabled: true, drive_folder_url: '',
    notice: '체험판이에요. 생성을 누르면 미리 만들어 둔 실제 결과와 그때 쓴 프롬프트가 나와요. 금액·사용자는 예시예요.' };
  var MODELS_USED = [['Seedream 5.0 Lite', 148, 6.2], ['GPT Image 2.5', 96, 9.4], ['Seedance 2.5', 27, 31.5], ['Kling 4.0', 14, 18.9], ['Soul 2.0', 125, 13.2]].map(function (m) { return { model_label: m[0], jobs: m[1], usd: m[2] }; });
  function teamMonth() { return r2(sum(USERS, function (u) { return u.month; })); }
  function queue() { var r = JOBS.filter(function (j) { return /pending|in_progress/.test(j.status); }).length; return { running: r, waiting: 0 }; }
  function publicConfig(me) {
    var s = me ? meStats(me) : null;
    return { mode: 'live', has_key: true, paused: CONFIG.paused, notice: CONFIG.notice, fx_krw: CONFIG.fx_krw, fx_source: CONFIG.fx_source, fx_date: CONFIG.fx_date, user_daily_cap_usd: CONFIG.user_daily_cap_usd, team_monthly_cap_usd: CONFIG.team_monthly_cap_usd, team_month_usd: teamMonth(),
      max_concurrent: CONFIG.max_concurrent, archive_enabled: true, drive_folder_url: '', storage: 's3', element_cap_bytes: 1073741824, queue: queue(), server_time: iso(Date.now()), me: s ? { day_usd: s.day_usd, month_usd: s.month_usd } : null };
  }
  function owners() {
    var a = ASSETS.filter(function (x) { return !x.deleted_at; }), i = a.filter(function (x) { return x.kind === 'image'; }).length;
    return [{ owner_id: ME.id, name: ME.name, color: ME.color, assets: a.length, images: i, videos: a.length - i, projects: PROJECTS.length, last_at: a.length ? a.slice().sort(byNew)[0].created_at : null }];
  }
  function cover(a) { return a ? (a.kind === 'video' ? a.remote_url.replace(/\.mp4$/, '.webp') : a.remote_url) : null; }
  function projectOut(p) {
    var a = ASSETS.filter(function (x) { return x.project_id === p.id && !x.deleted_at; }).sort(byNew), c = a.filter(function (x) { return x.kind === 'image'; })[0] || a[0], o = clone(p);
    o.stats = { assets: a.length, folders: FOLDERS.filter(function (f) { return f.project_id === p.id; }).length, cover_url: cover(c), cover_kind: c ? 'image' : null, cover_drive: null };
    o.owner_name = ME.name; return o;
  }
  function folderOut(f) {
    var a = ASSETS.filter(function (x) { return x.folder_id === f.id && !x.deleted_at; }).sort(byNew), p = PROJECTS.filter(function (x) { return x.id === f.project_id; })[0], o = clone(f);
    o.count = a.length; o.cover = a[0] ? clone(a[0]) : null; o.project_name = p ? p.name : null; return o;
  }

  /* ───────── 관리자 화면 데이터(전부 예시) ───────── */
  var DEFAULTS = { personal_cap: 30 }, ALLOW = { active: true, slack_configured: true };
  function peopleRows() {
    return USERS.map(function (u) {
      return { id: u.id, name: u.name, color: u.color, team: u.team, dept: u.dept, source: u.sources[0], sources: u.sources, gen_blocked: !!u.gen_blocked, disabled: !!u.disabled, cap: u.cap_usd != null ? u.cap_usd : DEFAULTS.personal_cap, cap_custom: u.cap_usd != null, cap_usd: u.cap_usd,
        month_usd: u.month, total_usd: r2(u.month * 3.1), img_month: u.img, vid_month: u.vid, img_total: u.img * 3, vid_total: u.vid * 3, jobs_month: u.img + u.vid, failed_month: u.vid ? 1 : 0, last_at: u.month ? u.last_seen_at : null, last_seen_at: u.last_seen_at, created_at: u.created_at, slack_user_id: null,
        keys: u.key && u.key.status === 'active' ? 1 : 0, key: u.key ? { id: u.key.id, status: u.key.status, prefix: 'demo', masked: 'demo••••', cap: u.cap_usd || DEFAULTS.personal_cap, allow_video: true, source: 'site', uses: u.img, last_used_at: u.last_seen_at, created_at: u.key.created_at } : null };
    });
  }
  function overview() {
    return { config: clone(CONFIG), mode: 'live', key: { source: 'db', masked: 'demo••••' }, gen_blocked: USERS.filter(function (u) { return u.gen_blocked; }).map(function (u) { return u.id; }), disabled_users: USERS.filter(function (u) { return u.disabled; }).map(function (u) { return u.id; }),
      has_password: USERS.map(function (u) { return u.id; }), fx_at: NOW, team_month_usd: teamMonth(), queue: queue(), storage: { driver: 's3', used_bytes: 268435456, cap_bytes: 1073741824 }, archive: { token: 'demo', pending: 0, done: 410, failed: 0, last_done_at: iso(NOW - HOUR), bytes: 1610612736, sized: 410 },
      function_url: 'https://demo.invalid/functions/v1/studio-api', models: clone(MODELS_USED),
      report: USERS.map(function (u) { return { owner_id: u.id, name: u.name, color: u.color, month_usd: u.month, prev_usd: r2(u.month * 0.8), total_usd: r2(u.month * 3.1), jobs_month: u.img + u.vid, jobs_total: (u.img + u.vid) * 3, failed_month: u.vid ? 1 : 0, failed_total: u.vid ? 2 : 0, last_at: u.month ? u.last_seen_at : null }; }) };
  }
  var INBOX = [
    { id: 3, at: iso(NOW - HOUR), kind: 'inquiry', status: 'new', user_id: USERS[2].id, name: USERS[2].name, text: '예시 문의: 영상 길이를 10초로 만들 수 있나요?', meta: {}, slack_user_id: null },
    { id: 2, at: iso(NOW - 20 * HOUR), kind: 'cap_request', status: 'read', user_id: USERS[1].id, name: USERS[1].name, text: '예시 요청: 이번 달 한도를 $10 늘려 주세요.', meta: { want: 10 }, slack_user_id: null },
    { id: 1, at: iso(NOW - 60 * HOUR), kind: 'new_user', status: 'done', user_id: USERS[6].id, name: USERS[6].name, text: '새로 들어왔어요 (예시)', meta: {}, slack_user_id: null }
  ];
  function logs() {
    return JOBS.slice().sort(byNew).slice(0, 60).map(function (j, i) {
      var u = USERS[i % 7]; return { at: LIVE[j.id] ? j.created_at : iso(NOW - (i + 1) * 47 * 60000), type: 'generate', via: 'site', user_id: u.id, name: u.name, color: u.color, model: j.model_label, kind: j.output_kind, status: j.status, usd: j.cost_usd, error: null, mock: false, detail: {} };
    });
  }
  var PROVIDERS = { active: 'higgsfield', hf_enabled: true, list: [{ id: 'kie-demo', name: 'Kie.ai', kind: 'Kie.ai', url: 'https://api.invalid/kie', enabled: true, key_mask: 'demo••••' }, { id: 'example-demo', name: 'Example', kind: 'Example', url: 'https://api.invalid', enabled: true, key_mask: 'demo••••' }] };
  function bal(id, name, b, base, spent) { return { id: id, key_id: id, name: name, kind: name, enabled: true, ok: true, balance: b, base: base, source: 'api', read_at: iso(NOW - 3 * 60000), mask: 'demo••••', rest: null, spent_month: spent }; }
  var BAL = [bal('higgsfield', 'Higgsfield', 120, 200, 48.6), bal('kie-demo', 'Kie.ai', 37.5, 100, 30.6), bal('example-demo', 'Example', 25, 50, 0)];
  var STORAGES = { list: [], primary: 'gdrive' };
  var NOTIFY = { admins: [{ id: 'demo-admin', name: '예시 관리자' }], slack: { inquiry: true, cap_request: true, new_user: false, key_issue: false, stop: false } };
  var COPY = DATA.copy.map(function (c) { return { key: c[0], label: c[1], default: c[2], value: c[2] }; });
  var OFF = {}, PIN = {};
  function assign() {
    return DATA.catalog.models.filter(function (m) { return !m.parent && (m.section === 'image' || m.section === 'video') && !m.hidden; }).map(function (m, i) {
      var u = m.section === 'image' ? 0.04 : 0.1, o = [{ id: 'higgsfield', name: 'Higgsfield', on: true, usd: u }]; if (m.provider === 'kie' || i % 3 === 0) o.unshift({ id: 'kie', name: 'Kie.ai', on: true, usd: r2(u * 0.8) });
      return { id: m.id, title: m.title, section: m.section, kind: m.section, on: !OFF[m.id], pin: PIN[m.id] || null, auto: o[0].id, opts: o };
    });
  }
  function system() {
    var at = iso(NOW - 9 * 60000);
    function svc(id, name, role, detail) { return { id: id, group: 'service', label: name + ' (' + role + ')', name: name, role: role, status: 'ok', checked_at: at, detail: detail }; }
    return { v: DATA.catalog.v, at: iso(Date.now()), alert: { usd: 5 },
      apis: BAL.map(function (b) { return { id: b.id, group: 'provider', label: b.name + ' API (예시)', name: b.name + ' API', role: 'image · video generation', kind: b.kind, enabled: b.enabled, ok: true, status: 'ok', key_mask: 'demo••••', balance_usd: b.balance, balance_base_usd: b.base, balance_source: 'api', balance_read_at: b.read_at, spent_month_usd: b.spent_month, usage: { source: 'jobs', month_usd: b.spent_month }, below_alert: false }; })
        .concat([svc('slack', 'Slack API', 'admin alerts · bot', '예시'), svc('kie-docs', 'Model price table', 'model list · prices · daily', '예시'), svc('hf-docs', 'Higgsfield docs', 'model list · options · daily', '예시')]),
      storage: [{ id: 'db', label: 'Example database', name: 'example-db', kind: 'Database', role: 'all tables', status: 'ok', rows: 1000, detail: '예시', tables: {} }, { id: 'files:archive', label: 'Example files/archive', name: 'example-files', prefix: 'archive', kind: 'Storage', role: 'created results', status: 'ok', bytes: 1610612736, objects: 410 }, { id: 'runner', label: 'Example server', name: 'example-server', kind: 'Server', role: 'server · scheduler', status: 'ok', detail: '예시' }],
      health: { version: 'demo', env: 'demo', pod: 'example', started_at: iso(NOW - 10 * HOUR), store: { ok: true, backend: 'demo', rows: 1000 }, jobs: [['kf-tick', '* * * * *'], ['kf-balances', '*/5 * * * *'], ['kf-discover', '0 2 * * *'], ['kf-usage', '15 * * * *'], ['kf-archive', '*/10 * * * *']].map(function (j, i) { return { name: j[0], cron: j[1], on: true, last_at: iso(NOW - (i + 1) * 4 * 60000), last_result: '예시', ok: true }; }),
        errors: { since: iso(NOW - 10 * HOUR), count: 0, last_at: null, recent: [] }, ranking: { last_ok_at: null, tried_at: null, last_error: null, unmatched: 0 }, catalog: { at: at, state: 'ok', added: 0, pending: 0, errors: 0 }, usage: { at: at, ok: true }, models: { rows: DATA.catalog.models.length, listed: DATA.catalog.models.length, hidden: 0, ranked: 0, makers: DATA.catalog.makers.length } } };
  }
  /* 프리셋 카드: 이름은 그 자리에 보이는 실제 결과물 이름으로 */
  var RESTYLE = [['0fabe80f', '골목 고양이'], ['d635cb6b', '어안 러닝화'], ['6901d034', '1인칭 골목 러닝'], ['8f61f04e', '반죽 빚기'], ['f3602b77', '빵 진열'], ['36e6ef2a', '계산대 손님 줄'], ['d7979cd6', '달걀물 바르기'], ['b53501f7', '매장 고정 카메라'], ['eaec7462', '운동화 끈 묶기']].map(function (x, i) { var v = BYID[x[0]]; return { id: 'rs-' + (i + 1), name: x[1], thumbnail_url: v.poster, video_url: v.url }; });
  var MKT = [['946cc3b7', '계산대 셀프캠', '셀프캠'], ['183fd2e5', '롤케이크 진열', '제품'], ['b290fe51', '식빵 썰기', '제품'], ['e1536177', '크림 짜기', '셀프캠'], ['fe2c2c43', '카페 사장님', '가게 컷'], ['40aff644', '치킨집 사장님', '가게 컷'], ['9df8e05f', '꽃집 사장님', '가게 컷'], ['ac2c200a', '애견 미용실', '가게 컷'], ['ff01a585', '횡단보도 러닝', '러닝'], ['b5eb8c16', '러닝 단체컷', '러닝']].map(function (x, i) { return { id: 'mk-' + (i + 1), name: x[1], group: x[2], preview_url: BYID[x[0]].url }; });
  var PREFS = {};
  /* ───────── 라우터 ───────── */
  function J(status, body) { return [status, body]; }
  function bad(msg, st) { return J(st || 400, { error: msg }); }
  function currentUser(h) { var id = h['x-user-id']; return id ? userById(id) : null; }
  function filterAssets(q, me) {
    var owner = q.owner || (me && me.id); if (owner === ADMIN.id) owner = ME.id;
    var list = ASSETS.filter(function (a) {
      if (q.trash === '1' || q.trash === 'true' ? !a.deleted_at : a.deleted_at) return false;
      if (owner && a.owner_id !== owner) return false;
      if (q.kind && a.kind !== q.kind) return false;
      if (q.section && a.section !== q.section) return false;
      if (q.project && a.project_id !== q.project) return false;
      if (q.folder && a.folder_id !== q.folder) return false;
      if (q.fav === '1' && !a.favorite) return false;
      if (q.q && (a.prompt || '').toLowerCase().indexOf(String(q.q).toLowerCase()) < 0) return false;
      if (q.before && !(a.created_at < q.before)) return false;
      return true;
    }).sort(byNew);
    return list.slice(0, Math.min(200, Number(q.limit) || 60)).map(clone);
  }
  function studio(method, path, q, b, h) {
    var me = currentUser(h), m;
    if (path === '/config') return J(200, publicConfig(me));
    if (path === '/users') return J(200, { users: USERS.map(publicUser).concat([publicUser(ADMIN)]) });
    if (path === '/login') {
      var name = String(b.name || '').toLowerCase();
      var u = name === 'admin' ? ADMIN : USERS.filter(function (x) { return x.name === name; })[0] || ME;
      u.last_seen_at = iso(Date.now());
      return J(200, { user: publicUser(u), token: 'demo', admin_token: u.is_admin ? 'demo-admin' : null, prefs: PREFS[u.id] || {} });
    }
    if (!me && !h['x-admin-token'] && path !== '/teams') return bad('다시 로그인해 주세요', 401);
    if (path === '/me/prefs') { if (method === 'POST') { PREFS[me.id] = b.prefs || {}; return J(200, { ok: true }); } return J(200, { prefs: PREFS[me.id] || {} }); }
    if (path === '/me/password') { me.has_password = true; return J(200, { ok: true, token: 'demo' }); }
    if (path === '/me') return J(200, meStats(me));
    if (path === '/teams') { if (method === 'POST' && b.name) TEAMS.push(b.name); return J(200, { team: { name: b.name }, teams: clone(TEAMS) }); }
    if (path === '/estimate') { var est = priceOf(b.endpoint, b.input, b.video_seconds); return J(200, { usd: est, credits: r2(est * 16), provider: 'higgsfield', why: '예시 견적' }); }
    if (path === '/jobs' && method === 'POST') {
      if (CONFIG.paused) return bad('관리자가 생성을 잠시 멈춰 두었어요', 403);
      return J(200, { job: clone(createJob(b, me)) });
    }
    if (path === '/jobs') {
      var owner = q.owner || me.id; if (owner === ADMIN.id) owner = ME.id;
      if (q.active === '1') {
        var now = Date.now(), newAssets = [];
        var list = JOBS.filter(function (j) {
          if (j.owner_id !== owner || j.dismissed) return false;
          if (q.section && j.section !== q.section) return false;
          if (q.project && j.project_id !== q.project) return false;
          var L = LIVE[j.id];
          if (/pending|submitting|queued|in_progress|waiting/.test(j.status)) return true;
          if (L && L.doneAt && now - L.doneAt < 90000) { L.assets.forEach(function (id) { var a = ASSETS.filter(function (x) { return x.id === id; })[0]; if (a && !a.deleted_at) newAssets.push(clone(a)); }); return true; }
          if (L && /failed|nsfw|canceled/.test(j.status)) return true;
          return false;
        });
        return J(200, { jobs: list.map(clone), assets: newAssets });
      }
      var all = JOBS.filter(function (j) { return j.owner_id === owner && (!q.before || j.created_at < q.before); }).sort(byNew);
      all = all.filter(function (j) { return !q.section || j.section === q.section; }).slice(0, Number(q.limit) || 100); return J(200, { jobs: all.map(clone), assets: ASSETS.filter(function (a) { return !a.deleted_at && all.some(function (j) { return j.id === a.job_id; }); }).map(clone) });
    }
    if ((m = path.match(/^\/jobs\/([^/]+)\/(cancel|dismiss|retry)$/))) {
      var j = JOBS.filter(function (x) { return x.id === m[1]; })[0];
      if (!j) return bad('작업을 찾지 못했어요', 404);
      if (m[2] === 'cancel') { j.status = 'canceled'; j.cost_usd = 0; }
      if (m[2] === 'dismiss') j.dismissed = true;
      if (m[2] === 'retry') { var nj = createJob({ section: j.section, endpoint: j.endpoint, family: j.family, workflow: j.workflow, model_label: j.model_label, output_kind: j.output_kind, input: j.input, project_id: j.project_id, folder_id: j.folder_id }, me); j.dismissed = true; return J(200, { job: clone(nj) }); }
      return J(200, { ok: true, job: clone(j) });
    }
    if (path === '/assets') return J(200, { assets: filterAssets(q, me) });
    if ((m = path.match(/^\/assets\/([^/]+)(?:\/(trash|restore))?$/))) {
      var a = ASSETS.filter(function (x) { return x.id === m[1]; })[0];
      if (!a) return bad('결과물을 찾지 못했어요', 404);
      if (m[2] === 'trash') a.deleted_at = iso(Date.now());
      else if (m[2] === 'restore') a.deleted_at = null;
      else ['favorite', 'project_id', 'folder_id', 'prompt'].forEach(function (k) { if (k in b) a[k] = b[k]; });
      return J(200, { ok: true, asset: clone(a) });
    }
    if (path === '/owners') return J(200, { owners: owners() });
    if (path === '/projects' && method === 'POST') { var np = mkProject(me, b.name || 'Untitled', '', Date.now()); return J(200, { project: projectOut(np) }); }
    if (path === '/projects') {
      var po = q.owner || me.id; if (po === ADMIN.id) po = ME.id;
      return J(200, { projects: PROJECTS.filter(function (p) { return !p.deleted && (po ? p.owner_id === po : true); }).map(projectOut).sort(function (x, y) { return x.updated_at < y.updated_at ? 1 : -1; }) });
    }
    if ((m = path.match(/^\/projects\/([^/]+)$/))) {
      var p = PROJECTS.filter(function (x) { return x.id === m[1]; })[0];
      if (!p) return bad('프로젝트를 찾지 못했어요', 404);
      if (method === 'DELETE') { p.deleted = true; PROJECTS.splice(PROJECTS.indexOf(p), 1); return J(200, { ok: true }); }
      if (method === 'PATCH') { ['name', 'brief'].forEach(function (k) { if (k in b) p[k] = b[k]; }); if (b.settings) p.settings = Object.assign({}, p.settings, b.settings); p.updated_at = iso(Date.now()); }
      return J(200, { project: projectOut(p), folders: FOLDERS.filter(function (f) { return f.project_id === p.id; }).map(folderOut) });
    }
    if (path === '/folders' && method === 'POST') { var nf = mkFolder(me, b.name || '새 폴더', b.project_id ? { id: b.project_id } : null, Date.now()); return J(200, { folder: folderOut(nf) }); }
    if (path === '/folders') return J(200, { folders: FOLDERS.filter(function (f) { return f.owner_id === ME.id; }).map(folderOut) });
    if ((m = path.match(/^\/folders\/([^/]+)$/))) {
      var f = FOLDERS.filter(function (x) { return x.id === m[1]; })[0];
      if (!f) return bad('폴더를 찾지 못했어요', 404);
      if (method === 'DELETE') { FOLDERS.splice(FOLDERS.indexOf(f), 1); ASSETS.forEach(function (x) { if (x.folder_id === f.id) x.folder_id = null; }); return J(200, { ok: true }); }
      if ('name' in b) f.name = b.name;
      return J(200, { folder: folderOut(f) });
    }
    if (path === '/elements' && method === 'POST') {
      var ne = { id: uid('el'), owner_id: me.id, kind: b.kind || 'character', name: b.name || 'element', description: b.description || '', project_id: b.project_id || null, images: [], soul_ref: null, created_at: iso(Date.now()), updated_at: iso(Date.now()) };
      ELEMENTS.push(ne); return J(200, { element: clone(ne) });
    }
    if (path === '/elements') {
      return J(200, { elements: ELEMENTS.filter(function (e) { return q.project ? e.project_id === q.project : q.owner ? e.owner_id === q.owner : true; }).map(clone) });
    }
    if ((m = path.match(/^\/elements\/([^/]+)(?:\/(images|images\/remove|soul|soul\/refresh))?$/))) {
      var el = ELEMENTS.filter(function (x) { return x.id === m[1]; })[0];
      if (!el) return bad('엘리먼트를 찾지 못했어요', 404);
      if (method === 'DELETE') { ELEMENTS.splice(ELEMENTS.indexOf(el), 1); return J(200, { ok: true }); }
      if (m[2] === 'images') { el.images.push({ path: 'el/' + el.id + '/' + el.images.length + '.jpg', url: b.__blobUrl, w: Number(q.w) || 1024, h: Number(q.h) || 1024 }); }
      else if (m[2] === 'images/remove') el.images = el.images.filter(function (x) { return x.path !== b.path; });
      else if (m[2] === 'soul') el.soul_ref = { id: uid('soul'), status: 'completed', model_version: b.model_version || 'soul-2' };
      else if (m[2] === 'soul/refresh') { if (el.soul_ref) el.soul_ref.status = 'completed'; }
      else ['name', 'kind', 'description', 'project_id'].forEach(function (k) { if (k in b) el[k] = b[k]; });
      el.updated_at = iso(Date.now());
      return J(200, { element: clone(el) });
    }
    if (path === '/uploads/sign') { var id = uid('up'); return J(200, { upload_url: ORIGIN + '/storage/v1/object/upload/' + id, upload_headers: { 'Content-Type': b.content_type || 'application/octet-stream' }, public_url: UPL  + id }); }
    if (path === '/uploads/relay') { var rid = uid('up'); uploads[rid] = b.__blobUrl; return J(200, { public_url: UPL  + rid }); }
    if (path === '/presets/restyle') return J(200, { items: clone(RESTYLE) });
    if (path === '/presets/marketing') return J(200, { items: clone(MKT) });
    /* 관리자 */
    if (path === '/admin/state') return J(200, { pin_set: true });
    if (path === '/admin/setup' || path === '/admin/login') return J(200, { token: 'demo-admin', admin_token: 'demo-admin' });
    if (path.indexOf('/admin/') === 0 && !h['x-admin-token']) return bad('Admin session expired', 401);
    if (path === '/admin/overview') return J(200, overview());
    if (path === '/admin/config') { Object.keys(b).forEach(function (k) { CONFIG[k] = b[k]; }); return J(200, { config: clone(CONFIG) }); }
    if (path === '/admin/key') return J(200, { ok: true, test: { usd: 0.0625, credits: 1 } });
    if (path === '/admin/key/clear') return J(200, { ok: true });
    if (path === '/admin/archive-token') return J(200, { token: 'demo' });
    if (path === '/admin/pin') return J(200, { ok: true });
    if ((m = path.match(/^\/admin\/users\/([^/]+)$/))) return adminUser(m[1], b);
    return null;
  }
  function adminUser(id, b) {
    var u = USERS.filter(function (x) { return x.id === id; })[0];
    if (!u) return bad('사람을 찾지 못했어요', 404);
    if (b.delete) { USERS.splice(USERS.indexOf(u), 1); return J(200, { ok: true }); }
    if ('cap_usd' in b) u.cap_usd = b.cap_usd === null || b.cap_usd === '' ? null : Number(b.cap_usd);
    if ('gen_blocked' in b) u.gen_blocked = !!b.gen_blocked;
    if ('name' in b) u.name = b.name;
    if ('password' in b) u.has_password = !!b.password;
    if ('disabled' in b) u.disabled = !!b.disabled;
    return J(200, { ok: true, user: publicUser(u) });
  }
  function keyFile(u) {
    var key = 'demo••••••••';
    u.key = { id: uid('k'), status: 'active', prefix: 'demo', created_at: iso(Date.now()) };
    if (u.sources.indexOf('api') < 0) u.sources = u.sources.concat(['api']);
    return { user: publicUser(u), key: key, filename: 'KarrotField_' + u.name + '.docx', docx_b64: '', prompt: '체험판 예시 — 실제 키가 아니에요.' };
  }
  function gateway(method, path, q, b) {
    var m;
    if (path === '/admin/people' && method === 'POST') {
      var u = { id: uid('u' + b.name), name: String(b.name || 'new').toLowerCase(), color: pick(COLORS), has_password: false, is_admin: false, created_at: iso(Date.now()), last_seen_at: null, team: TEAMS[0], cap_usd: null, gen_blocked: false, disabled: false, sources: [b.source || 'site'], key: null };
      USERS.push(u);
      return J(200, b.source === 'api' ? keyFile(u) : { user: publicUser(u) });
    }
    if (path === '/admin/people') return J(200, { people: peopleRows(), default_cap_usd: DEFAULTS.personal_cap, slack_configured: true, version: 'demo' });
    if ((m = path.match(/^\/admin\/people\/([^/]+)\/key$/))) { var pu = USERS.filter(function (x) { return x.id === m[1]; })[0]; return pu ? J(200, keyFile(pu)) : bad('사람을 찾지 못했어요', 404); }
    if ((m = path.match(/^\/admin\/keys\/([^/]+)$/))) { USERS.forEach(function (x) { if (x.key && x.key.id === m[1] && b.revoke) x.key.status = 'revoked'; }); return J(200, { ok: true }); }
    if ((m = path.match(/^\/admin\/users\/([^/]+)$/))) return adminUser(m[1], b);
    if (path === '/admin/inbox') { var unread = INBOX.filter(function (x) { return x.status === 'new'; }).length; return J(200, { items: clone(INBOX).slice(0, Number(q.limit) || 50), unread: unread }); }
    if (path === '/admin/inbox/read-all') { INBOX.forEach(function (x) { if (x.status === 'new') x.status = 'read'; }); return J(200, { ok: true }); }
    if ((m = path.match(/^\/admin\/inbox\/([^/]+)$/))) {
      var it = INBOX.filter(function (x) { return x.id === m[1]; })[0];
      if (it) { if (b.op === 'read') it.status = it.status === 'new' ? 'read' : it.status; else if (b.op === 'reply' || b.reply) { it.status = 'answered'; it.reply = b.reply || b.text; it.replied_by = 'admin'; } else if (b.op === 'done' || b.op === 'grant' || b.op === 'deny') it.status = b.op === 'done' ? 'done' : 'answered'; }
      return J(200, { ok: true, item: clone(it) });
    }
    if (path === '/admin/logs') return J(200, { logs: logs().slice(0, Number(q.limit) || 200) });
    if (path === '/admin/defaults') { if (method === 'POST') DEFAULTS.personal_cap = b.personal_cap; return J(200, clone(DEFAULTS)); }
    if (path === '/admin/allow') { if (method === 'POST') ALLOW.active = !!b.active; return J(200, clone(ALLOW)); }
    if (path === '/admin/notice') { var sent = b.all ? USERS.length : (b.user_ids || []).length; return J(200, { ok: true, sent: sent, missing: [] }); }
    if (path === '/admin/notify') { if (method === 'POST') { if (b.admins) NOTIFY.admins = b.admins.map(function (a) { return typeof a === 'string' ? { id: uid('na'), name: a } : a; }); if (b.slack) NOTIFY.slack = b.slack; } return J(200, clone(NOTIFY)); }
    if (path === '/admin/copy') { if (method === 'POST') COPY.forEach(function (c) { if (b.values && c.key in b.values) c.value = b.values[c.key] || c.default; }); return J(200, { items: clone(COPY) }); }
    if (path === '/admin/menu') return J(200, { ok: true, sent: NOTIFY.admins.length });
    if (path === '/admin/providers') { if (method === 'POST') providersOp(b); return J(200, clone(PROVIDERS)); }
    if (path === '/admin/storages') {
      if (method === 'POST') { if (b.op === 'add') STORAGES.list.push({ id: uid('st'), name: b.name || b.kind, kind: b.kind, url: b.url || '', key_mask: b.key ? 'demo••••' : null }); else if (b.op === 'remove') STORAGES.list = STORAGES.list.filter(function (x) { return x.id !== b.id; }); else if (b.op === 'select') STORAGES.primary = b.id; }
      return J(200, clone(STORAGES));
    }
    if (path === '/site/get-api') return J(200, { ok: true });
    return null;
  }
  function providersOp(b) {
    if (b.op === 'add') PROVIDERS.list.push({ id: uid('pv'), name: b.name || b.kind, kind: b.kind, url: b.url || '', key_mask: b.key ? 'demo••••' : null, enabled: true });
    else if (b.op === 'remove') PROVIDERS.list = PROVIDERS.list.filter(function (x) { return x.id !== b.id; });
    else if (b.op === 'toggle') { if (b.id === 'higgsfield') PROVIDERS.hf_enabled = !!b.enabled; PROVIDERS.list.forEach(function (x) { if (x.id === b.id) x.enabled = !!b.enabled; }); BAL.forEach(function (x) { if (x.id === b.id) x.enabled = !!b.enabled; }); }
    else if (b.op === 'rekey') PROVIDERS.list.forEach(function (x) { if (x.id === b.id) x.key_mask = 'demo••••'; });
    else if (b.op === 'select') PROVIDERS.active = b.id;
  }
  function router(method, path, q, b, h) {
    if (path === '/catalog') return J(200, DATA.catalog);
    if (path === '/routes') return J(200, { v: DATA.catalog.v, kie: true, hf_off: false, hide: Object.keys(OFF).filter(function (k) { return OFF[k]; }), routes: {} });
    if (path === '/balances') return J(200, { at: iso(NOW - 3 * 60000), alert_usd: 5, list: clone(BAL) });
    if (path === '/system') return J(200, system());
    if (path === '/orgs') return J(200, { users: USERS.reduce(function (o, u) { o[u.id] = { team: u.team, dept: u.dept }; return o; }, {}), list: clone(ORG_LIST) });
    if (path === '/assign') {
      if (method === 'POST') { if ('on' in b) OFF[b.id] = !b.on; if ('pin' in b) PIN[b.id] = b.pin === 'auto' ? null : b.pin; return J(200, { ok: true, on: !OFF[b.id], pin: PIN[b.id] || null }); }
      return J(200, { list: assign(), at: iso(Date.now()) });
    }
    return studio(method, path, q, b, h);
  }
  function auth(method, path) {
    if (path === '/check') return J(200, { need: { password: null, org: false, pw_min: 6 }, org: { team: ME.team, dept: ME.dept }, org_list: clone(ORG_LIST) });
    if (path === '/org') return J(200, { ok: true, org_list: clone(ORG_LIST) });
    return J(200, { ok: true });
  }
  function handle(method, url, headers, body) {
    var u = new URL(url), path = u.pathname.replace(/^\/functions\/v1\//, '/');
    var q = {}; u.searchParams.forEach(function (v, k) { q[k] = v; });
    var fn = path.split('/')[1], sub = '/' + path.split('/').slice(2).join('/');
    var res = null;
    for (var lid in LIVE) { var lj = JOBS.filter(function (x) { return x.id === lid; })[0]; if (lj) advance(lj); }
    if (path === '/files/info') return J(200, { provider: 'Example', bucket: 'example-files', region: 'example', stores: [{ id: 'archive', role: 'results', prefix: 'archive/' }] });
    if (fn === 'auth') return J(200, {});
    if (fn === 'studio-api') res = studio(method, sub, q, body, headers);
    else if (fn === 'kf-router') res = router(method, sub, q, body, headers);
    else if (fn === 'kf-auth') res = auth(method, sub);
    else if (fn === 'kf-gateway') res = gateway(method, sub, q, body);
    else if (fn === 'kf-providers') { providersOp(body || {}); res = J(200, clone(PROVIDERS)); }
    if (!res) { DEMO.miss.push(method + ' ' + path); res = J(200, {}); }
    return res;
  }

  /* ───────── fetch 가로채기 ───────── */
  var realFetch = window.fetch.bind(window);
  function hdrs(h) {
    var o = {};
    if (!h) return o;
    if (typeof Headers !== 'undefined' && h instanceof Headers) { h.forEach(function (v, k) { o[k.toLowerCase()] = v; }); return o; }
    Object.keys(h).forEach(function (k) { o[k.toLowerCase()] = h[k]; });
    return o;
  }
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function respond(status, body) { return new Response(JSON.stringify(body), { status: status, headers: { 'content-type': 'application/json' } }); }
  window.fetch = function (input, init) {
    var url = String(typeof input === 'string' ? input : input && input.url ? input.url : input);
    init = init || {};
    if (/^(data|blob):/i.test(url)) return realFetch(input, init);
    url = new URL(url, location.href).href;
    var p = url.indexOf(ORIGIN + '/') === 0 ? url.slice(ORIGIN.length) : '';
    if (/^\/(functions\/v1|auth|files|storage)\//.test(p) && !/\/studio-api\/aif\//.test(p)) {
      var method = String(init.method || (input && input.method) || 'GET').toUpperCase(), h = hdrs(init.headers);
      DEMO.calls.push(method + ' ' + p);
      var up = p.match(/^\/storage\/v1\/object\/upload\/([a-z0-9-]+)/);
      if (up) { try { uploads[up[1]] = URL.createObjectURL(init.body); } catch (e) {} return delay(150).then(function () { return respond(200, {}); }); }
      if (/^\/storage\//.test(p)) { var b0 = mapUrl(url); return b0 !== url ? realFetch(b0, init) : Promise.resolve(respond(404, {})); }
      var body = {};
      if (typeof init.body === 'string') { try { body = JSON.parse(init.body) || {}; } catch (e) {} }
      else if (init.body != null) { try { body = { __blobUrl: URL.createObjectURL(init.body) }; } catch (e) {} }
      var fast = /\/(catalog|routes|config|login|users|assets|jobs)(\?|$)/.test(p) && (method === 'GET' || /login/.test(p));
      return delay(fast ? 20 : 120 + Math.floor(Math.random() * 140)).then(function () { var r = handle(method, url, h, body); return respond(r[0], r[1]); });
    }
    var mapped = mapUrl(url);
    if (mapped.indexOf(ORIGIN + '/') === 0 || /^blob:/.test(mapped)) return realFetch(mapped, init);
    DEMO.blocked.push(url); /* 그 밖의 바깥 요청은 보내지 않는다 */
    return Promise.resolve(respond(404, {}));
  };

  /* ───────── 로그인 자동 통과 · 첫 화면 채우기 ───────── */
  try {
    var ls = window.localStorage, as = new URLSearchParams(location.search).get('as');
    if (ls.getItem('kf:demo') !== DATA.v) { Object.keys(ls).forEach(function (k) { if (/^(ai-studio:|kf:)/.test(k)) ls.removeItem(k); }); ls.setItem('kf:demo', DATA.v); }
    ls.removeItem('kf:catalog:v1');
    ls.removeItem('ai-studio:notice-closed');
    /* 안내는 처음 7초만 보이고 접힌다(앱의 닫기 버튼을 그대로 누름) */
    var ticks = 0, tm = setInterval(function () { var x = document.querySelector('.x-a-notice-x'); if (x) { clearInterval(tm); setTimeout(function () { var y = document.querySelector('.x-a-notice-x'); if (y) y.click(); }, 7000); } else if (++ticks > 60) clearInterval(tm); }, 500);
    ['video', 'genjutsu', 'image'].forEach(function (k) { if (!ls.getItem('ai-studio:hfview:' + k)) ls.setItem('ai-studio:hfview:' + k, JSON.stringify({ size: 0.5, view: 'grid' })); });
    var admin = as === 'admin';
    ls.setItem('ai-studio:user', JSON.stringify(admin ? { id: ADMIN.id, name: ADMIN.name, token: 'demo' } : { id: ME.id, name: ME.name, token: 'demo' }));
    if (admin) ls.setItem('ai-studio:admin', 'demo-admin'); else ls.removeItem('ai-studio:admin');
    var cj = []; try { cj = JSON.parse(ls.getItem('ai-studio:cast-jobs') || '[]'); } catch (e) {}
    ls.setItem('ai-studio:cast-jobs', JSON.stringify(CAST_IDS.concat(cj.filter(function (x) { return CAST_IDS.indexOf(x) < 0; }).slice(-60))));
    var upl = [];
    ['previz-k4', 'previz-m3', '4a2cf12d', '50e4ef94', 'c3ad152f'].forEach(function (id, i) { var w = BYID[id] || { w: 405, h: 720 }; upl.push({ id: 'up-demo-' + i, url: mediaUrl(id), preview: mediaUrl(id), kind: 'image', name: id + '.webp', w: w.w, h: w.h, at: iso(NOW - (i + 1) * DAY) }); });
    ls.setItem('ai-studio:uploads', JSON.stringify(upl));
    /* 바로 「생성」을 눌러 볼 수 있게 실제로 썼던 프롬프트를 입력창에 넣어 둔다 */
    [ME.id, ADMIN.id].forEach(function (id) {
      [['image', DATA.start.image], ['video', DATA.start.video]].forEach(function (x) { var k = 'kf:draft:' + id + ':' + x[0]; if (!sessionStorage.getItem(k)) sessionStorage.setItem(k, JSON.stringify({ prompt: BYID[x[1]].prompt })); });
    });
    if (admin) document.addEventListener('DOMContentLoaded', function () {
      var d = document.createElement('div'); d.textContent = '체험판 · 사람·금액·잔액은 모두 예시예요';
      d.setAttribute('style', 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:10px;background:#1b1d20;border:1px solid rgba(209,254,23,.45);color:#fff;font:500 13px/1.4 Inter,system-ui,sans-serif;pointer-events:none');
      document.body.appendChild(d);
    });
  } catch (e) {}
})();
