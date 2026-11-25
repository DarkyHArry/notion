const canAccessPage = require("../../utils/pageAccess");

describe("page access rules", () => {
  it("allows anyone to access a public page", () => {
    expect(canAccessPage(null, undefined)).toBe(true);
  });

  it("allows the page owner to access a private page", () => {
    const ownerId = "507f1f77bcf86cd799439011";

    expect(canAccessPage(ownerId, ownerId)).toBe(true);
  });

  it("rejects users other than the owner of a private page", () => {
    const ownerId = "507f1f77bcf86cd799439011";
    const otherUserId = "507f1f77bcf86cd799439012";

    expect(canAccessPage(ownerId, otherUserId)).toBe(false);
    expect(canAccessPage(ownerId, undefined)).toBe(false);
  });
});
