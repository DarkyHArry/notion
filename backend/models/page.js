const { JsonModel } = require("./jsonModel");
const { randomBytes } = require("crypto");

const withBlockIds = (blocks) => Array.isArray(blocks)
  ? blocks.map((block) => block && typeof block === "object"
    ? { ...block, _id: block._id || randomBytes(12).toString("hex") }
    : block)
  : blocks;

class Page extends JsonModel {
  constructor(values = {}) {
    super("pages", {
      blocks: [],
      creator: null,
      ...values,
    });
    this.blocks = withBlockIds(this.blocks);
  }

  async save() {
    this.blocks = withBlockIds(this.blocks);
    return super.save();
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
