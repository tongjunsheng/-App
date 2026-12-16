/* 后端接口自测：node server/selftest.js */
const B = process.env.BASE || 'http://127.0.0.1:8787';

async function call(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(B + path, {
    method, headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  return { code: res.status, data };
}

function check(label, cond, extra) {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + label + (extra !== undefined ? '   ' + extra : ''));
  if (!cond) process.exitCode = 1;
}

(async () => {
  const mail = 't' + Date.now() + '@test.com';

  const reg = await call('POST', '/api/auth/register', { email: mail, password: 'pass12345' });
  check('注册 201 + 返 token', reg.code === 201 && !!reg.data.token, 'uid=' + (reg.data.user || {}).id);
  const tok = reg.data.token;

  const dup = await call('POST', '/api/auth/register', { email: mail, password: 'pass12345' });
  check('重复邮箱 409', dup.code === 409, dup.data.error);

  const short = await call('POST', '/api/auth/register', { email: 'a' + Date.now() + '@t.com', password: '123' });
  check('短密码 400', short.code === 400, short.data.error);

  const bad = await call('POST', '/api/auth/login', { email: mail, password: 'wrongpass' });
  check('错密码 401', bad.code === 401, bad.data.error);

  const login = await call('POST', '/api/auth/login', { email: mail, password: 'pass12345' });
  check('正确密码登录 200', login.code === 200 && !!login.data.token);

  const me = await call('GET', '/api/me', undefined, tok);
  check('me 200 rev=0', me.code === 200 && me.data.sync.rev === 0);

  const noauth = await call('GET', '/api/me');
  check('无 token 401', noauth.code === 401);

  const g0 = await call('GET', '/api/sync', undefined, tok);
  check('首次拉取 payload=null', g0.code === 200 && g0.data.payload === null);

  const payload = {
    words: [{ id: 1, w: 'test', m: '测试', lang: 'en', cat: '', box: 0, due: '2026-12-16' }],
    logs: [], conf: { lang: 'en' }, seq: 2,
    gen: { items: [], favs: [], hist: [], sents: [] }, arts: [],
  };
  const p1 = await call('PUT', '/api/sync', { baseRev: 0, payload }, tok);
  check('首次上传 rev=1', p1.code === 200 && p1.data.rev === 1, 'bytes=' + p1.data.bytes);

  const g1 = await call('GET', '/api/sync', undefined, tok);
  check('回读内容一致', g1.code === 200 && g1.data.rev === 1
    && g1.data.payload.words.length === 1 && g1.data.payload.words[0].w === 'test');

  const c = await call('PUT', '/api/sync', { baseRev: 0, payload: { words: [] } }, tok);
  check('旧 baseRev 409 + 回服务端最新', c.code === 409 && c.data.rev === 1 && c.data.payload.words.length === 1);

  const p2 = await call('PUT', '/api/sync', { baseRev: 1, payload }, tok);
  check('正确 baseRev 递增到 2', p2.code === 200 && p2.data.rev === 2);

  const wrong = await call('PUT', '/api/sync', { baseRev: 2, payload: { nope: 1 } }, tok);
  check('坏数据 400', wrong.code === 400, wrong.data.error);

  const forged = await fetch(B + '/api/me', { headers: { Authorization: 'Bearer abc.def' } });
  check('伪造 token 401', forged.status === 401);

  const html = await fetch(B + '/');
  const body = await html.text();
  check('静态托管 index.html', html.status === 200 && body.includes('<title>'));

  console.log('\n' + (process.exitCode ? '有失败项' : '全部通过'));
})();
