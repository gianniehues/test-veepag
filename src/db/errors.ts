import { Prisma } from '../generated/prisma/client.js';

// P2002 = violação de constraint única no banco.
export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}
