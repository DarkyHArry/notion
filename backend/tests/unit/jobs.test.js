
const User = require("../../models/user");
const Page = require("../../models/page");

const deleteInactiveUsers = require("../../jobs/deleteInactiveUsers");
const deletePublicPages = require("../../jobs/deletePublicPages");

// Simula os modelos do banco de dados
jest.mock("../../models/user", () => ({
  deleteMany: jest.fn(),
}));

jest.mock("../../models/page", () => ({
  deleteMany: jest.fn(),
}));

describe("Testes unitários das rotinas de limpeza", () => {
  beforeEach(() => {
    // Define uma data fixa para os testes
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-11-28T12:00:00.000Z"));

    // Evita mensagens desnecessárias no terminal
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaura o relógio e os métodos originais
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("deleteInactiveUsers", () => {
    test("Deve solicitar a exclusão de usuários inativos há mais de 48 horas", async () => {
      // Simula uma exclusão bem-sucedida
      User.deleteMany.mockResolvedValue({
        deletedCount: 2,
      });

      await deleteInactiveUsers();

      // Verifica os critérios de exclusão
      expect(User.deleteMany).toHaveBeenCalledWith({
        active: false,
        createdAt: {
          $lt: "2026-11-26T12:00:00.000Z",
        },
      });

      expect(console.log).toHaveBeenCalledWith(
        "SUCCESS - Deleted 2 users."
      );
    });

    test("Deve tratar erros durante a exclusão de usuários", async () => {
      // Simula uma falha no banco de dados
      User.deleteMany.mockRejectedValue(
        new Error("Falha no banco de dados")
      );

      await deleteInactiveUsers();

      // Verifica se o erro foi registrado
      expect(console.log).toHaveBeenCalledWith(
        "ERROR - Falha no banco de dados"
      );
    });
  });

  describe("deletePublicPages", () => {
    test("Deve solicitar a exclusão de páginas públicas há mais de 24 horas", async () => {
      // Simula uma exclusão bem-sucedida
      Page.deleteMany.mockResolvedValue({
        deletedCount: 3,
      });

      await deletePublicPages();

      // Verifica os critérios de exclusão
      expect(Page.deleteMany).toHaveBeenCalledWith({
        creator: null,
        createdAt: {
          $lt: "2026-11-27T12:00:00.000Z",
        },
      });

      expect(console.log).toHaveBeenCalledWith(
        "SUCCESS - Deleted 3 pages."
      );
    });

    test("Deve tratar erros durante a exclusão de páginas", async () => {
      // Simula uma falha no banco de dados
      Page.deleteMany.mockRejectedValue(
        new Error("Falha no banco de dados")
      );

      await deletePublicPages();

      // Verifica se o erro foi registrado
      expect(console.log).toHaveBeenCalledWith(
        "ERROR - Falha no banco de dados"
      );
    });
  });
});
