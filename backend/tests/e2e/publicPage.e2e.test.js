
// Simula o envio de e-mails sem utilizar um serviço externo
jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({
    messageId: "test-message",
  }),
}));

const request = require("supertest");
const app = require("../../app");
const Page = require("../../models/page");
const User = require("../../models/user");

// Importa as funções do banco de testes
const {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} = require("../helpers/database");

// Configura e limpa o banco de dados de testes
beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

beforeEach(() => {
  jest.clearAllMocks();
});

describe("Jornada completa de uma página pública", () => {
  it("Deve permitir criar, compartilhar, editar e excluir uma página pública sem autenticação", async () => {
    // Cria duas sessões independentes sem autenticação
    const primeiroVisitante = request.agent(app);
    const segundoVisitante = request.agent(app);

    // Confirma que os visitantes não estão autenticados
    await primeiroVisitante
      .get("/pages")
      .expect(401);

    await segundoVisitante
      .get("/pages")
      .expect(401);

    // Cria uma página pública
    const paginaCriada = await primeiroVisitante
      .post("/pages")
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Anotacoes compartilhadas",
          },
          {
            tag: "p",
            html: "Conteudo publico original",
          },
        ],
      })
      .expect(201);

    const pageId = paginaCriada.body.pageId;

    // Verifica se a página foi criada sem proprietário
    expect(pageId).toBeTruthy();
    expect(paginaCriada.body.creator).toBeNull();

    // Confirma a criação no banco de dados
    const paginaOriginal = await Page.findById(pageId);

    expect(paginaOriginal).not.toBeNull();
    expect(paginaOriginal.creator).toBeNull();

    expect(paginaOriginal.blocks[0].html).toBe(
      "Anotacoes compartilhadas"
    );

    expect(paginaOriginal.blocks[1].html).toBe(
      "Conteudo publico original"
    );

    // O primeiro visitante acessa a página criada
    const primeiraConsulta = await primeiroVisitante
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(primeiraConsulta.body.page.blocks).toEqual(
      paginaOriginal.blocks
    );

    // O segundo visitante acessa a mesma página
    const segundaConsulta = await segundoVisitante
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(segundaConsulta.body.page.blocks).toEqual(
      paginaOriginal.blocks
    );

    // O segundo visitante atualiza o conteúdo
    await segundoVisitante
      .put(`/pages/${pageId}`)
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Anotacoes compartilhadas",
          },
          {
            tag: "p",
            html: "Conteudo atualizado pelo segundo visitante",
          },
        ],
      })
      .expect(200);

    // Confirma que a atualização foi armazenada
    const paginaAtualizada = await Page.findById(pageId);

    expect(paginaAtualizada).not.toBeNull();
    expect(paginaAtualizada.creator).toBeNull();

    expect(paginaAtualizada.blocks[1].html).toBe(
      "Conteudo atualizado pelo segundo visitante"
    );

    // O primeiro visitante consulta o conteúdo atualizado
    const consultaAtualizada = await primeiroVisitante
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(consultaAtualizada.body.page.blocks).toEqual(
      paginaAtualizada.blocks
    );

    // Cria uma terceira sessão independente
    const terceiroVisitante = request.agent(app);

    // Confirma que a página continua disponível
    const paginaRecuperada = await terceiroVisitante
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(paginaRecuperada.body.page.blocks).toEqual(
      paginaAtualizada.blocks
    );

    // Verifica se nenhum usuário foi cadastrado durante a jornada
    expect(await User.countDocuments()).toBe(0);

    // O segundo visitante exclui a página pública
    await segundoVisitante
      .delete(`/pages/${pageId}`)
      .expect(200);

    // Confirma a exclusão no banco de dados
    await expect(
      Page.findById(pageId)
    ).resolves.toBeNull();

    // Verifica se a página não está mais disponível
    await primeiroVisitante
      .get(`/pages/${pageId}`)
      .expect(404);

    await terceiroVisitante
      .get(`/pages/${pageId}`)
      .expect(404);

    // Confirma que não existem páginas restantes
    expect(await Page.countDocuments()).toBe(0);

    // Confirma que nenhum usuário foi criado
    expect(await User.countDocuments()).toBe(0);
  });
});
