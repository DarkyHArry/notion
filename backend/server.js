const app = require("./app");
const { readDatabase } = require("./storage/jsonDatabase");

const PORT = process.env.PORT || 8080;

const start = async () => {
  await readDatabase();
  app.listen(PORT, () => {
    console.log(`[BANCO] JSON pronto`);
    console.log(`[API] http://localhost:${PORT}`);
  });
};

start().catch((error) => {
  console.error(`[FALHA] Nao foi possivel iniciar a API: ${error.message}`);
  process.exitCode = 1;
});
