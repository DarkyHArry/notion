const { test } = require("node:test");
const assert = require("node:assert/strict");

// Verifica os cookies e a autenticação do usuário.
test("cookie ausente ou vazio nao autentica; cookie correto e encaminhado a API", async () => {
  const { hasAuthToken, isAuthenticatedOnServer } =
    await import("../utils/auth.js");

  assert.equal(hasAuthToken({}), false);

  assert.equal(
    hasAuthToken({
      req: {
        headers: { cookie: "token=; other=1" }
      }
    }),
    false
  );

  const context = {
    req: {
      headers: { cookie: "other=1; token=expired" }
    }
  };

  const original = global.fetch;

  try {
    // Simula uma autenticação recusada pela API.
    global.fetch = async (_url, options) => {
      assert.equal(
        options.headers.Cookie,
        context.req.headers.cookie
      );

      return { ok: false, status: 401 };
    };

    assert.equal(
      await isAuthenticatedOnServer(context),
      false
    );

    // Simula uma autenticação válida.
    global.fetch = async () => ({ ok: true });

    assert.equal(
      await isAuthenticatedOnServer(context),
      true
    );

    // Simula uma falha de conexão com a API.
    global.fetch = async () => {
      throw new Error("ECONNREFUSED");
    };

    assert.equal(
      await isAuthenticatedOnServer(context),
      false
    );

  } finally {
    // Restaura o fetch original após o teste.
    global.fetch = original;
  }
});

// Verifica a criação de páginas públicas e privadas.
test("criacao encaminha credenciais, distingue paginas privadas e publicas e propaga erro da API", async () => {
  const { createPage } =
    await import("../utils/createPage.js");

  const original = global.fetch;

  try {
    // Simula a criação de uma página privada.
    global.fetch = async (_url, options) => {
      assert.equal(options.credentials, "include");
      assert.equal(options.method, "POST");

      return {
        ok: true,
        json: async () => ({
          pageId: "private-id",
          creator: "user"
        })
      };
    };

    assert.equal(
      await createPage(),
      "/p/private-id"
    );

    // Simula a criação de uma página pública.
    global.fetch = async () => ({
      ok: true,
      json: async () => ({
        pageId: "public-id"
      })
    });

    assert.equal(
      await createPage(),
      "/p/public-id?public=true"
    );

    // Simula um erro retornado pela API.
    global.fetch = async () => ({
      ok: false,
      json: async () => ({
        message: "Sessao expirada"
      })
    });

    await assert.rejects(
      createPage,
      /Sessao expirada/
    );

  } finally {
    // Restaura o fetch original após o teste.
    global.fetch = original;
  }
});