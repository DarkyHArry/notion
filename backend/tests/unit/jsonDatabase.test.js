const fs = require("fs");
const os = require("os");
const path = require("path");
const { getDatabasePath, readDatabase, updateDatabase } = require("../../storage/jsonDatabase");

let directory;
let previousPath;

beforeEach(async () => {
  previousPath = process.env.JSON_DB_PATH;
  directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "notion-json-unit-"));
  process.env.JSON_DB_PATH = path.join(directory, "store.json");
});

afterEach(async () => {
  if (previousPath === undefined) delete process.env.JSON_DB_PATH;
  else process.env.JSON_DB_PATH = previousPath;
  await fs.promises.rm(directory, { recursive: true, force: true });
});

describe("local JSON database", () => {
  it("initializes a JSON file and persists model collections", async () => {
    await expect(readDatabase()).resolves.toEqual({ users: [], pages: [] });

    await updateDatabase((database) => {
      database.users.push({ _id: "user-1", email: "ana@example.test" });
      database.pages.push({ _id: "page-1", creator: "user-1" });
    });

    const savedFile = JSON.parse(await fs.promises.readFile(getDatabasePath(), "utf8"));
    expect(savedFile.users[0].email).toBe("ana@example.test");
    expect(savedFile.pages[0].creator).toBe("user-1");
    await expect(readDatabase()).resolves.toEqual(savedFile);
  });

  it("serializes simultaneous writes without losing records", async () => {
    await Promise.all(
      Array.from({ length: 24 }, (_, index) =>
        updateDatabase((database) => {
          database.pages.push({ _id: `page-${index}` });
        })
      )
    );

    const database = await readDatabase();
    expect(database.pages).toHaveLength(24);
    expect(new Set(database.pages.map((page) => page._id)).size).toBe(24);
    await expect(fs.promises.readFile(getDatabasePath(), "utf8")).resolves.toMatch(/^\{/);
  });

  it("starts each new database file with independent empty collections", async () => {
    await updateDatabase((database) => database.users.push({ _id: "first-db-user" }));
    const firstPath = getDatabasePath();
    process.env.JSON_DB_PATH = path.join(directory, "second.json");

    await expect(readDatabase()).resolves.toEqual({ users: [], pages: [] });
    expect(JSON.parse(await fs.promises.readFile(firstPath, "utf8")).users).toHaveLength(1);
  });

  it("reports malformed JSON without replacing the user's data", async () => {
    await fs.promises.mkdir(directory, { recursive: true });
    await fs.promises.writeFile(getDatabasePath(), "{broken", "utf8");

    await expect(readDatabase()).rejects.toThrow("Could not read JSON database");
    await expect(fs.promises.readFile(getDatabasePath(), "utf8")).resolves.toBe("{broken");
  });
});
