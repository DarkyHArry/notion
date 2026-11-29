const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

let getSelection;
let windowOriginal;

// Importa a função e guarda o ambiente original.
beforeEach(async () => {
  const modulo = await import("../utils/getSelection.js");

  getSelection = modulo.default;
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

// Simula uma seleção de texto no navegador.
function simularSelecao(textoAnterior, textoSelecionado) {
  const elemento = {};
  const startContainer = {};
  const chamadas = [];

  const preSelectionRange = {
    selectNodeContents: (element) => {
      chamadas.push(element);
    },

    setEnd: (container, offset) => {
      chamadas.push(container, offset);
    },

    toString: () => textoAnterior
  };

  const range = {
    startContainer,
    startOffset: textoAnterior.length,

    cloneRange: () => preSelectionRange,

    toString: () => textoSelecionado
  };

  global.window = {
    getSelection: () => ({
      getRangeAt: () => range
    })
  };

  return { elemento, startContainer, chamadas };
}

test("Deve retornar posicoes indefinidas quando nao existe suporte a selecao", () => {
  global.window = {};

  assert.deepEqual(getSelection({}), {
    selectionStart: undefined,
    selectionEnd: undefined
  });
});

test("Deve identificar uma selecao no inicio do texto", () => {
  const { elemento } = simularSelecao("", "Ola");

  assert.deepEqual(getSelection(elemento), {
    selectionStart: 0,
    selectionEnd: 3
  });
});

test("Deve identificar uma selecao no meio do texto", () => {
  const { elemento } = simularSelecao("Ola ", "mundo");

  assert.deepEqual(getSelection(elemento), {
    selectionStart: 4,
    selectionEnd: 9
  });
});

test("Deve retornar posicoes iguais quando nenhum caractere esta selecionado", () => {
  const { elemento } = simularSelecao("Texto", "");

  assert.deepEqual(getSelection(elemento), {
    selectionStart: 5,
    selectionEnd: 5
  });
});

test("Deve identificar a selecao de todo o conteudo", () => {
  const { elemento, startContainer, chamadas } =
    simularSelecao("", "Texto completo");

  assert.deepEqual(getSelection(elemento), {
    selectionStart: 0,
    selectionEnd: 14
  });

  // Verifica se a função manipulou corretamente o intervalo.
  assert.deepEqual(chamadas, [
    elemento,
    startContainer,
    0
  ]);
});