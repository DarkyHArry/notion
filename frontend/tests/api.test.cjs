const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let apiOriginal;
let windowOriginal;

// Guarda as configurações originais do ambiente.
beforeEach(() => {
  apiOriginal = process.env.API_URL;
  windowOriginal = global.window;

  delete global.window;
  delete process.env.API_URL;
});

// Restaura as configurações após cada teste.
afterEach(() => {
  if (apiOriginal === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = apiOriginal;
  }

  if (windowOriginal === undefined) {
    delete global.window;
  } else {
    global.window = windowOriginal;
  }
});

test("Deve utilizar o endereco padrao da API no servidor", async () => {
  const { API_URL } = await import("../utils/api.js?teste=padrao");

  assert.equal(
    API_URL,
    "http://127.0.0.1:8080"
  );
});

test("Deve utilizar o endereco personalizado da API no servidor", async () => {
  // Simula uma variável de ambiente personalizada.
  process.env.API_URL = "http://localhost:9000";

  const { API_URL } = await import("../utils/api.js?teste=personalizado");

  assert.equal(
    API_URL,
    "http://localhost:9000"
  );
});

test("Deve utilizar o endereco relativo da API no navegador", async () => {
  // Simula o ambiente do navegador.
  global.window = {};

  const { API_URL } = await import("../utils/api.js?teste=navegador");

  assert.equal(API_URL, "/api");
});