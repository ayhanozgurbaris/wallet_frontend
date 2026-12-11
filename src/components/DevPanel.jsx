import { useEffect, useState } from 'react'
import { getLastExchange, onExchange } from '../api/client'

/**
 * Backend'i test ederken son API isteğini (başlıklar, gövde, yanıt) gösteren açılır panel.
 * Gerçek bir internet şubesinde olmaz; öğrenme ve test amaçlı.
 */
export default function DevPanel() {
  const [open, setOpen] = useState(false)
  const [ex, setEx] = useState(getLastExchange())

  useEffect(() => onExchange(setEx), [])

  return (
    <div className={`devpanel ${open ? 'open' : ''}`}>
      <button className="devpanel-toggle" onClick={() => setOpen((o) => !o)}>
        <span className={`dot ${statusClass(ex?.status)}`} />
        {ex ? (
          <>
            <span className="mono">{ex.method} {ex.path}</span>
            <span>→ {ex.status || 'bağlantı yok'}</span>
            <span className="muted">{ex.durationMs} ms</span>
          </>
        ) : (
          <span>Henüz API isteği yok</span>
        )}
        <span className="devpanel-caret">{open ? '▾' : '▴'} Geliştirici</span>
      </button>
      {open && ex && (
        <div className="devpanel-body">
          <div>
            <h4>İstek başlıkları</h4>
            <pre>{JSON.stringify(ex.requestHeaders, null, 2)}</pre>
            {ex.requestBody !== undefined && (
              <>
                <h4>İstek gövdesi</h4>
                <pre>{JSON.stringify(ex.requestBody, null, 2)}</pre>
              </>
            )}
          </div>
          <div>
            <h4>Yanıt (correlation ID: <span className="mono">{ex.correlationId}</span>)</h4>
            <pre>{typeof ex.responseBody === 'string' ? ex.responseBody : JSON.stringify(ex.responseBody, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  )
}

function statusClass(status) {
  if (!status) return 'dot-gray'
  if (status < 300) return 'dot-green'
  if (status < 500) return 'dot-amber'
  return 'dot-red'
}
