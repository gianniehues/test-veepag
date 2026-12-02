// Ciclo de cobrança mensal no formato YYYY-MM, sempre em UTC.
export const CYCLE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function cycleOf(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${date.getUTCFullYear()}-${month}`;
}

export function currentCycle(now = new Date()): string {
  return cycleOf(now);
}

export function previousCycle(monthsBack: number, now = new Date()): string {
  return cycleOf(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1)));
}
