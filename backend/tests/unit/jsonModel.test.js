
const {
  JsonModel,
  ValidationError,
} = require("../../models/jsonModel");

const {
  readDatabase,
  updateDatabase,
  matchesQuery,
} = require("../../storage/jsonDatabase");

// Simula o armazenamento para não alterar o banco real
jest.mock("../../storage/jsonDatabase", () => ({
  readDatabase: jest.fn(),
  updateDatabase: jest.fn(),
  matchesQuery: jest.fn(),
}));

// Modelo auxiliar para testar a classe JsonModel
class TestModel extends JsonModel {
  static collection = "users";

  constructor(values = {}) {
    super("users", values);
  }
}

describe("Testes unitários do JsonModel", () => {
  let database;

  beforeEach(() => {
    jest.resetAllMocks();

    // Cria um banco simulado antes de cada teste
    database = {
      users: [
        {
          _id: "user123",
          name: "Ana",
          active: true,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        {
          _id: "user456",
          name: "Maria",
          active: false,
        },
      ],
      pages: [],
    };

    readDatabase.mockResolvedValue(database);

    // Executa as alterações apenas no banco simulado
    updateDatabase.mockImplementation(async (mutator) => {
      return mutator(database);
    });

    // Simula a comparação de campos durante as consultas
    matchesQuery.mockImplementation((record, query) => {
      return Object.entries(query).every(
        ([key, value]) => record[key] === value
      );
    });
  });

  // Criação e inicialização do modelo
  describe("constructor", () => {
    test("Deve gerar um identificador para um novo registro", () => {
      const model = new TestModel({
        name: "Novo Usuario",
      });

      expect(model._id).toMatch(/^[a-f0-9]{24}$/);
      expect(model.name).toBe("Novo Usuario");
    });

    test("Deve preservar um identificador existente", () => {
      const model = new TestModel({
        _id: "user123",
      });

      expect(model._id).toBe("user123");
    });

    test("Deve retornar o nome da coleção", () => {
      expect(TestModel.collectionName).toBe("users");
    });

    test("Deve permitir criar um modelo sem valores iniciais", () => {
      const model = new JsonModel("users");

      expect(model._id).toMatch(/^[a-f0-9]{24}$/);
      expect(model._collectionName).toBe("users");
    });
  });

  // Validação dos dados
  describe("validate", () => {
    test("Deve aceitar um modelo sem erros de validação", async () => {
      const model = new TestModel();

      await expect(model.validate()).resolves.toBeUndefined();
    });

    test("Deve lançar ValidationError quando houver dados inválidos", async () => {
      const model = new TestModel();

      // Simula um erro de validação
      model.getValidationErrors = jest.fn().mockReturnValue({
        name: "Nome obrigatório",
      });

      await expect(model.validate()).rejects.toMatchObject({
        name: "ValidationError",
        message: "Document validation failed",
        errors: {
          name: "Nome obrigatório",
        },
      });
    });

    test("Deve criar corretamente um erro de validação", () => {
      const errors = {
        email: "E-mail inválido",
      };

      const error = new ValidationError(errors);

      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe("ValidationError");
      expect(error.errors).toEqual(errors);
    });
  });

  // Inserção e atualização de registros
  describe("save", () => {
    test("Deve inserir um novo registro", async () => {
      const model = new TestModel({
        _id: "user789",
        name: "Joao",
      });

      const result = await model.save();

      expect(updateDatabase).toHaveBeenCalledTimes(1);

      // Verifica se o registro foi inserido
      expect(database.users).toHaveLength(3);

      expect(database.users[2]).toEqual(
        expect.objectContaining({
          _id: "user789",
          name: "Joao",
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        })
      );

      expect(result).toBe(model);
    });

    test("Deve atualizar um registro sem duplicá-lo", async () => {
      const model = new TestModel({
        _id: "user123",
        name: "Ana Atualizada",
        active: true,
      });

      await model.save();

      // A quantidade de registros deve permanecer igual
      expect(database.users).toHaveLength(2);

      expect(database.users[0]).toEqual(
        expect.objectContaining({
          _id: "user123",
          name: "Ana Atualizada",
          active: true,
        })
      );

      // Preserva a data original de criação
      expect(database.users[0].createdAt).toBe(
        "2026-01-01T00:00:00.000Z"
      );

      expect(database.users[0].updatedAt).toEqual(
        expect.any(String)
      );
    });

    test("Deve preservar uma data de criação informada", async () => {
      const model = new TestModel({
        _id: "user789",
        name: "Joao",
        createdAt: "2026-02-01T00:00:00.000Z",
      });

      await model.save();

      expect(database.users[2].createdAt).toBe(
        "2026-02-01T00:00:00.000Z"
      );
    });

    test("Deve definir uma data quando o registro antigo não possuir createdAt", async () => {
      const model = new TestModel({
        _id: "user456",
        name: "Maria Atualizada",
      });

      await model.save();

      expect(database.users[1].createdAt).toEqual(
        expect.any(String)
      );

      expect(database.users).toHaveLength(2);
    });

    test("Não deve salvar um registro inválido", async () => {
      const model = new TestModel();

      model.getValidationErrors = jest.fn().mockReturnValue({
        name: "Nome obrigatório",
      });

      await expect(model.save()).rejects.toBeInstanceOf(
        ValidationError
      );

      // Garante que dados inválidos não sejam armazenados
      expect(updateDatabase).not.toHaveBeenCalled();
      expect(database.users).toHaveLength(2);
    });

    test("Deve propagar um erro de armazenamento", async () => {
      const model = new TestModel({
        name: "Usuario Teste",
      });

      updateDatabase.mockRejectedValue(
        new Error("Falha no armazenamento")
      );

      await expect(model.save()).rejects.toThrow(
        "Falha no armazenamento"
      );
    });
  });

  // Conversão do modelo em um objeto comum
  describe("toObject", () => {
    test("Deve converter o modelo em um objeto comum", () => {
      const model = new TestModel({
        _id: "user123",
        name: "Ana",
        active: true,
      });

      expect(model.toObject()).toEqual({
        _id: "user123",
        name: "Ana",
        active: true,
      });
    });

    test("Deve ignorar campos internos e valores indefinidos", () => {
      const model = new TestModel({
        _id: "user123",
        name: "Ana",
        _internal: "informacao interna",
        email: undefined,
      });

      const result = model.toObject();

      // Campos internos não devem ser armazenados
      expect(result).not.toHaveProperty("_collectionName");
      expect(result).not.toHaveProperty("_internal");
      expect(result).not.toHaveProperty("email");

      // O identificador deve ser preservado
      expect(result._id).toBe("user123");
    });

    test("Deve criar uma cópia independente dos objetos internos", () => {
      const model = new TestModel({
        preferences: {
          theme: "dark",
        },
      });

      const result = model.toObject();

      result.preferences.theme = "light";

      // Alterar a cópia não deve modificar o modelo original
      expect(model.preferences.theme).toBe("dark");
    });
  });

  // Busca de registros por identificador
  describe("findById", () => {
    test("Deve encontrar um registro pelo identificador", async () => {
      const result = await TestModel.findById("user123");

      expect(readDatabase).toHaveBeenCalledTimes(1);
      expect(result).toBeInstanceOf(TestModel);
      expect(result.name).toBe("Ana");
    });

    test("Deve retornar null quando o registro não existir", async () => {
      const result = await TestModel.findById("inexistente");

      expect(result).toBeNull();
    });
  });

  // Busca de registros por filtro
  describe("findOne", () => {
    test("Deve encontrar um registro pelo filtro informado", async () => {
      const result = await TestModel.findOne({
        active: false,
      });

      expect(matchesQuery).toHaveBeenCalled();

      expect(result).toBeInstanceOf(TestModel);
      expect(result.name).toBe("Maria");
    });

    test("Deve retornar null quando nenhum registro corresponder", async () => {
      const result = await TestModel.findOne({
        name: "Usuario Inexistente",
      });

      expect(result).toBeNull();
    });
  });

  // Contagem de registros
  describe("countDocuments", () => {
    test("Deve contar todos os registros sem filtro", async () => {
      const result = await TestModel.countDocuments();

      expect(result).toBe(2);
    });

    test("Deve contar apenas os registros que correspondem ao filtro", async () => {
      const result = await TestModel.countDocuments({
        active: true,
      });

      expect(result).toBe(1);
    });

    test("Deve retornar zero quando nenhum registro corresponder", async () => {
      const result = await TestModel.countDocuments({
        name: "Inexistente",
      });

      expect(result).toBe(0);
    });
  });

  // Exclusão de registros por identificador
  describe("findByIdAndDelete", () => {
    test("Deve excluir e retornar o registro encontrado", async () => {
      const result = await TestModel.findByIdAndDelete(
        "user123"
      );

      expect(result).toBeInstanceOf(TestModel);
      expect(result._id).toBe("user123");

      // Verifica se apenas o registro solicitado foi removido
      expect(database.users).toHaveLength(1);
      expect(database.users[0]._id).toBe("user456");
    });

    test("Deve retornar null ao tentar excluir um registro inexistente", async () => {
      const result = await TestModel.findByIdAndDelete(
        "inexistente"
      );

      expect(result).toBeNull();

      // Nenhum registro deve ser removido
      expect(database.users).toHaveLength(2);
    });
  });

  // Exclusão de múltiplos registros por filtro
  describe("deleteMany", () => {
    test("Deve excluir apenas os registros que correspondem ao filtro", async () => {
      const result = await TestModel.deleteMany({
        active: false,
      });

      expect(result).toEqual({
        deletedCount: 1,
      });

      expect(database.users).toHaveLength(1);
      expect(database.users[0]._id).toBe("user123");
    });

    test("Não deve excluir registros quando o filtro não corresponder", async () => {
      const result = await TestModel.deleteMany({
        name: "Inexistente",
      });

      expect(result).toEqual({
        deletedCount: 0,
      });

      expect(database.users).toHaveLength(2);
    });

    test("Deve excluir todos os registros quando não houver filtro", async () => {
      const result = await TestModel.deleteMany();

      expect(result).toEqual({
        deletedCount: 2,
      });

      expect(database.users).toEqual([]);
    });
  });
});
