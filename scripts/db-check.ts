import { databaseRoundTrip } from '../src/db/healthcheck.js';
import { prisma } from '../src/db/prisma.js';

try {
  const result = await databaseRoundTrip();
  console.log(JSON.stringify(result, null, 2));
  console.log(result.ok
    ? `\n✅ postgres via Prisma: escrita e leitura OK (${result.total} registros em healthcheck)`
    : '\n❌ postgres: o registro lido não bate com o escrito');
  process.exitCode = result.ok ? 0 : 1;
} catch (err) {
  console.error(`\n❌ postgres: falha ao conectar/consultar → ${(err as Error).message}`);
  console.error('   O container está de pé e as migrations aplicadas? Rode `npm run preflight`.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
