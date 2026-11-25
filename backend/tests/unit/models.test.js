const Page = require("../../models/page");
const User = require("../../models/user");

describe("database model validation", () => {
  it("requires a user name, email, and password", async () => {
    await expect(new User({}).validate()).rejects.toMatchObject({
      name: "ValidationError",
    });

    const validUser = new User({
      name: "Ana",
      email: "ana@example.test",
      password: "hashed-password",
    });
    await expect(validUser.validate()).resolves.toBeUndefined();
  });

  it("requires each page block to have a tag", async () => {
    await expect(
      new Page({ blocks: [{ html: "Sem tipo" }] }).validate()
    ).rejects.toMatchObject({ name: "ValidationError" });

    const validPage = new Page({ blocks: [{ tag: "p", html: "Olá" }] });
    await expect(validPage.validate()).resolves.toBeUndefined();
  });
});
