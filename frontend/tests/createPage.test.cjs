const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let createPage;
let fetchOriginal;

// Importa a função e guarda o fetch original.
beforeEach(async () => {
  const modulo = await import("../utils/createPage.js");

  createPage = modulo.createPage;
  fetchOriginal = global.fetch;
});

// Restaura o fetch após cada teste.
afterEach(() => {
  global.fetch = fetchOriginal;
});

test("Deve rejeitar uma resposta JSON invalida", async () => {
  global.fetch = async () => ({
    ok: true,
    json: async () => {
      throw new Error("JSON invalido");
    }
  });

  await assert.rejects(
    createPage,
    /Não foi possível criar a página/
  );
});

test("Deve rejeitar uma resposta sem identificador da pagina", async () => {
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      creator: "usuario123"
    })
  });

  await assert.rejects(
    createPage,
    /Não foi possível criar a página/
  );
});

test("Deve rejeitar uma resposta com codigo de erro", async () => {
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      errCode: 422,
      message: "Dados invalidos",
      pageId: "pagina123"
    })
  });

  await assert.rejects(
    createPage,
    /Dados invalidos/
  );
});

test("Deve propagar uma falha de conexao com a API", async () => {
  global.fetch = async () => {
    throw new Error("API indisponivel");
  };

  await assert.rejects(
    createPage,
    /API indisponivel/
  );
});

test("Deve enviar os dados corretos para criar uma pagina", async () => {
  global.fetch = async (url, options) => {
    // Verifica o endereço e as configurações da requisição.
    assert.ok(url.endsWith("/pages"));
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "include");

    assert.equal(
      options.headers["Content-Type"],
      "application/json"
    );

    // Verifica o conteúdo enviado para a API.
    assert.deepEqual(
      JSON.parse(options.body),
      {
        blocks: [
          {
            tag: "p",
            html: "",
            imageUrl: ""
          }
        ]
      }
    );

    return {
      ok: true,
      json: async () => ({
        pageId: "pagina123",
        creator: "usuario123"
      })
    };
  };

  const resultado = await createPage();

  assert.equal(resultado, "/p/pagina123");
});