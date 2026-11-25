jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({ messageId: "test-message" }),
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

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

describe("complete account and notes journey", () => {
  it("registers, activates, signs in, and manages a persisted page", async () => {
    const user = request.agent(app);
    const email = "journey@example.test";
    const password = "strong-pass";

    const signup = await user
      .post("/users/signup")
      .send({ email, password, name: "Journey User" })
      .expect(201);
    const storedUser = await User.findById(signup.body.userId);

    await user
      .post("/users/activate")
      .send({ activationToken: storedUser.activationToken })
      .expect(201);
    await user.post("/users/logout").expect(200);
    await user.post("/users/login").send({ email, password }).expect(201);

    const account = await user.get("/users/account").expect(200);
    expect(account.body).toMatchObject({
      userId: signup.body.userId,
      email,
      name: "Journey User",
    });

    const created = await user
      .post("/pages")
      .send({ blocks: [{ tag: "h1", html: "Meu caderno" }] })
      .expect(201);
    const pageId = created.body.pageId;

    const pages = await user.get("/pages").expect(200);
    expect(pages.body.pages).toContain(pageId);
    const loadedPage = await user.get(`/pages/${pageId}`).expect(200);
    expect(loadedPage.body.page.blocks[0].html).toBe("Meu caderno");

    await user
      .put(`/pages/${pageId}`)
      .send({ blocks: [{ tag: "p", html: "Notas atualizadas" }] })
      .expect(200);
    await user.delete(`/pages/${pageId}`).expect(200);

    await expect(Page.findById(pageId)).resolves.toBeNull();
    const finalUser = await User.findById(signup.body.userId);
    expect(finalUser.pages).toHaveLength(0);
  });
});
