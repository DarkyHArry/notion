const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let setCaretToEnd;
let windowOriginal;
let documentOriginal;

// Importa a função e guarda o ambiente original.
beforeEach(async () => {
  const modulo = await import("../utils/setCaretToEnd.js");

  setCaretToEnd = modulo.default;
  windowOriginal = global.window;
  documentOriginal = global.document;
});

// Restaura o ambiente após cada teste.
afterEach(() => {
  if (windowOriginal === undefined) {
    delete global.window;
  } else {
    global.window = windowOriginal;
  }

  if (documentOriginal === undefined) {
    delete global.document;
  } else {
    global.document = documentOriginal;
  }
});

// Simula os recursos do navegador.
function simularNavegador(t) {
  const elemento = {
    focus: t.mock.fn()
  };

  const range = {
    selectNodeContents: t.mock.fn(),
    collapse: t.mock.fn()
  };

  const selection = {
    removeAllRanges: t.mock.fn(),
    addRange: t.mock.fn()
  };

  global.document = {
    createRange: t.mock.fn(() => range)
  };

  global.window = {
    getSelection: t.mock.fn(() => selection)
  };

  return { elemento, range, selection };
}

test("Deve criar um intervalo de selecao", (t) => {
  const { elemento } = simularNavegador(t);

  setCaretToEnd(elemento);

  assert.equal(
    document.createRange.mock.callCount(),
    1
  );
});

test("Deve selecionar o conteudo do elemento", (t) => {
  const { elemento, range } = simularNavegador(t);

  setCaretToEnd(elemento);

  assert.deepEqual(
    range.selectNodeContents.mock.calls[0].arguments,
    [elemento]
  );
});

test("Deve posicionar o cursor no final do conteudo", (t) => {
  const { elemento, range } = simularNavegador(t);

  setCaretToEnd(elemento);

  // O valor false posiciona o cursor no final.
  assert.deepEqual(
    range.collapse.mock.calls[0].arguments,
    [false]
  );
});

test("Deve remover as selecoes anteriores", (t) => {
  const { elemento, selection } = simularNavegador(t);

  setCaretToEnd(elemento);

  assert.equal(
    selection.removeAllRanges.mock.callCount(),
    1
  );
});

test("Deve adicionar o novo intervalo de selecao", (t) => {
  const { elemento, range, selection } =
    simularNavegador(t);

  setCaretToEnd(elemento);

  assert.deepEqual(
    selection.addRange.mock.calls[0].arguments,
    [range]
  );
});

test("Deve colocar o elemento em foco", (t) => {
  const { elemento } = simularNavegador(t);

  setCaretToEnd(elemento);

  assert.equal(
    elemento.focus.mock.callCount(),
    1
  );
});