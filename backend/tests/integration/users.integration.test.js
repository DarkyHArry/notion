// Simula o envio de e-mails sem utilizar um serviço externo.
jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({
    messageId: "test-message"
  }),
}));

// Importa as dependências necessárias.
const request = require("supertest");
const app = require("../../app");
const User = require("../../models/user");
const transport = require("../../emails/transport");

// Importa as funções do banco de testes.
const {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} = require("../helpers/database");

// Configura o banco de dados de testes.
beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

// Limpa o histórico das chamadas simuladas.
beforeEach(() => {
  jest.clearAllMocks();
});

describe("Testes de integração de usuários", () => {

  it("permite logout sem sessao e limpa cookie invalido", async () => {
    const response = await request(app).post('/users/logout').set('Cookie', 'token=invalid');
    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'].join(';')).toMatch(/token=;/);
    expect(response.body.userId).toBeNull();
    expect((await request(app).post('/users/logout')).status).toBe(200);
  });

  it("nao cria pagina publica por acidente com token invalido ou expirado", async () => {
    const jwt = require('jsonwebtoken');
    const expired = jwt.sign({ userId: 'old-user' }, process.env.JWT_KEY, { expiresIn: -1 });
    for (const token of ['invalid', expired]) {
      const response = await request(app).post('/pages').set('Cookie', `token=${token}`)
        .send({ blocks: [{ tag: 'p', html: '', imageUrl: '' }] });
      expect(response.status).toBe(401);
      expect(response.body.errCode).toBe(401);
    }
  });

  // TESTE 01 - Cadastro com e-mail duplicado.
  it("Deve impedir o cadastro com e-mail duplicado", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    // Realiza o primeiro cadastro.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Tenta cadastrar o mesmo usuário novamente.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(422);

    // Verifica se apenas um usuário foi armazenado.
    const quantidade = await User.countDocuments();

    expect(quantidade).toBe(1);
  });

  it("aceita e normaliza e-mail com espaços nas extremidades", async () => {
    const usuario = {
      name: "Email Com Espacos",
      email: "  espacos@example.test  ",
      password: "Senha@123"
    };

    await request(app).post("/users/signup").send(usuario).expect(201);

    const usuarioSalvo = await User.findOne({ email: "espacos@example.test" });
    expect(usuarioSalvo).toBeTruthy();
  });

  it("permite cadastrar e entrar imediatamente com a mesma senha", async () => {
    const usuario = {
      name: "Conta Nova",
      email: "conta.nova@example.test",
      password: "Senha@123"
    };

    await request(app).post("/users/signup").send(usuario).expect(201);

    const login = await request(app)
      .post("/users/login")
      .send({ email: usuario.email, password: usuario.password })
      .expect(201);

    expect(login.body.message).toBe("User successfully logged in.");
    expect(login.headers["set-cookie"]).toBeDefined();
  });

  it("mantém o cadastro concluído quando o serviço de e-mail falha", async () => {
    const usuario = {
      name: "Conta Sem SMTP",
      email: "sem.smtp@example.test",
      password: "Senha@123"
    };
    transport.sendMail.mockRejectedValueOnce(new Error("SMTP indisponível"));

    await request(app).post("/users/signup").send(usuario).expect(201);

    const login = await request(app)
      .post("/users/login")
      .send({ email: usuario.email, password: usuario.password })
      .expect(201);

    expect(login.body.message).toBe("User successfully logged in.");
  });

  // TESTE 02 - Login com usuário inexistente.
  it("Deve impedir o login de um usuário inexistente", async () => {

    // Dados de um usuário não cadastrado.
    const usuario = {
      email: "inexistente@example.test",
      password: "Senha@123"
    };

    // Tenta realizar o login.
    const resposta = await request(app)
      .post("/users/login")
      .send(usuario);

    // Verifica se o usuário não foi encontrado.
    expect(resposta.status).toBe(404);

    // Verifica a mensagem de erro retornada.
    expect(resposta.body.message).toBe(
      "An user with this email could not be found."
    );
  });

  // TESTE 03 - Login com senha incorreta.
  it("Deve impedir o login com senha incorreta", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    // Cadastra o usuário no banco de testes.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Tenta realizar o login com uma senha incorreta.
    const resposta = await request(app)
      .post("/users/login")
      .send({
        email: usuario.email,
        password: "SenhaErrada@123"
      });

    // Verifica se o acesso foi negado.
    expect(resposta.status).toBe(401);
  });

  // TESTE 04 - Login com dados inválidos.
  it("Deve impedir o login com e-mail inválido", async () => {

    // Dados com formato de e-mail inválido.
    const usuario = {
      email: "email-invalido",
      password: "Senha@123"
    };

    // Tenta realizar o login com dados inválidos.
    const resposta = await request(app)
      .post("/users/login")
      .send(usuario);

    // Verifica se os dados foram rejeitados.
    expect(resposta.status).toBe(422);
  });

  // TESTE 05 - Ativação com código inválido.
  it("Deve impedir a ativação com código inválido", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    // Cadastra o usuário no banco de testes.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Tenta ativar a conta com um código inválido.
    const resposta = await request(app)
      .post("/users/activate")
      .send({
        activationToken: "codigo-invalido"
      });

    // Verifica se a ativação foi rejeitada.
    expect(resposta.status).toBe(422);

    // Verifica a mensagem de erro.
    expect(resposta.body.message).toBe(
      "The activation code is invalid."
    );

    // Consulta o usuário no banco de dados.
    const usuarioSalvo = await User.findOne({
      email: usuario.email
    });

    // Verifica se a conta permanece desativada.
    expect(usuarioSalvo.active).toBe(false);
  });

  // TESTE 06 - Solicitação de recuperação de senha.
  it("Deve permitir a solicitação de recuperação de senha", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    // Cadastra o usuário no banco de testes.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Limpa a chamada de e-mail realizada no cadastro.
    transport.sendMail.mockClear();

    // Solicita a recuperação de senha.
    const resposta = await request(app)
      .post("/users/resetToken")
      .send({
        email: usuario.email
      });

    // Verifica se a solicitação foi realizada.
    expect(resposta.status).toBe(200);

    // Consulta o usuário no banco de dados.
    const usuarioSalvo = await User.findOne({
      email: usuario.email
    });

    // Verifica se o token foi gerado.
    expect(usuarioSalvo.resetToken).toBeTruthy();

    // Verifica se o token possui uma validade futura.
    expect(usuarioSalvo.resetTokenExpiry).toBeGreaterThan(
      Date.now()
    );

    // Verifica se o envio de e-mail foi solicitado.
    expect(transport.sendMail).toHaveBeenCalledTimes(1);

    // Verifica o destinatário do e-mail simulado.
    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: usuario.email
      })
    );
  });

  // TESTE 07 - Redefinição de senha válida.
  it("Deve permitir a redefinição de senha com token válido", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    const novaSenha = "NovaSenha@456";

    // Cadastra o usuário no banco de testes.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Solicita a recuperação de senha.
    await request(app)
      .post("/users/resetToken")
      .send({
        email: usuario.email
      })
      .expect(200);

    // Consulta o usuário e o token no banco de testes.
    const usuarioSalvo = await User.findOne({
      email: usuario.email
    });

    // Redefine a senha utilizando o token válido.
    const resposta = await request(app)
      .post("/users/resetPassword")
      .send({
        password: novaSenha,
        resetToken: usuarioSalvo.resetToken
      });

    // Verifica se a senha foi alterada.
    expect(resposta.status).toBe(201);

    // Consulta os dados atualizados.
    const usuarioAtualizado = await User.findOne({
      email: usuario.email
    });

    // Verifica se o token foi invalidado.
    expect(usuarioAtualizado.resetToken).toBeNull();
    expect(usuarioAtualizado.resetTokenExpiry).toBeNull();

    // Verifica se a senha anterior não funciona mais.
    await request(app)
      .post("/users/login")
      .send({
        email: usuario.email,
        password: usuario.password
      })
      .expect(401);

    // Verifica se o login funciona com a nova senha.
    await request(app)
      .post("/users/login")
      .send({
        email: usuario.email,
        password: novaSenha
      })
      .expect(201);
  });

  // TESTE 08 - Redefinição com token expirado.
  it("Deve impedir a redefinição de senha com token expirado", async () => {

    // Dados utilizados no cadastro.
    const usuario = {
      name: "Usuario Teste",
      email: "usuario@example.test",
      password: "Senha@123"
    };

    // Cadastra o usuário no banco de testes.
    await request(app)
      .post("/users/signup")
      .send(usuario)
      .expect(201);

    // Solicita a recuperação de senha.
    await request(app)
      .post("/users/resetToken")
      .send({
        email: usuario.email
      })
      .expect(200);

    // Consulta o usuário no banco de testes.
    const usuarioSalvo = await User.findOne({
      email: usuario.email
    });

    // Simula um token que já perdeu a validade.
    usuarioSalvo.resetTokenExpiry = Date.now() - 60000;

    await usuarioSalvo.save();

    // Tenta redefinir a senha com o token expirado.
    const resposta = await request(app)
      .post("/users/resetPassword")
      .send({
        password: "NovaSenha@456",
        resetToken: usuarioSalvo.resetToken
      });

    // Verifica se a redefinição foi rejeitada.
    expect(resposta.status).toBe(422);

    // Verifica a mensagem de erro.
    expect(resposta.body.message).toBe(
      "The token is either invalid or expired."
    );

    // Verifica se a senha original continua funcionando.
    await request(app)
      .post("/users/login")
      .send({
        email: usuario.email,
        password: usuario.password
      })
      .expect(201);
  });

});
