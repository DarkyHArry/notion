const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let hasAuthToken;
let isAuthenticatedOnServer;
let fetchOriginal;

// Importa as funções de autenticação.
beforeEach(async () => {
  const modulo = await import("../utils/auth.js");

  hasAuthToken = modulo.hasAuthToken;
  isAuthenticatedOnServer = modulo.isAuthenticatedOnServer;
  fetchOriginal = global.fetch;
});

// Restaura o fetch original após cada teste.
afterEach(() => {
  global.fetch = fetchOriginal;
});

test("Deve retornar falso quando o contexto nao existe", () => {
  assert.equal(hasAuthToken(undefined), false);
  assert.equal(hasAuthToken(null), false);
});

test("Deve retornar falso quando nao existe cookie de autenticacao", () => {
  const context = {
    req: {
      headers: {
        cookie: "theme=dark; language=pt"
      }
    }
  };

  assert.equal(hasAuthToken(context), false);
});

test("Deve identificar um cookie de autenticacao valido", () => {
  const context = {
    req: {
      headers: {
        cookie: "theme=dark; token=abc123"
      }
    }
  };

  assert.equal(hasAuthToken(context), true);
});

test("Deve identificar o cookie dentro de ctx.req", () => {
  const context = {
    ctx: {
      req: {
        headers: {
          cookie: "token=abc123"
        }
      }
    }
  };

  assert.equal(hasAuthToken(context), true);
});

test("Deve evitar requisicao a API quando nao existe token", async () => {
  let chamadas = 0;

  // Verifica se a API é chamada desnecessariamente.
  global.fetch = async () => {
    chamadas++;
    return { ok: true };
  };

  const resultado = await isAuthenticatedOnServer({});

  assert.equal(resultado, false);
  assert.equal(chamadas, 0);
});

test("Deve consultar o endpoint correto de autenticacao", async () => {
  const context = {
    req: {
      headers: {
        cookie: "token=abc123"
      }
    }
  };

  let requisicao;

  // Captura os dados enviados para a API.
  global.fetch = async (url, options) => {
    requisicao = { url, options };

    return { ok: true };
  };

  const resultado = await isAuthenticatedOnServer(context);

  assert.equal(resultado, true);

  assert.ok(
    requisicao.url.endsWith("/users/account")
  );

  assert.equal(
    requisicao.options.headers.Cookie,
    "token=abc123"
  );

  assert.ok(
    requisicao.options.signal instanceof AbortSignal
  );
});