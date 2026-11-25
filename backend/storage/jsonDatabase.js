const fs = require("fs");
const path = require("path");

const createEmptyDatabase = () => ({ users: [], pages: [] });
let pendingWrite = Promise.resolve();

const getDatabasePath = () =>
  path.resolve(
    process.env.JSON_DB_PATH || path.join(__dirname, "..", "data", "database.json")
  );

const readDatabase = async () => {
  await pendingWrite;
  const databasePath = getDatabasePath();
  await fs.promises.mkdir(path.dirname(databasePath), { recursive: true });

  try {
    const content = await fs.promises.readFile(databasePath, "utf8");
    const database = JSON.parse(content);
    if (
      !database ||
      !Array.isArray(database.users) ||
      !Array.isArray(database.pages)
    ) {
      throw new Error("JSON database must contain users and pages arrays.");
    }
    return database;
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new Error(`Could not read JSON database at ${databasePath}: ${error.message}`);
    }

    await updateDatabase(() => undefined);
    return readDatabase();
  }
};

const writeDatabase = async (database) => {
  const databasePath = getDatabasePath();
  await fs.promises.mkdir(path.dirname(databasePath), { recursive: true });
  const temporaryPath = `${databasePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.promises.writeFile(temporaryPath, `${JSON.stringify(database, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  await fs.promises.rename(temporaryPath, databasePath);
};

const updateDatabase = (mutator) => {
  const operation = pendingWrite.then(async () => {
    const databasePath = getDatabasePath();
    await fs.promises.mkdir(path.dirname(databasePath), { recursive: true });
    let database;
    try {
      database = JSON.parse(await fs.promises.readFile(databasePath, "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw new Error(`Could not read JSON database at ${databasePath}: ${error.message}`);
      }
      database = createEmptyDatabase();
    }
    if (!Array.isArray(database.users) || !Array.isArray(database.pages)) {
      throw new Error("JSON database must contain users and pages arrays.");
    }
    const result = await mutator(database);
    await writeDatabase(database);
    return result;
  });

  pendingWrite = operation.catch(() => undefined);
  return operation;
};

const matchesQuery = (record, query = {}) =>
  Object.entries(query).every(([key, expected]) => {
    const actual = record[key];
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      return Object.entries(expected).every(([operator, value]) => {
        if (operator === "$gt") return actual > value;
        if (operator === "$lt") return actual < value;
        return false;
      });
    }
    return actual === expected;
  });

module.exports = {
  getDatabasePath,
  readDatabase,
  updateDatabase,
  matchesQuery,
};
