const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let getCaretCoordinates;
let windowOriginal;

// Importa a função e guarda o ambiente original.
beforeEach(async () => {
  const modulo = await import("../utils/getCaretCoordinates.js");

  getCaretCoordinates = modulo.default;
  windowOriginal = global.window;
});

// Restaura o ambiente após cada teste.
afterEach(() => {
  if (windowOriginal === undefined) {
    delete global.window;
  } else {
    global.window = windowOriginal;
  }
});

// Simula os recursos de seleção do navegador.
function simularSelecao(retangulos) {
  const chamadas = [];

  const range = {
    collapse: (fromStart) => {
      chamadas.push(fromStart);
    },

    getClientRects: () => retangulos
  };

  global.window = {
    getSelection: () => ({
      rangeCount: 1,
      getRangeAt: () => ({
        cloneRange: () => range
      })
    })
  };

  return chamadas;
}

test("Deve retornar coordenadas indefinidas quando o navegador nao suporta selecao", () => {
  global.window = {};

  assert.deepEqual(
    getCaretCoordinates(),
    {
      x: undefined,
      y: undefined
    }
  );
});

test("Deve retornar coordenadas indefinidas quando nao existe selecao", () => {
  global.window = {
    getSelection: () => ({
      rangeCount: 0
    })
  };

  assert.deepEqual(
    getCaretCoordinates(),
    {
      x: undefined,
      y: undefined
    }
  );
});

test("Deve retornar as coordenadas do inicio da selecao", () => {
  const chamadas = simularSelecao([
    {
      left: 100,
      top: 200
    }
  ]);

  const resultado = getCaretCoordinates();

  assert.deepEqual(resultado, {
    x: 100,
    y: 200
  });

  assert.deepEqual(chamadas, [true]);
});

test("Deve retornar as coordenadas do final da selecao", () => {
  const chamadas = simularSelecao([
    {
      left: 300,
      top: 400
    }
  ]);

  const resultado = getCaretCoordinates(false);

  assert.deepEqual(resultado, {
    x: 300,
    y: 400
  });

  assert.deepEqual(chamadas, [false]);
});

test("Deve retornar coordenadas indefinidas quando nao existe retangulo", () => {
  simularSelecao([]);

  assert.deepEqual(
    getCaretCoordinates(),
    {
      x: undefined,
      y: undefined
    }
  );
});