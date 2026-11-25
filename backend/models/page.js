const { JsonModel } = require("./jsonModel");

class Page extends JsonModel {
  constructor(values = {}) {
    super("pages", {
      blocks: [],
      creator: null,
      ...values,
    });
  }

  getValidationErrors() {
    const errors = {};
    if (!Array.isArray(this.blocks)) {
      errors.blocks = new Error("blocks must be an array");
    } else {
      this.blocks.forEach((block, index) => {
        if (!block || typeof block.tag !== "string" || !block.tag.trim()) {
          errors[`blocks.${index}.tag`] = new Error("tag is required");
        }
      });
    }
    return errors;
  }

  static get collection() {
    return "pages";
  }
}

module.exports = Page;
