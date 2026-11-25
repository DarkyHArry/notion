jest.mock("../../emails/transport", () => ({
  sendMail: jest.fn().mockResolvedValue({ messageId: "test-message" }),
}));

const request = require("supertest");
const app = require("../../app");
const Page = require("../../models/page");
const User = require("../../models/user");
const transport = require("../../emails/transport");
const {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} = require("../helpers/database");

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(disconnectTestDatabase);

const createActivatedUser = async (email = "owner@example.test") => {
  const agent = request.agent(app);
  const signup = await agent
    .post("/users/signup")
    .send({ email, password: "valid-pass", name: "Owner" })
    .expect(201);
  const user = await User.findById(signup.body.userId);

  await agent
    .post("/users/activate")
    .send({ activationToken: user.activationToken })
    .expect(201);

  return { agent, userId: user._id.toString() };
};

describe("page API and persistence", () => {
  it("rejects invalid registration input before storing a user", async () => {
    await request(app)
      .post("/users/signup")
      .send({ email: "not-an-email", password: "123", name: " " })
      .expect(422);

    await expect(User.countDocuments()).resolves.toBe(0);
  });

  it("creates, reads, updates, and deletes an owner's page", async () => {
    const { agent, userId } = await createActivatedUser();
    const initialBlocks = [{ tag: "h1", html: "Notas de projeto" }];
    const created = await agent
      .post("/pages")
      .send({ blocks: initialBlocks })
      .expect(201);
    const pageId = created.body.pageId;

    expect(created.body.creator).toBe(userId);
    const storedPage = await Page.findById(pageId);
    expect(storedPage.toObject()).toMatchObject({
      blocks: [expect.objectContaining({ tag: "h1", html: "Notas de projeto" })],
    });

    await request(app).get(`/pages/${pageId}`).expect(401);
    await agent.get(`/pages/${pageId}`).expect(200);
    await agent.get("/pages").expect(200).then((response) => {
      expect(response.body.pages).toContain(pageId);
    });

    const updatedBlocks = [{ tag: "p", html: "Conteúdo revisado" }];
    await agent
      .put(`/pages/${pageId}`)
      .send({ blocks: updatedBlocks })
      .expect(200);
    const updatedPage = await Page.findById(pageId);
    expect(updatedPage.toObject()).toMatchObject({
      blocks: [expect.objectContaining({ html: "Conteúdo revisado" })],
    });

    await agent.delete(`/pages/${pageId}`).expect(200);
    await expect(Page.findById(pageId)).resolves.toBeNull();
    const owner = await User.findById(userId);
    expect(owner.pages).toHaveLength(0);
  });

  it("allows guests to create and edit public pages", async () => {
    const blocks = [{ tag: "p", html: "Página pública" }];
    const created = await request(app)
      .post("/pages")
      .send({ blocks })
      .expect(201);
    const pageId = created.body.pageId;

    await request(app).get(`/pages/${pageId}`).expect(200);
    await request(app)
      .put(`/pages/${pageId}`)
      .send({ blocks: [{ tag: "p", html: "Atualização pública" }] })
      .expect(200);
    const storedPage = await Page.findById(pageId);
    expect(storedPage.toObject()).toMatchObject({
      creator: null,
      blocks: [expect.objectContaining({ html: "Atualização pública" })],
    });

    await request(app).delete(`/pages/${pageId}`).expect(200);
    await expect(Page.findById(pageId)).resolves.toBeNull();
  });

  it("sends activation mail without contacting an external mail service", async () => {
    await request(app)
      .post("/users/signup")
      .send({ email: "mail@example.test", password: "valid-pass", name: "Mail" })
      .expect(201);

    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "mail@example.test",
        subject: "Confirm Your Email Address",
      })
    );
  });

  it("requires a long password with a special character during signup", async () => {
    await request(app)
      .post("/users/signup")
      .send({ email: "weak@example.test", password: "abcdefgh", name: "Weak" })
      .expect(422);

    await request(app)
      .post("/users/signup")
      .send({ email: "short@example.test", password: "Abc!123", name: "Short" })
      .expect(422);

    await expect(User.countDocuments()).resolves.toBe(0);
  });

  it("saves a profile photo and enforces the password policy on account updates", async () => {
    const { agent, userId } = await createActivatedUser("profile@example.test");
    const profileImage = `data:image/png;base64,${Buffer.from("profile-pic").toString("base64")}`;

    await agent
      .put("/users/account")
      .send({ name: "Profile Owner", email: "profile@example.test", profileImage })
      .expect(201)
      .then((response) => {
        expect(response.body).toMatchObject({ name: "Profile Owner", profileImage });
      });

    const savedUser = await User.findById(userId);
    expect(savedUser.profileImage).toBe(profileImage);
    await agent.get("/users/account").expect(200).then((response) => {
      expect(response.body.profileImage).toBe(profileImage);
    });

    await agent
      .put("/users/account")
      .send({ name: "Profile Owner", email: "profile@example.test", password: "abcdefgh" })
      .expect(422);

    await agent
      .put("/users/account")
      .send({ name: "Profile Owner", email: "profile@example.test", password: "Abcdefg!" })
      .expect(201);

    await agent
      .put("/users/account")
      .send({ name: "Profile Owner", email: "profile@example.test", profileImage: null })
      .expect(201)
      .then((response) => expect(response.body.profileImage).toBeNull());
  });
});
