/**
 * Backend ile konuşan tek yer. Tüm istekler buradan geçer; böylece hata formatı,
 * correlation ID ve başlıklar tek noktada ele alınır. İleride JWT (Adım 2.11) eklendiğinde
 * Authorization başlığı da sadece burada eklenecek.
 */

const CORRELATION_HEADER = 'X-Correlation-Id'

/** Backend'in ApiResponse hata gövdesini taşıyan hata. */
export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors, correlationId }) {
    super(message)
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors // VALIDATION_ERROR'da { alan: mesaj }
    this.correlationId = correlationId
  }
}

/** Son isteğin bilgisini geliştirici panelinde göstermek için tutarız. */
let lastExchange = null
const listeners = new Set()
export function onExchange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function getLastExchange() {
  return lastExchange
}

export async function request(method, path, { body, headers = {} } = {}) {
  const correlationId = crypto.randomUUID()
  const started = performance.now()
  const allHeaders = {
    Accept: 'application/json',
    [CORRELATION_HEADER]: correlationId,
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  }

  let response
  try {
    response = await fetch(path, {
      method,
      headers: allHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    record({ method, path, status: 0, correlationId, started, requestHeaders: allHeaders, requestBody: body })
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Sunucuya ulaşılamadı. Backend 8080 portunda çalışıyor mu?',
      correlationId,
    })
  }

  const text = await response.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    // JSON olmayan yanıt (ör. proxy hatası)
  }
  const respCorrelationId = response.headers.get(CORRELATION_HEADER) || correlationId
  record({
    method, path, status: response.status, correlationId: respCorrelationId, started,
    requestHeaders: allHeaders, requestBody: body, responseBody: json ?? text,
  })

  if (!response.ok || (json && json.success === false)) {
    throw new ApiError({
      status: response.status,
      code: json?.code || `HTTP_${response.status}`,
      message: json?.message || 'Beklenmeyen bir hata oluştu',
      fieldErrors: json?.code === 'VALIDATION_ERROR' ? json.data : undefined,
      correlationId: respCorrelationId,
    })
  }
  return json
}

function record({ started, ...rest }) {
  lastExchange = { ...rest, durationMs: Math.round(performance.now() - started), at: new Date() }
  listeners.forEach((fn) => fn(lastExchange))
}
