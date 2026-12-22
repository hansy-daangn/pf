"""자산 올리기. 사용: python3 deploy/upload.py put <out> <run>      (목록·워커 코드를 KV로)
                 python3 deploy/upload.py assets <out> <run>   (MCP가 만든 업로드 세션으로 병렬 업로드 → 완료 JWT를 KV로)
환경변수 RELAY(전달 Worker 주소), RELAY_KEY_FILE(비밀 값 파일). 이미 올라가 있는 파일은 Cloudflare가 목록에서 빼 주므로 바뀐 것만 올라간다."""
import base64, concurrent.futures as cf, json, os, pathlib, subprocess, sys, tempfile, time
cmd, out, run = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]
RELAY, KEY = os.environ['RELAY'].rstrip('/'), pathlib.Path(os.environ['RELAY_KEY_FILE']).read_text().strip()
HERE = pathlib.Path(__file__).resolve().parent
def curl(*a, inp=None):
    r = subprocess.run(['curl', '-sS', '--retry', '4', '--retry-all-errors', *a], input=inp, capture_output=True)
    if r.returncode: raise RuntimeError(r.stderr.decode()[-300:])
    return r.stdout
def last(b):   # curl이 재시도하면 실패 응답과 성공 응답이 이어 붙어 나옴 → 마지막 JSON만
    s, r, d = b.decode().strip(), {}, json.JSONDecoder()
    while s: r, n = d.raw_decode(s); s = s[n:].lstrip()
    return r
def put(name, data): 
    r = curl('-X', 'PUT', '-H', f'x-key: {KEY}', '--data-binary', '@-', f'{RELAY}/{run}/{name}', inp=data); assert r == b'ok', r[:200]
if cmd == 'put':
    man = json.load(open(out / 'manifest.json'))
    put('manifest', json.dumps(man).encode()); put('worker.js', (HERE / 'worker.js').read_bytes()); put('meta.js', (out / 'meta.js').read_bytes()); print('ok'); sys.exit()
ses = json.loads(curl('-H', f'x-key: {KEY}', f'{RELAY}/{run}/session')); acct = ses['account']; files = json.load(open(out / 'files.json'))
buckets = ses['buckets']; print('묶음', len(buckets), '· 파일', sum(map(len, buckets)))
done = {}
def up(hashes):
    with tempfile.TemporaryDirectory() as t:
        args = []
        for h in hashes:
            path, mime = files[h]; b = pathlib.Path(t) / h; b.write_bytes(base64.b64encode(pathlib.Path(path).read_bytes()))
            args += ['-F', f'{h}=@{b};type={mime};filename={h}']
        for k in range(5):
            r = last(curl('-X', 'POST', '-H', f"Authorization: Bearer {ses['jwt']}", *args, f'https://api.cloudflare.com/client/v4/accounts/{acct}/workers/assets/upload?base64=true'))
            if r.get('success'): break
            time.sleep(2 ** k)
        else: raise RuntimeError(json.dumps(r)[:300])
        j = (r.get('result') or {}).get('jwt')
        if j: done['jwt'] = j
t0 = time.time()
with cf.ThreadPoolExecutor(8) as ex:
    for i, f in enumerate(cf.as_completed([ex.submit(up, b) for b in buckets])): f.result(); (i % 20 == 0) and print(i, round(time.time() - t0), 's', flush=True)
if not buckets: done['jwt'] = ses['jwt']
put('done', json.dumps(done).encode()); print('완료', bool(done.get('jwt')), round(time.time() - t0), 's')
