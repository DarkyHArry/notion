const { randomBytes } = require("crypto");
const { matchesQuery, readDatabase, updateDatabase } = require("../storage/jsonDatabase");

class ValidationError extends Error {
  constructor(errors) {
    super("Document validation failed");
    this.name = "ValidationError";
    this.errors = errors;
  }
}

class JsonModel {
  constructor(collectionName, values = {}) {
    this._collectionName = collectionName;
    Object.assign(this, values);
    this._id = values._id || randomBytes(12).toString("hex");
  }

  async validate() {
    const errors = this.getValidationErrors();
    if (Object.keys(errors).length) throw new ValidationError(errors);
  }

  getValidationErrors() {
    return {};
  }

  async save() {
    await this.validate();
    const now = new Date().toISOString();
    const saved = await updateDatabase((database) => {
      const collection = database[this._collectionName];
      const existingIndex = collection.findIndex((item) => item._id === this._id);
      if (existingIndex === -1) {
        this.createdAt = this.createdAt || now;
      } else {
        this.createdAt = collection[existingIndex].createdAt || this.createdAt || now;
      }
      this.updatedAt = now;
      const record = this.toObject();
      if (existingIndex === -1) collection.push(record);
      else collection[existingIndex] = record;
      return record;
    });
    Object.assign(this, saved);
    return this;
  }

  toObject() {
    const record = {};
    for (const [key, value] of Object.entries(this)) {
      if ((!key.startsWith("_") || key === "_id") && value !== undefined) {
        record[key] = JSON.parse(JSON.stringify(value));
      }
    }
    return record;
  }

  static get collectionName() {
    return this.collection;
  }

  static async findById(id) {
    const database = await readDatabase();
    const record = database[this.collection].find((item) => item._id === String(id));
    return record ? new this(record) : null;
  }

  static async findOne(query) {
    const database = await readDatabase();
    const record = database[this.collection].find((item) => matchesQuery(item, query));
    return record ? new this(record) : null;
  }

  static async countDocuments(query = {}) {
    const database = await readDatabase();
    return database[this.collection].filter((item) => matchesQuery(item, query)).length;
  }

  static async findByIdAndDelete(id) {
    let deleted;
    await updateDatabase((database) => {
      const collection = database[this.collection];
      const index = collection.findIndex((item) => item._id === String(id));
      if (index !== -1) deleted = collection.splice(index, 1)[0];
    });
    return deleted ? new this(deleted) : null;
  }

  static async deleteMany(query = {}) {
    let deletedCount = 0;
    await updateDatabase((database) => {
      const collection = database[this.collection];
      const remaining = collection.filter((item) => !matchesQuery(item, query));
      deletedCount = collection.length - remaining.length;
      database[this.collection] = remaining;
    });
    return { deletedCount };
  }
}

module.exports = { JsonModel, ValidationError };
