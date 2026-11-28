
const deleteInactiveUsers = require("../../jobs/deleteInactiveUsers");
const deletePublicPages = require("../../jobs/deletePublicPages");
const executeJobs = require("../../jobs");

// Simula as duas rotinas de limpeza
jest.mock("../../jobs/deleteInactiveUsers", () => jest.fn());
jest.mock("../../jobs/deletePublicPages", () => jest.fn());

describe("Testes unitários da execução dos jobs", () => {
  beforeEach(() => {
    // Simula a execução bem-sucedida das rotinas
    deleteInactiveUsers.mockResolvedValue(undefined);
    deletePublicPages.mockResolvedValue(undefined);

    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("Deve executar as duas rotinas de limpeza", async () => {
    await executeJobs();

    expect(deleteInactiveUsers).toHaveBeenCalledTimes(1);
    expect(deletePublicPages).toHaveBeenCalledTimes(1);
  });

  test("Deve executar as rotinas na ordem correta", async () => {
    await executeJobs();

    // Verifica a ordem das chamadas
    expect(
      deleteInactiveUsers.mock.invocationCallOrder[0]
    ).toBeLessThan(
      deletePublicPages.mock.invocationCallOrder[0]
    );
  });

  test("Deve interromper a execução diante de uma rejeição inesperada", async () => {
    // Simula uma falha inesperada na primeira rotina
    deleteInactiveUsers.mockRejectedValue(
      new Error("Falha na execução")
    );

    await expect(executeJobs()).rejects.toThrow(
      "Falha na execução"
    );

    expect(deletePublicPages).not.toHaveBeenCalled();
  });
});
