
const fs = require("fs");
const path = require("path");

const Page = require("../../models/page");
const User = require("../../models/user");
const pagesController = require("../../controllers/pages");

// Simula os modelos para não acessar o banco de dados real
jest.mock("../../models/page");
jest.mock("../../models/user");

describe("Testes unitários do controller de páginas", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    // Limpa as simulações dos testes anteriores
    jest.resetAllMocks();

    // Simula a requisição do usuário
    req = {
      userId: "user123",
      params: {
        pageId: "page123",
      },
      body: {},
    };

    // Simula os métodos de resposta do Express
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    // Simula o encaminhamento de erros
    next = jest.fn();

    // Simula operações com arquivos e pastas
    jest.spyOn(fs, "access").mockImplementation((dir, callback) => {
      callback(new Error("Pasta não encontrada"));
    });

    jest.spyOn(fs, "rmdirSync").mockImplementation(() => {});

    jest.spyOn(fs, "unlink").mockImplementation((file, callback) => {
      callback(null);
    });

    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaura os métodos originais
    jest.restoreAllMocks();
  });

  // ==========================================
  // GET PAGES - LISTAGEM DE PÁGINAS
  // ==========================================

  describe("getPages", () => {
    test("Deve retornar 401 quando o usuário não estiver autenticado", async () => {
      req.userId = null;

      await pagesController.getPages(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      // Garante que o banco não seja consultado
      expect(User.findById).not.toHaveBeenCalled();
    });

    test("Deve retornar 404 quando o usuário não existir", async () => {
      User.findById.mockResolvedValue(null);

      await pagesController.getPages(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );
    });

    test("Deve retornar as páginas do usuário", async () => {
      User.findById.mockResolvedValue({
        pages: ["page123", "page456"],
      });

      await pagesController.getPages(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Fetched pages successfully.",
        pages: ["page123", "page456"],
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // GET PAGE - CONSULTA DE UMA PÁGINA
  // ==========================================

  describe("getPage", () => {
    test("Deve retornar 404 quando a página não existir", async () => {
      Page.findById.mockResolvedValue(null);

      await pagesController.getPage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );
    });

    test("Deve impedir o acesso à página privada de outro usuário", async () => {
      Page.findById.mockResolvedValue({
        _id: "page123",
        creator: "outroUsuario",
      });

      await pagesController.getPage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      // Garante que os dados privados não sejam retornados
      expect(res.json).not.toHaveBeenCalled();
    });

    test("Deve permitir que o proprietário acesse sua página", async () => {
      const page = {
        _id: "page123",
        creator: "user123",
      };

      Page.findById.mockResolvedValue(page);

      await pagesController.getPage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Fetched page successfully.",
        page,
      });

      expect(next).not.toHaveBeenCalled();
    });

    test("Deve permitir que visitantes acessem páginas públicas", async () => {
      req.userId = null;

      // Uma página pública não possui proprietário
      const page = {
        _id: "page123",
        creator: null,
      };

      Page.findById.mockResolvedValue(page);

      await pagesController.getPage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Fetched page successfully.",
        page,
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // POST PAGE - CRIAÇÃO DE PÁGINAS
  // ==========================================

  describe("postPage", () => {
    test("Deve impedir a criação de página com sessão expirada", async () => {
      req.authError = true;

      await pagesController.postPage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);

      expect(res.json).toHaveBeenCalledWith({
        errCode: 401,
        message:
          "Sessão expirada. Entre novamente antes de criar uma página.",
      });

      // Garante que nenhuma página seja criada
      expect(Page).not.toHaveBeenCalled();
    });

    test("Deve criar uma página pública", async () => {
      req.userId = null;
      req.body.blocks = [];

      const save = jest.fn().mockResolvedValue({
        _id: "page123",
        blocks: [],
      });

      Page.mockImplementation(() => ({ save }));

      await pagesController.postPage(req, res, next);

      // Verifica se a página foi criada sem proprietário
      expect(Page).toHaveBeenCalledWith({
        blocks: [],
        creator: null,
      });

      expect(save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "Created page successfully.",
        pageId: "page123",
        blocks: [],
        creator: null,
      });

      expect(User.findById).not.toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    test("Deve criar uma página privada para o usuário autenticado", async () => {
      req.body.blocks = [];

      const savePage = jest.fn().mockResolvedValue({
        _id: "page123",
        blocks: [],
      });

      Page.mockImplementation(() => ({
        save: savePage,
      }));

      // Simula o proprietário da nova página
      const user = {
        pages: [],
        save: jest.fn().mockResolvedValue(undefined),
      };

      User.findById.mockResolvedValue(user);

      await pagesController.postPage(req, res, next);

      expect(Page).toHaveBeenCalledWith({
        blocks: [],
        creator: "user123",
      });

      expect(savePage).toHaveBeenCalledTimes(1);

      expect(User.findById).toHaveBeenCalledWith("user123");

      // Verifica se a página foi adicionada à lista do usuário
      expect(user.pages).toContain("page123");

      expect(user.save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "Created page successfully.",
        pageId: "page123",
        blocks: [],
        creator: "user123",
      });

      expect(next).not.toHaveBeenCalled();
    });

    test("Deve retornar 404 quando o usuário não existir", async () => {
      req.body.blocks = [];

      Page.mockImplementation(() => ({
        save: jest.fn().mockResolvedValue({
          _id: "page123",
          blocks: [],
        }),
      }));

      User.findById.mockResolvedValue(null);

      await pagesController.postPage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );

      expect(res.json).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // PUT PAGE - EDIÇÃO DE PÁGINAS
  // ==========================================

  describe("putPage", () => {
    test("Deve retornar 404 ao editar uma página inexistente", async () => {
      Page.findById.mockResolvedValue(null);

      await pagesController.putPage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );
    });

    test("Deve impedir a edição da página de outro usuário", async () => {
      const save = jest.fn();

      Page.findById.mockResolvedValue({
        _id: "page123",
        creator: "outroUsuario",
        save,
      });

      await pagesController.putPage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      // Garante que nenhuma alteração seja salva
      expect(save).not.toHaveBeenCalled();
    });

    test("Deve permitir que o proprietário edite sua página", async () => {
      req.body.blocks = [
        {
          type: "paragraph",
          content: "Texto atualizado",
        },
      ];

      const page = {
        _id: "page123",
        creator: "user123",
        blocks: [],
        save: jest.fn(),
      };

      page.save.mockResolvedValue(page);

      Page.findById.mockResolvedValue(page);

      await pagesController.putPage(req, res, next);

      // Verifica se o conteúdo foi atualizado e salvo
      expect(page.blocks).toEqual(req.body.blocks);
      expect(page.save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Updated page successfully.",
        page,
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // DELETE PAGE - EXCLUSÃO DE PÁGINAS
  // ==========================================

  describe("deletePage", () => {
    test("Deve retornar 404 ao excluir uma página inexistente", async () => {
      Page.findById.mockResolvedValue(null);

      await pagesController.deletePage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );

      // Garante que nenhuma exclusão seja realizada
      expect(Page.findByIdAndDelete).not.toHaveBeenCalled();
    });

    test("Deve impedir a exclusão da página de outro usuário", async () => {
      Page.findById.mockResolvedValue({
        _id: "page123",
        creator: "outroUsuario",
      });

      await pagesController.deletePage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      expect(Page.findByIdAndDelete).not.toHaveBeenCalled();

      expect(fs.rmdirSync).not.toHaveBeenCalled();
    });

    test("Deve retornar 404 quando o proprietário não existir", async () => {
      const page = {
        _id: "page123",
        creator: "user123",
      };

      Page.findById.mockResolvedValue(page);
      Page.findByIdAndDelete.mockResolvedValue(page);

      User.findById.mockResolvedValue(null);

      await pagesController.deletePage(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );

      expect(res.json).not.toHaveBeenCalled();
    });

    test("Deve permitir que o proprietário exclua sua página", async () => {
      const page = {
        _id: "page123",
        creator: "user123",
      };

      Page.findById.mockResolvedValue(page);
      Page.findByIdAndDelete.mockResolvedValue(page);

      const user = {
        pages: ["page123", "page456"],
        save: jest.fn().mockResolvedValue(undefined),
      };

      User.findById.mockResolvedValue(user);

      // Simula a existência da pasta de imagens
      fs.access.mockImplementation((dir, callback) => {
        callback(null);
      });

      await pagesController.deletePage(req, res, next);

      expect(Page.findByIdAndDelete).toHaveBeenCalledWith(
        "page123"
      );

      // Verifica se apenas a página excluída foi removida
      expect(user.pages).toEqual(["page456"]);

      expect(user.save).toHaveBeenCalledTimes(1);

      // Verifica a solicitação de exclusão da pasta
      expect(fs.rmdirSync).toHaveBeenCalledWith(
        "images/page123",
        { recursive: true }
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Deleted page successfully.",
      });

      expect(next).not.toHaveBeenCalled();
    });

    test("Deve permitir a exclusão de uma página pública", async () => {
      req.userId = null;

      const page = {
        _id: "page123",
        creator: null,
      };

      Page.findById.mockResolvedValue(page);
      Page.findByIdAndDelete.mockResolvedValue(page);

      await pagesController.deletePage(req, res, next);

      expect(Page.findByIdAndDelete).toHaveBeenCalledWith(
        "page123"
      );

      // Páginas públicas não possuem proprietário
      expect(User.findById).not.toHaveBeenCalled();

      // A pasta não existe, portanto não deve ser removida
      expect(fs.rmdirSync).not.toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Deleted page successfully.",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // POST IMAGE - ENVIO DE IMAGENS
  // ==========================================

  describe("postImage", () => {
    test("Deve retornar o caminho da imagem enviada", () => {
      // Simula um arquivo recebido pelo Multer
      req.file = {
        path: "images/page123/imagem.png",
      };

      pagesController.postImage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Image uploaded successfully!",
        imageUrl: "images/page123/imagem.png",
      });
    });

    test("Deve retornar erro 422 quando nenhuma imagem for enviada", () => {
      req.file = undefined;

      // A função lança o erro diretamente
      const executar = () =>
        pagesController.postImage(req, res, next);

      expect(executar).toThrow(
        expect.objectContaining({
          message: "No image file provided.",
          statusCode: 422,
        })
      );

      expect(res.json).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // DELETE IMAGE - EXCLUSÃO DE IMAGENS
  // ==========================================

  describe("deleteImage", () => {
    test("Deve solicitar a exclusão da imagem informada", () => {
      req.params.imageName = "imagem.png";

      pagesController.deleteImage(req, res, next);

      // Monta o caminho esperado da imagem
      const imagePath = path.resolve(
        __dirname,
        "../../images/imagem.png"
      );

      // Verifica a chamada sem excluir arquivos reais
      expect(fs.unlink).toHaveBeenCalledWith(
        imagePath,
        expect.any(Function)
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Deleted image successfully.",
      });
    });

    test("Deve retornar erro 422 quando o nome da imagem não for informado", () => {
      req.params.imageName = undefined;

      const executar = () =>
        pagesController.deleteImage(req, res, next);

      expect(executar).toThrow(
        expect.objectContaining({
          message: "No imageName provided.",
          statusCode: 422,
        })
      );

      // Garante que nenhum arquivo seja excluído
      expect(fs.unlink).not.toHaveBeenCalled();

      expect(res.json).not.toHaveBeenCalled();
    });
  });
});
