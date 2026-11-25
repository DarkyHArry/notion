const deleteInactiveUsers = require("./deleteInactiveUsers");
const deletePublicPages = require("./deletePublicPages");

const executeJobs = async () => {
  console.log("Running cleanup jobs against the local JSON database.");
  await deleteInactiveUsers();
  await deletePublicPages();
};

if (require.main === module) {
  executeJobs().catch((error) => {
    console.error(`ERROR - Cleanup jobs failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = executeJobs;
