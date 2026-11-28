// Browsers use the frontend origin, including forwarded Codespaces URLs.
// Server rendering talks directly to the backend without a public API port.
export const API_URL = typeof window === "undefined"
  ? (process.env.API_URL || "http://127.0.0.1:8080")
  : "/api";
