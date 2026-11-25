module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  setupFiles: ["<rootDir>/tests/setup.js"],
  clearMocks: true,
  restoreMocks: true,
  testTimeout: 30000,
};
