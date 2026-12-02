const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })

export const formatCurrency = (cents: number) => currency.format(cents / 100)
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const formatDate = (iso: string) => date.format(new Date(iso))

// "2026-12" → "12/2026"
export function formatCycle(cycle: string) {
  const [year, month] = cycle.split('-')
  return `${month}/${year}`
}

// Identificador curto para a tabela; o id completo fica no detalhe.
export const shortId = (id: string) => id.slice(0, 8)
