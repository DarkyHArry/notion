
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  setupFiles: ["<rootDir>/tests/setup.js"],
  clearMocks: true,
  restoreMocks: true,
  testTimeout: 30000,

  // Define os arquivos analisados na cobertura
  collectCoverageFrom: [
    "**/*.js",
    "!tests/**",
    "!node_modules/**",
    "!coverage/**",
    "!jest.config.js",
  ],

  // Pasta onde os relatórios serão salvos
  coverageDirectory: "coverage",

  // Formatos dos relatórios de cobertura
  coverageReporters: ["text", "html", "lcov", "json-summary"],
};
