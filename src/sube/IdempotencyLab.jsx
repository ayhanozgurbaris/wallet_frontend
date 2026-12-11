import { useState } from 'react'
import { transfer } from '../api/wallet'
import { Card } from '../components/ui'
import { formatMoney } from '../utils/format'

/**
 * Backend'in idempotency davranışını (Adım 2.7) arayüzden denemek için test araçları.
 * Gerçek bir internet şubesinde olmaz; geliştirme sırasında backend'i doğrulamak için var.
 */
export default function IdempotencyLab({ payload, idempotencyKey, original, onAfter }) {
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)

  const run = async (name, fn) => {
    setBusy(true)
    try {
      const outcome = await fn()
      setResults((r) => [{ name, ...outcome, at: new Date() }, ...r])
    } finally {
      setBusy(false)
      onAfter()
    }
  }

  const sameRequest = () =>
    run('Aynı istek, aynı anahtar', async () => {
      try {
        const res = await transfer(payload, idempotencyKey)
        const same = res.transferId === original.transferId && Number(res.balanceAfter) === Number(original.balanceAfter)
        return {
          ok: same,
          text: same
            ? `Para tekrar gönderilmedi; aynı işlem no ve aynı bakiye (${formatMoney(res.balanceAfter)}) döndü.`
            : `Beklenmedik: farklı yanıt döndü (işlem no ${res.transferId}).`,
        }
      } catch (e) {
        return { ok: false, text: `${e.code}: ${e.message}` }
      }
    })

  const differentAmount = () =>
    run('Aynı anahtar, farklı tutar', async () => {
      try {
        await transfer({ ...payload, amount: Number(payload.amount) + 1 }, idempotencyKey)
        return { ok: false, text: 'Beklenmedik: istek kabul edildi.' }
      } catch (e) {
        const ok = e.code === 'IDEMPOTENCY_KEY_REUSED'
        return { ok, text: `${e.code}: ${e.message}` }
      }
    })

  const doubleClick = () =>
    run('Çift tıklama (yeni anahtar, 2 eşzamanlı istek)', async () => {
      const key = crypto.randomUUID()
      const settled = await Promise.allSettled([transfer(payload, key), transfer(payload, key)])
      const ids = new Set(settled.filter((s) => s.status === 'fulfilled').map((s) => s.value.transferId))
      const errors = settled.filter((s) => s.status === 'rejected').map((s) => s.reason.code)
      const unexpected = errors.filter((c) => c !== 'IDEMPOTENCY_KEY_IN_PROGRESS')
      const ok = ids.size === 1 && unexpected.length === 0
      return {
        ok,
        text:
          `${settled.length - errors.length} başarılı yanıt, ${ids.size} farklı işlem no` +
          (errors.length ? `, hatalar: ${errors.join(', ')}` : '') +
          (ok ? ' → para bir kez gitti.' : ''),
      }
    })

  return (
    <Card title="Test araçları: Idempotency" className="lab">
      <p className="muted">
        Backend'in aynı transferi ikinci kez yapmadığını buradan deneyebilirsiniz. Anahtar:{' '}
        <span className="mono small">{idempotencyKey}</span>
      </p>
      <div className="lab-buttons">
        <button className="btn btn-secondary btn-sm" onClick={sameRequest} disabled={busy}>
          Aynı isteği tekrar gönder
        </button>
        <button className="btn btn-secondary btn-sm" onClick={differentAmount} disabled={busy}>
          Aynı anahtarla farklı tutar gönder
        </button>
        <button className="btn btn-secondary btn-sm" onClick={doubleClick} disabled={busy}>
          Çift tıklama simülasyonu ({formatMoney(payload.amount)} bir kez daha gider)
        </button>
      </div>
      {results.length > 0 && (
        <ul className="lab-results">
          {results.map((r, i) => (
            <li key={i} className={r.ok ? 'ok' : 'fail'}>
              <strong>{r.ok ? '✓' : '✗'} {r.name}</strong>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
