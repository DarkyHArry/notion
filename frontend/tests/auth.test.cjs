const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = (file) => {
  const api = `data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../utils/api.js')).toString('base64')}`;
  const source = fs.readFileSync(path.join(__dirname, '../utils', file), 'utf8').replace('"./api"', JSON.stringify(api));
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
};

test('cookie ausente ou vazio nao autentica; cookie correto e encaminhado a API', async () => {
  const { hasAuthToken, isAuthenticatedOnServer } = await load('auth.js');
  assert.equal(hasAuthToken({}), false);
  assert.equal(hasAuthToken({ req: { headers: { cookie: 'token=; other=1' } } }), false);
  const context = { req: { headers: { cookie: 'other=1; token=expired' } } };
  const original = global.fetch;
  try {
    global.fetch = async (_url, options) => {
      assert.equal(options.headers.Cookie, context.req.headers.cookie);
      return { ok: false, status: 401 };
    };
    assert.equal(await isAuthenticatedOnServer(context), false);
    global.fetch = async () => ({ ok: true });
    assert.equal(await isAuthenticatedOnServer(context), true);
    global.fetch = async () => { throw new Error('ECONNREFUSED'); };
    assert.equal(await isAuthenticatedOnServer(context), false);
  } finally { global.fetch = original; }
});

test('criacao encaminha credenciais, distingue paginas privadas e publicas e propaga erro da API', async () => {
  const { createPage } = await load('createPage.js');
  const original = global.fetch;
  try {
    global.fetch = async (_url, options) => {
      assert.equal(options.credentials, 'include');
      assert.equal(options.method, 'POST');
      return { ok: true, json: async () => ({ pageId: 'private-id', creator: 'user' }) };
    };
    assert.equal(await createPage(), '/p/private-id');
    global.fetch = async () => ({ ok: true, json: async () => ({ pageId: 'public-id' }) });
    assert.equal(await createPage(), '/p/public-id?public=true');
    global.fetch = async () => ({ ok: false, json: async () => ({ message: 'Sessao expirada' }) });
    await assert.rejects(createPage, /Sessao expirada/);
  } finally { global.fetch = original; }
});
