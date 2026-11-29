const { test } = require("node:test");
const assert = require("node:assert/strict");

test("Deve gerar um identificador do tipo string", async () => {
  const { default: objectId } =
    await import("../utils/objectId.js");

  assert.equal(typeof objectId(), "string");
});

test("Deve gerar um identificador com 24 caracteres", async () => {
  const { default: objectId } =
    await import("../utils/objectId.js");

  assert.equal(objectId().length, 24);
});

test("Deve gerar apenas caracteres hexadecimais", async () => {
  const { default: objectId } =
    await import("../utils/objectId.js");

  // Verifica se o identificador contém apenas números e letras de a até f.
  assert.match(objectId(), /^[0-9a-f]{24}$/);
});

test("Deve incluir o timestamp na geracao do identificador", async (t) => {
  const { default: objectId } =
    await import("../utils/objectId.js");

  // Define uma data fixa para verificar o timestamp.
  const data = new Date("2026-11-29T12:00:00Z");

  t.mock.timers.enable({
    apis: ["Date"],
    now: data
  });

  const timestamp = Math.floor(
    data.getTime() / 1000
  ).toString(16);

  assert.equal(
    objectId().slice(0, 8),
    timestamp
  );
});

test("Deve utilizar valores aleatorios na geracao do identificador", async (t) => {
  const { default: objectId } =
    await import("../utils/objectId.js");

  // Simula valores aleatórios diferentes.
  const random = t.mock.method(Math, "random", () => 0);

  const primeiro = objectId();

  random.mock.mockImplementation(() => 0.5);

  const segundo = objectId();

  assert.notEqual(primeiro, segundo);
});