const jwt = require("jsonwebtoken");
const isAuth = require("../../middleware/isAuth");

describe("optional authentication middleware", () => {
  const next = jest.fn();

  beforeEach(() => {
    next.mockClear();
  });

  it("continues as a guest when there is no cookie", () => {
    const req = { cookies: {} };

    isAuth(req, {}, next);

    expect(req.userId).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("loads the user id from a valid signed cookie", () => {
    const userId = "user-123";
    const req = {
      cookies: { token: jwt.sign({ userId }, process.env.JWT_KEY) },
    };

    isAuth(req, {}, next);

    expect(req.userId).toBe(userId);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("ignores an invalid cookie so public page requests can continue", () => {
    const req = { cookies: { token: "not-a-valid-token" } };

    expect(() => isAuth(req, {}, next)).not.toThrow();
    expect(req.userId).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });
});
