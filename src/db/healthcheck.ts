import { prisma } from './prisma.js';

// Escreve uma linha e lê de volta: prova de conexão + leitura + escrita.
export async function databaseRoundTrip() {
  const note = `ping ${new Date().toISOString()}`;

  const written = await prisma.healthCheck.create({ data: { note } })
  const read = await prisma.healthCheck.findUnique({ where: { id: written.id } });
  const total = await prisma.healthCheck.count();

  return { db: 'postgres', ok: read?.note === note, written, read, total };
}
