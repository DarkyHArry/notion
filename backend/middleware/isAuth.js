const jwt = require("jsonwebtoken");

// Since public pages can be retrieved by anybody, we don't throw any errors
// in the authentication middleware. We have further authorization checks when
// we load the page from the database.

module.exports = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (token) {
    try {
      const { userId } = jwt.verify(token, process.env.JWT_KEY);
      req.userId = userId;
    } catch (err) {
      // An invalid cookie should not block access to public pages.
      req.userId = undefined;
      req.authError = true;
    }
  }
  next();
};
