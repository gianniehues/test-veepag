// Cliente HTTP fino: converte qualquer falha em ApiError com um `code` estável,
// que é o que as telas usam para decidir a mensagem.

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type ErrorBody = { error?: { code?: string; message?: string; details?: unknown } }

const COMMUNICATION_ERROR = 'Não foi possível se comunicar com o servidor.'

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', COMMUNICATION_ERROR)
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const error = (body as ErrorBody | null)?.error
    // Sem corpo no formato da API (ex.: API fora do ar atrás do proxy) é falha de comunicação.
    if (!error?.code) throw new ApiError(response.status, 'NETWORK_ERROR', COMMUNICATION_ERROR)
    throw new ApiError(response.status, error.code, error.message ?? COMMUNICATION_ERROR, error.details)
  }

  return body as T
}
