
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
const transport = require("../../emails/transport");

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

describe("Jornada completa de recuperação de senha", () => {
  it("Deve recuperar a senha e manter o acesso aos dados da conta", async () => {
    // Cria uma sessão para manter os cookies
    const usuario = request.agent(app);

    const email = "recovery@example.test";
    const senhaOriginal = "Senha@123";
    const novaSenha = "NovaSenha@456";

    // Realiza o cadastro
    const cadastro = await usuario
      .post("/users/signup")
      .send({
        name: "Usuario Recuperacao",
        email,
        password: senhaOriginal,
      })
      .expect(201);

    const userId = cadastro.body.userId;

    // Consulta o usuário cadastrado no banco
    const usuarioCadastrado = await User.findById(userId);

    expect(usuarioCadastrado).not.toBeNull();

    // Ativa a conta
    await usuario
      .post("/users/activate")
      .send({
        activationToken: usuarioCadastrado.activationToken,
      })
      .expect(201);

    // Cria uma página antes da recuperação de senha
    const paginaCriada = await usuario
      .post("/pages")
      .send({
        blocks: [
          {
            tag: "h1",
            html: "Minhas anotacoes importantes",
          },
        ],
      })
      .expect(201);

    const pageId = paginaCriada.body.pageId;

    // Confirma que a página foi armazenada
    const paginaOriginal = await Page.findById(pageId);

    expect(paginaOriginal).not.toBeNull();
    expect(paginaOriginal.creator).toBe(userId);

    // Encerra a sessão atual
    await usuario
      .post("/users/logout")
      .expect(200);

    // Confirma que a página privada não pode ser acessada
    await usuario
      .get(`/pages/${pageId}`)
      .expect(401);

    // Limpa o histórico de envio de e-mails
    transport.sendMail.mockClear();

    // Solicita a recuperação de senha
    await usuario
      .post("/users/resetToken")
      .send({ email })
      .expect(200);

    // Consulta o token gerado no banco
    const usuarioComToken = await User.findById(userId);

    expect(usuarioComToken.resetToken).toBeTruthy();

    expect(usuarioComToken.resetTokenExpiry)
      .toBeGreaterThan(Date.now());

    // Verifica se o envio do e-mail foi solicitado
    expect(transport.sendMail).toHaveBeenCalledTimes(1);

    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: email,
      })
    );

    const tokenRecuperacao = usuarioComToken.resetToken;

    // Redefine a senha utilizando o token válido
    await usuario
      .post("/users/resetPassword")
      .send({
        password: novaSenha,
        resetToken: tokenRecuperacao,
      })
      .expect(201);

    // Verifica se o token foi invalidado após o uso
    const usuarioAtualizado = await User.findById(userId);

    expect(usuarioAtualizado.resetToken).toBeNull();
    expect(usuarioAtualizado.resetTokenExpiry).toBeNull();

    // Impede a reutilização do mesmo token
    await usuario
      .post("/users/resetPassword")
      .send({
        password: "OutraSenha@789",
        resetToken: tokenRecuperacao,
      })
      .expect(422);

    // Cria uma nova sessão para testar o login
    const novaSessao = request.agent(app);

    // Verifica se a senha antiga deixou de funcionar
    await novaSessao
      .post("/users/login")
      .send({
        email,
        password: senhaOriginal,
      })
      .expect(401);

    // Realiza o login com a nova senha
    await novaSessao
      .post("/users/login")
      .send({
        email,
        password: novaSenha,
      })
      .expect(201);

    // Confirma que o usuário recuperou a mesma conta
    const conta = await novaSessao
      .get("/users/account")
      .expect(200);

    expect(conta.body).toMatchObject({
      userId,
      email,
      name: "Usuario Recuperacao",
    });

    // Verifica se a página anterior continua na listagem
    const paginas = await novaSessao
      .get("/pages")
      .expect(200);

    expect(paginas.body.pages).toContain(pageId);

    // Recupera o conteúdo da página criada anteriormente
    const paginaRecuperada = await novaSessao
      .get(`/pages/${pageId}`)
      .expect(200);

    expect(paginaRecuperada.body.page.blocks[0].html)
      .toBe("Minhas anotacoes importantes");

    // Confirma que os dados originais foram preservados
    const paginaSalva = await Page.findById(pageId);

    expect(paginaSalva).not.toBeNull();

    expect(paginaSalva.toObject()).toEqual(
      paginaOriginal.toObject()
    );

    // Verifica se a página continua vinculada à conta
    const usuarioFinal = await User.findById(userId);

    expect(usuarioFinal.pages).toContain(pageId);
    expect(usuarioFinal.active).toBe(true);

    // Encerra a sessão após concluir a jornada
    await novaSessao
      .post("/users/logout")
      .expect(200);

    // Confirma que o acesso privado foi encerrado
    await novaSessao
      .get(`/pages/${pageId}`)
      .expect(401);
  });
});
