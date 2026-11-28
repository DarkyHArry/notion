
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

// Cria e autentica um usuário com a conta ativada
const criarUsuario = async (email) => {
  const agent = request.agent(app);

  const cadastro = await agent
    .post("/users/signup")
    .send({
      name: "Usuario Teste",
      email,
      password: "Senha@123",
    })
    .expect(201);

  const usuario = await User.findById(cadastro.body.userId);

  await agent
    .post("/users/activate")
    .send({
      activationToken: usuario.activationToken,
    })
    .expect(201);

  return {
    agent,
    userId: usuario._id.toString(),
  };
};

// Cria uma página privada para o usuário autenticado
const criarPaginaPrivada = async (agent) => {
  const resposta = await agent
    .post("/pages")
    .send({
      blocks: [
        {
          tag: "p",
          html: "Conteudo privado original",
        },
      ],
    })
    .expect(201);

  return resposta.body.pageId;
};

describe("Testes de integração das permissões de páginas", () => {
  const paginaInexistente = "000000000000000000000000";

  // Listagem sem autenticação
  it("Deve impedir a listagem de páginas sem autenticação", async () => {
    const resposta = await request(app)
      .get("/pages")
      .expect(401);

    expect(resposta.body.errCode).toBe(401);
  });

  // Busca de uma página inexistente
  it("Deve retornar 404 ao buscar uma página inexistente", async () => {
    const { agent } = await criarUsuario(
      "owner@example.test"
    );

    const resposta = await agent
      .get(`/pages/${paginaInexistente}`)
      .expect(404);

    expect(resposta.body.message).toBe(
      "Could not find page by id."
    );
  });

  // Atualização de uma página inexistente
  it("Deve retornar 404 ao atualizar uma página inexistente", async () => {
    const { agent } = await criarUsuario(
      "owner@example.test"
    );

    const resposta = await agent
      .put(`/pages/${paginaInexistente}`)
      .send({
        blocks: [
          {
            tag: "p",
            html: "Novo conteudo",
          },
        ],
      })
      .expect(404);

    expect(resposta.body.message).toBe(
      "Could not find page by id."
    );

    // A atualização não deve criar uma nova página
    expect(await Page.countDocuments()).toBe(0);
  });

  // Exclusão de uma página inexistente
  it("Deve retornar 404 ao excluir uma página inexistente", async () => {
    const { agent } = await criarUsuario(
      "owner@example.test"
    );

    const resposta = await agent
      .delete(`/pages/${paginaInexistente}`)
      .expect(404);

    expect(resposta.body.message).toBe(
      "Could not find page by id."
    );
  });

  // Acesso à página privada de outro usuário
  it("Deve impedir o acesso à página privada de outro usuário", async () => {
    const proprietario = await criarUsuario(
      "owner@example.test"
    );

    const outroUsuario = await criarUsuario(
      "other@example.test"
    );

    const pageId = await criarPaginaPrivada(
      proprietario.agent
    );

    // Outro usuário não pode acessar a página
    await outroUsuario.agent
      .get(`/pages/${pageId}`)
      .expect(401);

    // O proprietário continua tendo acesso
    await proprietario.agent
      .get(`/pages/${pageId}`)
      .expect(200);
  });

  // Atualização sem permissão
  it("Deve impedir a atualização da página privada de outro usuário", async () => {
    const proprietario = await criarUsuario(
      "owner@example.test"
    );

    const outroUsuario = await criarUsuario(
      "other@example.test"
    );

    const pageId = await criarPaginaPrivada(
      proprietario.agent
    );

    const resposta = await outroUsuario.agent
      .put(`/pages/${pageId}`)
      .send({
        blocks: [
          {
            tag: "p",
            html: "Alteracao nao autorizada",
          },
        ],
      })
      .expect(401);

    expect(resposta.body.errCode).toBe(401);
  });

  // Exclusão sem permissão
  it("Deve impedir a exclusão da página privada de outro usuário", async () => {
    const proprietario = await criarUsuario(
      "owner@example.test"
    );

    const outroUsuario = await criarUsuario(
      "other@example.test"
    );

    const pageId = await criarPaginaPrivada(
      proprietario.agent
    );

    const resposta = await outroUsuario.agent
      .delete(`/pages/${pageId}`)
      .expect(401);

    expect(resposta.body.errCode).toBe(401);
  });

  // Preservação dos dados após uma atualização negada
  it("Deve preservar os dados após uma tentativa de atualização não autorizada", async () => {
    const proprietario = await criarUsuario(
      "owner@example.test"
    );

    const outroUsuario = await criarUsuario(
      "other@example.test"
    );

    const pageId = await criarPaginaPrivada(
      proprietario.agent
    );

    const paginaOriginal = await Page.findById(pageId);

    await outroUsuario.agent
      .put(`/pages/${pageId}`)
      .send({
        blocks: [
          {
            tag: "p",
            html: "Conteudo alterado sem permissao",
          },
        ],
      })
      .expect(401);

    // Consulta novamente a página no banco de dados
    const paginaSalva = await Page.findById(pageId);

    expect(paginaSalva).not.toBeNull();

    // Verifica se os dados originais foram preservados
    expect(paginaSalva.toObject()).toEqual(
      paginaOriginal.toObject()
    );

    expect(paginaSalva.creator).toBe(
      proprietario.userId
    );
  });

  // Preservação da página após uma exclusão negada
  it("Deve preservar a página após uma tentativa de exclusão não autorizada", async () => {
    const proprietario = await criarUsuario(
      "owner@example.test"
    );

    const outroUsuario = await criarUsuario(
      "other@example.test"
    );

    const pageId = await criarPaginaPrivada(
      proprietario.agent
    );

    const paginaOriginal = await Page.findById(pageId);

    await outroUsuario.agent
      .delete(`/pages/${pageId}`)
      .expect(401);

    // Verifica se a página continua armazenada
    const paginaSalva = await Page.findById(pageId);

    expect(paginaSalva).not.toBeNull();

    expect(paginaSalva.toObject()).toEqual(
      paginaOriginal.toObject()
    );

    // Verifica se a página continua vinculada ao proprietário
    const usuarioSalvo = await User.findById(
      proprietario.userId
    );

    expect(usuarioSalvo.pages).toContain(pageId);

    // Verifica se o proprietário ainda consegue acessar a página
    await proprietario.agent
      .get(`/pages/${pageId}`)
      .expect(200);
  });

  // Isolamento das páginas entre usuários
  it("Deve listar apenas as páginas pertencentes ao usuário autenticado", async () => {
    const primeiroUsuario = await criarUsuario(
      "first@example.test"
    );

    const segundoUsuario = await criarUsuario(
      "second@example.test"
    );

    const primeiraPagina = await criarPaginaPrivada(
      primeiroUsuario.agent
    );

    const segundaPagina = await criarPaginaPrivada(
      segundoUsuario.agent
    );

    const primeiraResposta = await primeiroUsuario.agent
      .get("/pages")
      .expect(200);

    const segundaResposta = await segundoUsuario.agent
      .get("/pages")
      .expect(200);

    // Cada usuário deve visualizar somente suas próprias páginas
    expect(primeiraResposta.body.pages).toEqual([
      primeiraPagina,
    ]);

    expect(segundaResposta.body.pages).toEqual([
      segundaPagina,
    ]);
  });
});
