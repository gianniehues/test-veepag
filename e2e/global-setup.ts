import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './support/env.js';

// Aplica as migrations no banco de teste (criando-o se não existir) e recria os dados do seed.
// Cada execução da suíte começa do mesmo estado.
export default function globalSetup() {
  const env = { ...process.env, DATABASE_URL: TEST_DATABASE_URL };
  execSync('npx prisma migrate deploy', { env, stdio: 'inherit' });
  execSync('npx prisma db seed', { env, stdio: 'inherit' });
}
