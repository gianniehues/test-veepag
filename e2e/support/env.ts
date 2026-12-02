// Os testes rodam contra um banco e portas próprios, sem tocar no ambiente de dev.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/app_test';

export const API_PORT = 3100;
export const WEB_PORT = 5180;
export const API_URL = `http://localhost:${API_PORT}`;
export const WEB_URL = `http://localhost:${WEB_PORT}`;
