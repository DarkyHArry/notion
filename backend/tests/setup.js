process.env.NODE_ENV = "test";
process.env.FRONTEND_URL = "http://localhost:3000";
process.env.JWT_KEY = "test-only-secret-key";
process.env.MAIL_SENDER = "tests@example.test";
delete process.env.DOMAIN;
