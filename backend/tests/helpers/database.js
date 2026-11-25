const fs = require("fs");
const os = require("os");
const path = require("path");
const { readDatabase, updateDatabase } = require("../../storage/jsonDatabase");

let testDirectory;
let originalDatabasePath;

const connectTestDatabase = async () => {
  originalDatabasePath = process.env.JSON_DB_PATH;
  testDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "notion-json-db-"));
  process.env.JSON_DB_PATH = path.join(testDirectory, "database.json");
  await readDatabase();
};

const clearTestDatabase = async () => {
  await updateDatabase((database) => {
    database.users = [];
    database.pages = [];
  });
};

const disconnectTestDatabase = async () => {
  if (testDirectory) await fs.promises.rm(testDirectory, { recursive: true, force: true });
  if (originalDatabasePath === undefined) delete process.env.JSON_DB_PATH;
  else process.env.JSON_DB_PATH = originalDatabasePath;
  testDirectory = undefined;
};

module.exports = {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
};
