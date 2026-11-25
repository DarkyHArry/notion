const app = require("./app");
const { readDatabase } = require("./storage/jsonDatabase");

const PORT = process.env.PORT || 8080;

const start = async () => {
  await readDatabase();
  app.listen(PORT, () => {
    console.log(`**** JSON DATABASE READY ****`);
    console.log(`**** SERVER STARTED AT PORT ${PORT} ****`);
  });
};

start().catch((error) => {
  console.error(`**** UNABLE TO START BACKEND: ${error.message} ****`);
  process.exitCode = 1;
});
