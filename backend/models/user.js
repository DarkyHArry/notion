const { JsonModel } = require("./jsonModel");

class User extends JsonModel {
  constructor(values = {}) {
    super("users", {
      active: false,
      pages: [],
      profileImage: null,
      ...values,
    });
  }

  getValidationErrors() {
    const errors = {};
    for (const field of ["email", "password", "name"]) {
      if (typeof this[field] !== "string" || !this[field].trim()) {
        errors[field] = new Error(`${field} is required`);
      }
    }
    return errors;
  }

  static get collection() {
    return "users";
  }
}

module.exports = User;
