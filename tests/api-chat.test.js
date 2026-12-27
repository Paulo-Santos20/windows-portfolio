import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/chat.js';

const createRes = () => {
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(chunk = '') { this.body += chunk; },
  };
  return res;
};

const createReq = ({ method = 'POST', ip = '10.0.0.1', body = {}, headers = {} } = {}) => ({
  method,
  headers: { 'x-forwarded-for': ip, ...headers },
  socket: { remoteAddress: ip },
  body,
});

const call = async (req) => {
  const res = createRes();
  await handler(req, res);
  return { status: res.statusCode, json: res.body ? JSON.parse(res.body) : null };
};

const withEnv = async (key, fn) => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevViteKey = process.env.VITE_GEMINI_API_KEY;
  const prevFetch = globalThis.fetch;
  delete process.env.VITE_GEMINI_API_KEY;
  if (key === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = key;
  try {
    await fn();
  } finally {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
    if (prevViteKey === undefined) delete process.env.VITE_GEMINI_API_KEY;
    else process.env.VITE_GEMINI_API_KEY = prevViteKey;
    globalThis.fetch = prevFetch;
  }
};

test('rejeita métodos que não sejam POST', async () => {
  const res = await call(createReq({ method: 'GET' }));
  assert.equal(res.status, 405);
  assert.equal(res.json.error, 'method_not_allowed');
});

test('retorna 503 sem chave configurada', async () => {
  await withEnv(undefined, async () => {
    const res = await call(createReq({ body: { message: 'oi' } }));
    assert.equal(res.status, 503);
    assert.equal(res.json.error, 'missing_key');
  });
});

test('retorna 400 para mensagem vazia', async () => {
  await withEnv('test-key', async () => {
    const res = await call(createReq({ ip: '10.0.0.2', body: { message: '   ' } }));
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'empty_message');
  });
});

test('retorna 400 para JSON inválido', async () => {
  await withEnv('test-key', async () => {
    const req = createReq({ ip: '10.0.0.3' });
    delete req.body;
    let sent = false;
    req[Symbol.asyncIterator] = async function* () {
      if (!sent) {
        sent = true;
        yield Buffer.from('{invalid');
      }
    };
    const res = await call(req);
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'invalid_body');
  });
});

test('chama o Gemini com systemInstruction e limpa markdown da resposta', async () => {
  await withEnv('test-key', async () => {
    let captured;
    globalThis.fetch = async (url, opts) => {
      captured = { url, opts };
      return {
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: '**Olá**, `mundo`! [link](x)' }] } }] }),
      };
    };
    const res = await call(createReq({
      ip: '10.0.0.4',
      body: { message: 'Quem é você?', history: [{ fromUser: false, text: 'Oi' }, { fromUser: true, text: '' }] },
    }));
    assert.equal(res.status, 200);
    assert.equal(res.json.reply, 'Olá, mundo! linkx');
    assert.match(captured.url, /generativelanguage\.googleapis\.com/);
    assert.match(captured.url, /key=test-key/);
    const payload = JSON.parse(captured.opts.body);
    assert.ok(payload.systemInstruction.parts[0].text.includes('Mr. Robot'));
    assert.equal(payload.contents.length, 2);
    assert.equal(payload.contents[1].parts[0].text, 'Quem é você?');
  });
});

test('traduz erro do upstream (502 e 429)', async () => {
  await withEnv('test-key', async () => {
    globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
    const res = await call(createReq({ ip: '10.0.0.5', body: { message: 'oi' } }));
    assert.equal(res.status, 502);
    assert.equal(res.json.error, 'upstream');

    globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
    const res429 = await call(createReq({ ip: '10.0.0.6', body: { message: 'oi' } }));
    assert.equal(res429.status, 429);
  });
});

test('limita a 15 requisições por minuto por IP', async () => {
  await withEnv('test-key', async () => {
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }),
    });
    for (let i = 0; i < 15; i++) {
      const res = await call(createReq({ ip: '10.0.0.7', body: { message: 'oi' } }));
      assert.equal(res.status, 200, `requisição ${i + 1} deveria passar`);
    }
    const blocked = await call(createReq({ ip: '10.0.0.7', body: { message: 'oi' } }));
    assert.equal(blocked.status, 429);
    assert.equal(blocked.json.error, 'rate_limited');

    const otherIp = await call(createReq({ ip: '10.0.0.8', body: { message: 'oi' } }));
    assert.equal(otherIp.status, 200);
  });
});
