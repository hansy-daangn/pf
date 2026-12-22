// 배포할 때만 잠깐 쓰는 전달용 Worker — 컨테이너(토큰 없음) ↔ MCP execute 사이에 목록·JWT를 KV로 주고받는다. 끝나면 지운다.
export default { async fetch(req, env) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(req.headers.get('x-key') || '')))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (h !== env.KEYHASH) return new Response('no', { status: 403 });
  const k = new URL(req.url).pathname.slice(1);
  if (req.method === 'PUT') { await env.KV.put(k, await req.arrayBuffer(), { expirationTtl: 7200 }); return new Response('ok'); }
  const v = await env.KV.get(k, 'stream'); return v ? new Response(v) : new Response('none', { status: 404 });
} };
