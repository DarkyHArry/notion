
const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../../models/user");
const transport = require("../../emails/transport");
const usersController = require("../../controllers/users");

// Simula as dependências externas do controller
jest.mock("express-validator");
jest.mock("bcryptjs");
jest.mock("jsonwebtoken");
jest.mock("../../models/user");

// Impede o envio de e-mails reais durante os testes
jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn(),
}));

describe("Testes unitários do controller de usuários", () => {
  let req;
  let res;
  let next;
  let user;

  // Prepara um ambiente isolado antes de cada teste
  beforeEach(() => {
    jest.resetAllMocks();

    req = {
      userId: "user123",
      body: {
        name: "Usuario Teste",
        email: "usuario@example.com",
        password: "SenhaTeste123!",
      },
    };

    // Simula os métodos de resposta do Express
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      cookie: jest.fn().mockReturnThis(),
      clearCookie: jest.fn().mockReturnThis(),
    };

    next = jest.fn();

    // Simula um usuário existente no banco de dados
    user = {
      _id: "user123",
      name: "Usuario Teste",
      email: "usuario@example.com",
      password: "senhaHash",
      active: false,
      activationToken: "activation123",
      resetToken: "reset123",
      resetTokenExpiry: Date.now() + 3600000,
      profileImage: null,
      pages: [],
      save: jest.fn(),
    };

    user.save.mockResolvedValue(user);

    // Por padrão, os dados da requisição são válidos
    validationResult.mockReturnValue({
      isEmpty: () => true,
      array: () => [],
    });

    // Simula a geração do hash e a comparação de senhas
    bcrypt.hash.mockResolvedValue("novaSenhaHash");
    bcrypt.compare.mockResolvedValue(true);

    // Simula a geração do token JWT
    jwt.sign.mockReturnValue("tokenJWT123");

    // Simula o envio de e-mail
    transport.sendMail.mockResolvedValue({
      messageId: "email123",
    });
  });

  // Simula erros de validação dos dados
  function simularErroValidacao() {
    validationResult.mockReturnValue({
      isEmpty: () => false,
      array: () => [
        { msg: "Dados invalidos" },
      ],
    });
  }

  // ==========================================
  // SIGNUP - CADASTRO DE USUÁRIOS
  // ==========================================

  describe("signup", () => {
    test("Deve impedir o cadastro com dados inválidos", async () => {
      simularErroValidacao();

      await usersController.signup(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
        })
      );

      // Não deve consultar nem criar usuários
      expect(User.findOne).not.toHaveBeenCalled();
      expect(User).not.toHaveBeenCalled();
    });

    test("Deve impedir o cadastro com e-mail duplicado", async () => {
      User.findOne.mockResolvedValue(user);

      await usersController.signup(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
          message: "E-Mail address already exists.",
        })
      );

      expect(User).not.toHaveBeenCalled();
      expect(transport.sendMail).not.toHaveBeenCalled();
    });

    test("Deve cadastrar um novo usuário com sucesso", async () => {
      // Simula um e-mail ainda não cadastrado
      User.findOne.mockResolvedValue(null);

      User.mockImplementation((dados) => {
        Object.assign(user, dados);
        return user;
      });

      await usersController.signup(req, res, next);

      // Verifica se a senha foi transformada em hash
      expect(bcrypt.hash).toHaveBeenCalledWith(
        req.body.password,
        12
      );

      expect(User).toHaveBeenCalledWith({
        email: req.body.email,
        password: "novaSenhaHash",
        name: req.body.name,
        activationToken: expect.any(String),
      });

      expect(user.save).toHaveBeenCalledTimes(1);

      // Verifica o envio do e-mail de confirmação
      expect(transport.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: req.body.email,
          subject: "Confirm Your Email Address",
        })
      );

      expect(jwt.sign).toHaveBeenCalledWith(
        { userId: "user123" },
        process.env.JWT_KEY
      );

      // Verifica a criação do cookie de autenticação
      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "tokenJWT123",
        expect.objectContaining({
          httpOnly: true,
          maxAge: 259200000,
        })
      );

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully created.",
        userId: "user123",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // LOGIN - AUTENTICAÇÃO
  // ==========================================

  describe("login", () => {
    test("Deve impedir o login com dados inválidos", async () => {
      simularErroValidacao();

      await usersController.login(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
        })
      );

      expect(User.findOne).not.toHaveBeenCalled();
    });

    test("Deve retornar 404 quando o usuário não existir", async () => {
      User.findOne.mockResolvedValue(null);

      await usersController.login(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    test("Deve impedir o login com senha incorreta", async () => {
      User.findOne.mockResolvedValue(user);

      // Simula uma senha incorreta
      bcrypt.compare.mockResolvedValue(false);

      await usersController.login(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
          message: "Wrong password.",
        })
      );

      // Não deve gerar token nem criar sessão
      expect(jwt.sign).not.toHaveBeenCalled();
      expect(res.cookie).not.toHaveBeenCalled();
    });

    test("Deve realizar o login com sucesso", async () => {
      User.findOne.mockResolvedValue(user);

      await usersController.login(req, res, next);

      expect(bcrypt.compare).toHaveBeenCalledWith(
        req.body.password,
        user.password
      );

      expect(jwt.sign).toHaveBeenCalledWith(
        { userId: "user123" },
        process.env.JWT_KEY
      );

      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "tokenJWT123",
        expect.objectContaining({
          httpOnly: true,
          maxAge: 3600000,
        })
      );

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully logged in.",
        token: "tokenJWT123",
        userId: "user123",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // LOGOUT - ENCERRAMENTO DA SESSÃO
  // ==========================================

  describe("logout", () => {
    test("Deve encerrar a sessão do usuário autenticado", () => {
      usersController.logout(req, res, next);

      // Verifica se o cookie de autenticação foi removido
      expect(res.clearCookie).toHaveBeenCalledWith(
        "token",
        { domain: process.env.DOMAIN }
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully logged out.",
        userId: "user123",
      });
    });

    test("Deve permitir o logout sem usuário autenticado", () => {
      req.userId = null;

      usersController.logout(req, res, next);

      expect(res.clearCookie).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully logged out.",
        userId: null,
      });
    });
  });

  // ==========================================
  // GET USER - CONSULTA DO USUÁRIO
  // ==========================================

  describe("getUser", () => {
    test("Deve impedir a consulta sem autenticação", async () => {
      req.userId = null;

      User.findById.mockResolvedValue(null);

      await usersController.getUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      expect(res.json).not.toHaveBeenCalled();
    });

    test("Deve impedir a consulta de usuário inexistente", async () => {
      User.findById.mockResolvedValue(null);

      await usersController.getUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      expect(res.json).not.toHaveBeenCalled();
    });

    test("Deve retornar os dados do usuário autenticado", async () => {
      user.profileImage = "imagem.png";
      user.pages = ["page123"];

      User.findById.mockResolvedValue(user);

      await usersController.getUser(req, res, next);

      expect(User.findById).toHaveBeenCalledWith(
        "user123"
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully fetched.",
        userId: "user123",
        email: user.email,
        name: user.name,
        profileImage: "imagem.png",
        pages: ["page123"],
      });

      // Garante que a senha não seja retornada
      const resposta = res.json.mock.calls[0][0];

      expect(resposta).not.toHaveProperty("password");

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // UPDATE USER - ATUALIZAÇÃO DO PERFIL
  // ==========================================

  describe("updateUser", () => {
    test("Deve impedir a atualização com dados inválidos", async () => {
      simularErroValidacao();

      await usersController.updateUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
        })
      );

      expect(User.findById).not.toHaveBeenCalled();
    });

    test("Deve impedir a atualização de usuário inexistente", async () => {
      User.findById.mockResolvedValue(null);

      await usersController.updateUser(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 401,
        })
      );

      expect(user.save).not.toHaveBeenCalled();
    });

    test("Deve atualizar o perfil sem alterar a senha", async () => {
      req.body = {
        name: "Nome Atualizado",
        email: "novo@example.com",
      };

      user.profileImage = "imagem-antiga.png";

      User.findById.mockResolvedValue(user);

      await usersController.updateUser(req, res, next);

      expect(user.name).toBe("Nome Atualizado");
      expect(user.email).toBe("novo@example.com");

      // Mantém a senha e a imagem anteriores
      expect(user.password).toBe("senhaHash");
      expect(user.profileImage).toBe("imagem-antiga.png");

      expect(bcrypt.hash).not.toHaveBeenCalled();

      expect(user.save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully updated.",
        userId: "user123",
        name: "Nome Atualizado",
        email: "novo@example.com",
        profileImage: "imagem-antiga.png",
      });

      expect(next).not.toHaveBeenCalled();
    });

    test("Deve atualizar o perfil, a senha e a imagem", async () => {
      req.body = {
        name: "Novo Nome",
        email: "novo@example.com",
        password: "NovaSenha123!",
        profileImage: "nova-imagem.png",
      };

      User.findById.mockResolvedValue(user);

      await usersController.updateUser(req, res, next);

      // Verifica se a nova senha foi transformada em hash
      expect(bcrypt.hash).toHaveBeenCalledWith(
        "NovaSenha123!",
        12
      );

      expect(user.password).toBe("novaSenhaHash");
      expect(user.name).toBe("Novo Nome");
      expect(user.email).toBe("novo@example.com");
      expect(user.profileImage).toBe("nova-imagem.png");

      expect(user.save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "User successfully updated.",
        userId: "user123",
        name: "Novo Nome",
        email: "novo@example.com",
        profileImage: "nova-imagem.png",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // GET RESET TOKEN - RECUPERAÇÃO DE SENHA
  // ==========================================

  describe("getResetToken", () => {
    test("Deve impedir a recuperação com dados inválidos", async () => {
      simularErroValidacao();

      await usersController.getResetToken(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
        })
      );

      expect(transport.sendMail).not.toHaveBeenCalled();
    });

    test("Deve retornar 404 quando o e-mail não existir", async () => {
      User.findOne.mockResolvedValue(null);

      await usersController.getResetToken(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 404,
        })
      );

      expect(transport.sendMail).not.toHaveBeenCalled();
    });

    test("Deve gerar e enviar o token de recuperação", async () => {
      User.findOne.mockResolvedValue(user);

      // Fixa o horário para testar a validade do token
      const agora = Date.now();

      const relogio = jest
        .spyOn(Date, "now")
        .mockReturnValue(agora);

      try {
        await usersController.getResetToken(req, res, next);

        // O token possui 40 caracteres hexadecimais
        expect(user.resetToken).toMatch(/^[a-f0-9]{40}$/);

        // Verifica se o token expira após uma hora
        expect(user.resetTokenExpiry).toBe(
          agora + 3600000
        );

        expect(user.save).toHaveBeenCalledTimes(1);

        expect(transport.sendMail).toHaveBeenCalledWith(
          expect.objectContaining({
            to: user.email,
            subject: "Your Password Reset Token",
          })
        );

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
          message:
            "Password Reset successfully requested! Check your inbox.",
        });

        expect(next).not.toHaveBeenCalled();
      } finally {
        // Restaura o relógio original mesmo se o teste falhar
        relogio.mockRestore();
      }
    });
  });

  // ==========================================
  // RESET PASSWORD - REDEFINIÇÃO DE SENHA
  // ==========================================

  describe("resetPassword", () => {
    test("Deve impedir a redefinição com dados inválidos", async () => {
      simularErroValidacao();

      await usersController.resetPassword(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
        })
      );

      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    test("Deve impedir a redefinição com token inválido ou expirado", async () => {
      req.body.resetToken = "token-invalido";

      User.findOne.mockResolvedValue(null);

      await usersController.resetPassword(req, res, next);

      // Verifica se a consulta considera a validade do token
      expect(User.findOne).toHaveBeenCalledWith({
        resetToken: "token-invalido",
        resetTokenExpiry: {
          $gt: expect.any(Number),
        },
      });

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
          message: "The token is either invalid or expired.",
        })
      );

      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(user.save).not.toHaveBeenCalled();
      expect(res.cookie).not.toHaveBeenCalled();
    });

    test("Deve redefinir a senha com um token válido", async () => {
      req.body.resetToken = "reset123";
      req.body.password = "NovaSenha123!";

      User.findOne.mockResolvedValue(user);

      await usersController.resetPassword(req, res, next);

      expect(bcrypt.hash).toHaveBeenCalledWith(
        "NovaSenha123!",
        12
      );

      expect(user.password).toBe("novaSenhaHash");

      // Impede a reutilização do token de recuperação
      expect(user.resetToken).toBeNull();
      expect(user.resetTokenExpiry).toBeNull();

      expect(user.save).toHaveBeenCalledTimes(1);

      expect(jwt.sign).toHaveBeenCalledWith(
        { userId: "user123" },
        process.env.JWT_KEY
      );

      expect(res.cookie).toHaveBeenCalledWith(
        "token",
        "tokenJWT123",
        expect.objectContaining({
          httpOnly: true,
          maxAge: 3600000,
        })
      );

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "Password successfully changed.",
        token: "tokenJWT123",
        userId: "user123",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // ACTIVATE ACCOUNT - ATIVAÇÃO DA CONTA
  // ==========================================

  describe("activateAccount", () => {
    test("Deve impedir a ativação com token inválido", async () => {
      req.body.activationToken = "token-invalido";

      User.findOne.mockResolvedValue(null);

      await usersController.activateAccount(req, res, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 422,
          message: "The activation code is invalid.",
        })
      );

      expect(user.save).not.toHaveBeenCalled();
    });

    test("Deve ativar a conta com um token válido", async () => {
      req.body.activationToken = "activation123";

      User.findOne.mockResolvedValue(user);

      await usersController.activateAccount(req, res, next);

      expect(User.findOne).toHaveBeenCalledWith({
        active: false,
        activationToken: "activation123",
      });

      // Verifica a ativação e a remoção do token utilizado
      expect(user.active).toBe(true);
      expect(user.activationToken).toBeNull();

      expect(user.save).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "Account successfully activated.",
        userId: "user123",
      });

      expect(next).not.toHaveBeenCalled();
    });
  });
});
