// Simula o envio de e-mails.
jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({
    messageId: "test-message"
  }),
}));

const request = require("supertest");
const app = require("../../app");
const Page = require("../../models/page");
const User = require("../../models/user");

const {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} = require("../helpers/database");

// Configuração do banco de testes.
beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

describe("complete account and notes journey", () => {
  it("registers, activates, signs in, and manages a persisted page", async () => {

    // Cria uma sessão para manter os cookies.
    const user = request.agent(app);

    const email = "journey@example.test";
    const password = "strong-pass";

    // Cadastra o usuário.
    const signup = await user
      .post("/users/signup")
      .send({
        email,
        password,
        name: "Journey User"
      })
      .expect(201);

    // Busca o usuário cadastrado no banco.
    const storedUser = await User.findById(signup.body.userId);

    // Ativa a conta.
    await user
      .post("/users/activate")
      .send({
        activationToken: storedUser.activationToken
      })
      .expect(201);

    // Realiza o logout.
    await user
      .post("/users/logout")
      .expect(200);

    // Realiza o login.
    await user
      .post("/users/login")
      .send({ email, password })
      .expect(201);

    // Consulta os dados da conta.
    const account = await user
      .get("/users/account")
      .expect(200);

    expect(account.body).toMatchObject({
      userId: signup.body.userId,
      email,
      name: "Journey User",
    });

    // Cria uma página.
    const created = await user
      .post("/pages")
      .send({
        blocks: [
          { tag: "h1", html: "Meu caderno" }
        ]
      })
      .expect(201);

    const pageId = created.body.pageId;

    // Verifica se a página aparece na listagem.
    const pages = await user
      .get("/pages")
      .expect(200);

    expect(pages.body.pages).toContain(pageId);

    // Consulta o conteúdo da página.
    const loadedPage = await user
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(loadedPage.body.page.blocks[0].html)
      .toBe("Meu caderno");

    // Atualiza o conteúdo da página.
    await user
      .put(`/pages/${pageId}`)
      .send({
        blocks: [
          { tag: "p", html: "Notas atualizadas" }
        ]
      })
      .expect(200);

    // NOVO: consulta a página após a atualização.
    const updatedPage = await user
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(updatedPage.body.page.blocks[0].html)
      .toBe("Notas atualizadas");

    expect(updatedPage.body.page.blocks[0].tag)
      .toBe("p");

    // NOVO: confirma a atualização no banco.
    const savedPage = await Page.findById(pageId);

    expect(savedPage).not.toBeNull();

    expect(savedPage.blocks[0].html)
      .toBe("Notas atualizadas");

    expect(savedPage.blocks[0].tag)
      .toBe("p");

    // Exclui a página.
    await user
      .delete(`/pages/${pageId}`)
      .expect(200);

    // Confirma a exclusão no banco.
    await expect(Page.findById(pageId))
      .resolves.toBeNull();

    // Verifica se o usuário não possui mais páginas.
    const finalUser = await User.findById(signup.body.userId);

    expect(finalUser.pages).toHaveLength(0);
  });
});