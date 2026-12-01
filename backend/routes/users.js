const express = require("express");
const { body } = require("express-validator");

const isAuth = require("../middleware/isAuth");
const usersController = require("../controllers/users");

const router = express.Router();

const emailValidator = body("email")
  .trim()
  .isEmail()
  .normalizeEmail()
  .withMessage("Email Address is not valid.");
const passwordValidator = body("password")
  .isString()
  .isLength({ min: 8 })
  .withMessage("A senha deve ter pelo menos 8 caracteres.")
  .bail()
  .matches(/[^A-Za-z0-9\s]/)
  .withMessage("A senha deve incluir pelo menos um caractere especial.");
const loginPasswordValidator = body("password")
  .isString()
  .notEmpty()
  .withMessage("A senha é obrigatória.");
const optionalPasswordValidator = body("password")
  .optional({ checkFalsy: true })
  .isString()
  .isLength({ min: 8 })
  .withMessage("A senha deve ter pelo menos 8 caracteres.")
  .bail()
  .matches(/[^A-Za-z0-9\s]/)
  .withMessage("A senha deve incluir pelo menos um caractere especial.");
const profileImageValidator = body("profileImage")
  .optional({ nullable: true })
  .custom((image) => {
    if (typeof image !== "string") return false;
    const match = image.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match) return false;
    return Buffer.from(match[2], "base64").length <= 512 * 1024;
  })
  .withMessage("A foto deve ser PNG, JPEG ou WebP e ter no máximo 512 KB.");
const nameValidator = body("name")
  .trim()
  .notEmpty()
  .withMessage("Name is required.");

// POST /users/signup
router.post(
  "/signup",
  [emailValidator, passwordValidator, nameValidator],
  usersController.signup
);

// POST /users/login
router.post(
  "/login",
  [emailValidator, loginPasswordValidator],
  usersController.login
);

// POST /users/logout
router.post("/logout", isAuth, usersController.logout);

// GET /users/account
router.get("/account", isAuth, usersController.getUser);

// PUT /users/account
router.put(
  "/account",
  isAuth,
  [nameValidator, emailValidator, optionalPasswordValidator, profileImageValidator],
  usersController.updateUser
);

// POST /users/resetToken
router.post("/resetToken", [emailValidator], usersController.getResetToken);

// POST /users/resetPassword
router.post(
  "/resetPassword",
  [passwordValidator],
  usersController.resetPassword
);

// POST /users/activate
router.post("/activate", usersController.activateAccount);

module.exports = router;
