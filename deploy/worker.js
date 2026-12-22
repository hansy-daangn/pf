// 포폴 Worker — 정적 자산(이 배포에 묶인 사이트 전체)을 내보낸다. 버전마다 자산이 통째로 보존되므로 예전 버전으로 되돌려도 다시 올릴 필요가 없다.
//  · /pf/… 로 시작하는 옛 경로도 그대로 동작
//  · 25MiB 넘는 영상은 조각(.p0, .p1 …)으로 저장된 것을 이어서 내보냄(PARTS)
//  · 영상 Range(206) 지원 — 사파리 재생·구간 이동에 필요
//  · LIVE(GitHub main 주소)가 있으면 data/*.json 과 아직 배포에 없는 파일은 main 에서 가져옴 → 편집기에서 저장하면 배포 없이 반영.
//    main 의 home.json 에 LIVE_KEY(예: decks) 가 없으면 아직 이 버전이 병합되지 않은 것이라 배포에 묶인 파일을 씀 · v1 은 LIVE 없이 얼려 둠
import { PARTS, SIZES } from './meta.js';   // pack.py가 만듦

const VIDEO = /\.(mp4|webm|mov|m4a|mp3)$/i;

async function asset(env, path, method = 'GET') {
  return env.ASSETS.fetch(new Request('https://a.local' + path, { method }));
}

function parseRange(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((h || '').trim());
  if (!m || (!m[1] && !m[2])) return null;
  let a, b;
  if (!m[1]) { a = Math.max(0, size - Number(m[2])); b = size - 1; }
  else { a = Number(m[1]); b = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; }
  return a > b || a >= size ? 'bad' : [a, b];
}

// 여러 조각을 이어 [a, b] 구간만 흘려보냄
function slice(env, parts, a, b) {
  const out = new FixedLengthStream(b - a + 1), w = out.writable.getWriter();
  const run = async () => {
    let at = 0;
    for (const [path, size] of parts) {
      const from = at, to = at + size - 1; at += size;
      if (to < a || from > b) continue;
      const reader = (await asset(env, path)).body.getReader();
      let pos = from;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const s = Math.max(0, a - pos), e = Math.min(value.byteLength, b - pos + 1);
        pos += value.byteLength;
        if (e > s) await w.write(value.subarray(s, e));
        if (pos > b) { await reader.cancel(); break; }
      }
    }
    await w.close();
  };
  return [out.readable, run().catch(e => w.abort(e).catch(() => {}))];
}

async function media(req, env, ctx, path) {
  const big = PARTS[path.slice(1)];
  let parts, size, head;
  if (big) {
    parts = big.parts.map((s, i) => [`${path}.p${i}`, s]); size = big.size;
    head = new Headers({ 'content-type': big.type, etag: `"${big.etag}"` });
  } else {
    const r = await asset(env, path, 'HEAD');
    if (!r.ok) return null;
    size = Number(r.headers.get('content-length')) || SIZES[path.slice(1)] || 0;
    head = new Headers({ 'content-type': r.headers.get('content-type'), etag: r.headers.get('etag') || '' });
    parts = [[path, size]];
    if (!size) return asset(env, path);
  }
  head.set('accept-ranges', 'bytes'); head.set('cache-control', 'public, max-age=86400');
  if (req.headers.get('if-none-match') === head.get('etag')) return new Response(null, { status: 304, headers: head });
  const rg = parseRange(req.headers.get('range'), size);
  if (rg === 'bad') return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  const [a, b] = rg || [0, size - 1];
  if (rg) head.set('content-range', `bytes ${a}-${b}/${size}`);
  head.set('content-length', String(b - a + 1));
  if (req.method === 'HEAD') return new Response(null, { status: rg ? 206 : 200, headers: head });
  const [body, done] = slice(env, parts, a, b);
  ctx.waitUntil(done);
  return new Response(body, { status: rg ? 206 : 200, headers: head });
}

const TYPE = { json: 'application/json; charset=utf-8', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', mp4: 'video/mp4', pdf: 'application/pdf' };
// GitHub이 5분간 옛 파일을 섞어 주므로 json은 1분 단위 주소로 요청 → 저장·병합하면 1분 안에 모두 새 값
const main = (env, path, headers) => fetch(env.LIVE + path + (path.endsWith('.json') ? `?m=${Math.floor(Date.now() / 6e4)}` : ''), { headers, cf: { cacheTtl: 60, cacheEverything: true } });
async function live(env, path, req) {
  if (!env.LIVE) return null;
  const ext = (path.split('.').pop() || '').toLowerCase();
  if (!TYPE[ext]) return null;
  try {
    const range = req && req.headers.get('range');
    const r = await main(env, path, range ? { range } : {});
    if (!r.ok) return null;
    const h = new Headers({ 'content-type': TYPE[ext], 'cache-control': ext === 'json' ? 'no-cache' : 'public, max-age=600', 'accept-ranges': 'bytes' });
    for (const k of ['content-range', 'content-length', 'etag']) if (r.headers.get(k)) h.set(k, r.headers.get(k));
    return new Response(r.body, { status: r.status, headers: h });
  } catch { return null; }
}
async function merged(env) {   // main 이 이 버전의 데이터 모양인지
  if (!env.LIVE_KEY) return true;
  try { const r = await main(env, '/data/home.json'); return r.ok && env.LIVE_KEY in (await r.json()); } catch { return false; }
}

export default {
  async fetch(req, env, ctx) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const url = new URL(req.url);
    let p = url.pathname;
    if (p === '/pf') return Response.redirect(url.origin + '/pf/' + url.search, 301);
    if (p.startsWith('/pf/')) p = p.slice(3);
    if (p.endsWith('/')) p += 'index.html';

    if (VIDEO.test(p)) { const m = await media(req, env, ctx, p); if (m) return m; return (await live(env, p, req)) || new Response('Not found', { status: 404 }); }
    if (env.LIVE && /^\/data\/[\w-]+\.json$/.test(p) && await merged(env)) { const l = await live(env, p); if (l) return l; }

    let r = await env.ASSETS.fetch(new Request('https://a.local' + p, req));
    if (r.status === 404 && !/\.[a-z0-9]+$/i.test(p)) {
      const h = await env.ASSETS.fetch(new Request('https://a.local' + p + '.html', req));
      if (h.status !== 404) r = h;
      else if ((await asset(env, p + '/index.html', 'HEAD')).ok) return Response.redirect(url.origin + url.pathname + '/' + url.search, 301);
    }
    if (r.status === 404) {
      const l = await live(env, p); if (l) return l;
      const e = await asset(env, '/404.html');
      return new Response(e.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    r = new Response(r.body, r);
    r.headers.set('cache-control', /^\/(assets|cdn|demos)\//.test(p) ? 'public, max-age=86400' : 'no-cache');
    if (/-pf\./.test(url.hostname)) r.headers.set('x-robots-tag', 'noindex');
    return r;
  },
};
