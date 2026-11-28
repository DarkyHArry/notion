
// Simula o envio de e-mails sem utilizar um serviço externo
jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({
    messageId: "test-message",
  }),
}));

const request = require("supertest");
const app = require("../../app");
const User = require("../../models/user");
const Page = require("../../models/page");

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

describe("Jornada de persistência de dados entre sessões", () => {
  it("Deve manter as páginas e seus conteúdos após encerrar e iniciar uma nova sessão", async () => {
    // Cria a primeira sessão do usuário
    const primeiraSessao = request.agent(app);

    const email = "persistence@example.test";
    const password = "Senha@123";

    // Realiza o cadastro
    const cadastro = await primeiraSessao
      .post("/users/signup")
      .send({
        name: "Usuario Persistencia",
        email,
        password,
      })
      .expect(201);

    const userId = cadastro.body.userId;

    // Consulta o usuário cadastrado
    const usuario = await User.findById(userId);

    expect(usuario).not.toBeNull();

    // Ativa a conta
    await primeiraSessao
      .post("/users/activate")
      .send({
        activationToken: usuario.activationToken,
      })
      .expect(201);

    // Cria a primeira página
    const primeiraPagina = await primeiraSessao
      .post("/pages")
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Anotacoes de estudos",
          },
          {
            tag: "p",
            html: "Estudar qualidade de software",
          },
        ],
      })
      .expect(201);

    const primeiraPaginaId = primeiraPagina.body.pageId;

    // Cria a segunda página
    const segundaPagina = await primeiraSessao
      .post("/pages")
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Planejamento semanal",
          },
        ],
      })
      .expect(201);

    const segundaPaginaId = segundaPagina.body.pageId;

    // Atualiza o conteúdo da primeira página
    await primeiraSessao
      .put(`/pages/${primeiraPaginaId}`)
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Anotacoes de estudos",
          },
          {
            tag: "p",
            html: "Estudar testes unitarios e de integracao",
          },
        ],
      })
      .expect(200);

    // Consulta as páginas armazenadas no banco
    const primeiraPaginaSalva = await Page.findById(
      primeiraPaginaId
    );

    const segundaPaginaSalva = await Page.findById(
      segundaPaginaId
    );

    expect(primeiraPaginaSalva).not.toBeNull();
    expect(segundaPaginaSalva).not.toBeNull();

    expect(primeiraPaginaSalva.creator).toBe(userId);
    expect(segundaPaginaSalva.creator).toBe(userId);

    // Encerra a primeira sessão
    await primeiraSessao
      .post("/users/logout")
      .expect(200);

    // Verifica se o acesso foi encerrado
    await primeiraSessao
      .get("/pages")
      .expect(401);

    await primeiraSessao
      .get(`/pages/${primeiraPaginaId}`)
      .expect(401);

    // Cria uma nova sessão independente
    const segundaSessao = request.agent(app);

    // Confirma que a nova sessão ainda não está autenticada
    await segundaSessao
      .get("/pages")
      .expect(401);

    // Realiza um novo login
    await segundaSessao
      .post("/users/login")
      .send({
        email,
        password,
      })
      .expect(201);

    // Verifica se o usuário acessou a mesma conta
    const conta = await segundaSessao
      .get("/users/account")
      .expect(200);

    expect(conta.body).toMatchObject({
      userId,
      email,
      name: "Usuario Persistencia",
    });

    // Recupera a lista de páginas
    const listagem = await segundaSessao
      .get("/pages")
      .expect(200);

    // Verifica se as duas páginas continuam disponíveis
    expect(listagem.body.pages).toHaveLength(2);

    expect(listagem.body.pages).toEqual(
      expect.arrayContaining([
        primeiraPaginaId,
        segundaPaginaId,
      ])
    );

    // Recupera a primeira página
    const primeiraPaginaRecuperada = await segundaSessao
      .get(`/pages/${primeiraPaginaId}`)
      .expect(200);

    // Verifica se o conteúdo atualizado foi preservado
    expect(
      primeiraPaginaRecuperada.body.page.blocks
    ).toEqual(
      primeiraPaginaSalva.blocks
    );

    expect(
      primeiraPaginaRecuperada.body.page.blocks[1].html
    ).toBe(
      "Estudar testes unitarios e de integracao"
    );

    // Recupera a segunda página
    const segundaPaginaRecuperada = await segundaSessao
      .get(`/pages/${segundaPaginaId}`)
      .expect(200);

    expect(
      segundaPaginaRecuperada.body.page.blocks
    ).toEqual(
      segundaPaginaSalva.blocks
    );

    // Confirma que os dados permanecem intactos no banco
    const primeiraPaginaFinal = await Page.findById(
      primeiraPaginaId
    );

    const segundaPaginaFinal = await Page.findById(
      segundaPaginaId
    );

    expect(primeiraPaginaFinal.toObject()).toEqual(
      primeiraPaginaSalva.toObject()
    );

    expect(segundaPaginaFinal.toObject()).toEqual(
      segundaPaginaSalva.toObject()
    );

    // Verifica se as páginas continuam vinculadas ao usuário
    const usuarioFinal = await User.findById(userId);

    expect(usuarioFinal.pages).toHaveLength(2);

    expect(usuarioFinal.pages).toEqual(
      expect.arrayContaining([
        primeiraPaginaId,
        segundaPaginaId,
      ])
    );

    // Encerra a segunda sessão
    await segundaSessao
      .post("/users/logout")
      .expect(200);

    // Confirma que o acesso privado foi encerrado
    await segundaSessao
      .get(`/pages/${primeiraPaginaId}`)
      .expect(401);
  });
});
