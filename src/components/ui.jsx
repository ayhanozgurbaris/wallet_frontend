import { ApiError } from '../api/client'

export function Spinner({ label = 'Yükleniyor...' }) {
  return (
    <div className="spinner-row" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

/** Backend hatasını kod ve correlation ID ile gösterir (log'da aramak için). */
export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  const api = error instanceof ApiError ? error : null
  return (
    <div className="alert alert-error" role="alert">
      <div className="alert-title">{error.message}</div>
      {api && (
        <div className="alert-meta">
          <span className="code">{api.code}</span>
          {api.status > 0 && <span>HTTP {api.status}</span>}
          {api.correlationId && (
            <span title="Backend loglarında bu değerle arayabilirsiniz">
              Referans: <span className="mono">{api.correlationId}</span>
            </span>
          )}
        </div>
      )}
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          Tekrar dene
        </button>
      )}
    </div>
  )
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-header">
          {title && <h2>{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Field({ label, error, hint, children }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}
