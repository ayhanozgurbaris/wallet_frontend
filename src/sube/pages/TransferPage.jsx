import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { transfer } from '../../api/wallet'
import { Card, ErrorBox, Field, Spinner } from '../../components/ui'
import { useWallet } from '../WalletContext'
import { payees } from '../../utils/storage'
import { formatIban, formatMoney, normalizeAmount, parseAmount } from '../../utils/format'
import IdempotencyLab from '../IdempotencyLab'

const EMPTY = { toWalletNumber: '', amount: '', description: '' }

/**
 * Üç adımlı transfer: form → onay → sonuç.
 * Idempotency-Key onay adımına geçerken üretilir ve o transfer için sabit kalır: ağ hatasında
 * "Tekrar dene" aynı anahtarla gider, böylece para iki kez çıkmaz. Yeni transfer = yeni anahtar.
 */
export default function TransferPage() {
  const { wallet, loading, error: walletError, refresh } = useWallet()
  const location = useLocation()
  const [step, setStep] = useState('form')
  const [form, setForm] = useState({ ...EMPTY, toWalletNumber: location.state?.walletNumber || '' })
  const [errors, setErrors] = useState({})
  const [key, setKey] = useState(null)
  const [sending, setSending] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [result, setResult] = useState(null)

  if (loading && !wallet) return <Spinner />
  if (walletError && !wallet) return <ErrorBox error={walletError} onRetry={refresh} />

  const list = payees.list()
  const amount = parseAmount(form.amount)
  const payload = {
    toWalletNumber: formatIban(form.toWalletNumber),
    amount,
    description: form.description.trim(),
  }
  const payeeName = list.find((p) => p.walletNumber === payload.toWalletNumber)?.name

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const toConfirm = (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.toWalletNumber.trim()) errs.toWalletNumber = 'Alıcı cüzdan numarası zorunludur'
    if (Number.isNaN(amount)) errs.amount = 'Geçerli bir tutar giriniz'
    else if (amount < 0.01) errs.amount = 'Tutar en az 0,01 olmalıdır'
    else if (!/^\d+(\.\d{1,2})?$/.test(normalizeAmount(form.amount))) errs.amount = 'En fazla 2 ondalık basamak girilebilir'
    if (form.description.length > 140) errs.description = 'Açıklama en fazla 140 karakter olabilir'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setApiError(null)
    setKey(crypto.randomUUID())
    setStep('confirm')
  }

  const send = async () => {
    setSending(true)
    setApiError(null)
    try {
      const res = await transfer(payload, key)
      setResult(res)
      setStep('done')
      refresh()
    } catch (err) {
      setApiError(err)
      // Backend'in alan doğrulama hatası: forma geri dön ve alanları işaretle.
      if (err.fieldErrors) {
        setErrors(err.fieldErrors)
        setStep('form')
      }
    } finally {
      setSending(false)
    }
  }

  const reset = () => {
    setForm(EMPTY)
    setErrors({})
    setKey(null)
    setApiError(null)
    setResult(null)
    setStep('form')
  }

  return (
    <>
      <h1 className="page-title">Para Transferi</h1>
      <Steps step={step} />

      {step === 'form' && (
        <Card>
          <form onSubmit={toConfirm} noValidate className="form-grid">
            <div className="from-box">
              <div className="muted">Gönderen hesap</div>
              <div className="mono">{wallet.walletNumber}</div>
              <div>
                Kullanılabilir: <strong>{formatMoney(wallet.balance, wallet.currency)}</strong>
              </div>
            </div>

            {list.length > 0 && (
              <div className="payee-chips">
                <span className="muted">Kayıtlı alıcılar:</span>
                {list.map((p) => (
                  <button
                    type="button"
                    key={p.walletNumber}
                    className={`chip ${payload.toWalletNumber === p.walletNumber ? 'active' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, toWalletNumber: p.walletNumber }))}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}

            <Field label="Alıcı cüzdan numarası (IBAN)" error={errors.toWalletNumber}>
              <input
                value={form.toWalletNumber}
                onChange={set('toWalletNumber')}
                placeholder="TR00 0000 0000 0000 0000 0000 00"
                className="mono"
              />
            </Field>
            <Field
              label={`Tutar (${wallet.currency})`}
              error={errors.amount}
              hint={amount > Number(wallet.balance) ? 'Tutar bakiyeden fazla; backend INSUFFICIENT_BALANCE dönecek' : undefined}
            >
              <input value={form.amount} onChange={set('amount')} placeholder="0,00" inputMode="decimal" />
            </Field>
            <Field label="Açıklama (isteğe bağlı)" error={errors.description} hint={`${form.description.length}/140`}>
              <input value={form.description} onChange={set('description')} maxLength={200} />
            </Field>
            {apiError && !apiError.fieldErrors && <ErrorBox error={apiError} />}
            <div className="form-actions">
              <button className="btn btn-primary">Devam</button>
            </div>
          </form>
        </Card>
      )}

      {step === 'confirm' && (
        <Card title="İşlem Onayı">
          <dl className="summary">
            <dt>Gönderen</dt>
            <dd className="mono">{wallet.walletNumber}</dd>
            <dt>Alıcı</dt>
            <dd>
              {payeeName && <div>{payeeName}</div>}
              <span className="mono">{payload.toWalletNumber}</span>
            </dd>
            <dt>Tutar</dt>
            <dd className="big">{formatMoney(amount, wallet.currency)}</dd>
            <dt>Açıklama</dt>
            <dd>{payload.description || <span className="muted">—</span>}</dd>
            <dt>Idempotency-Key</dt>
            <dd className="mono small">{key}</dd>
          </dl>
          <ErrorBox error={apiError} />
          {apiError?.code === 'NETWORK_ERROR' && (
            <p className="footnote">
              Ağ hatasında transfer gerçekleşmiş olabilir. "Onayla" aynı anahtarla tekrar gönderir; backend
              parayı ikinci kez göndermez.
            </p>
          )}
          <div className="form-actions">
            <button className="btn btn-secondary" onClick={() => setStep('form')} disabled={sending}>
              Geri
            </button>
            <button className="btn btn-primary" onClick={send} disabled={sending}>
              {sending ? 'Gönderiliyor...' : 'Onayla ve Gönder'}
            </button>
          </div>
        </Card>
      )}

      {step === 'done' && result && (
        <>
          <Card className="receipt">
            <div className="success-icon">✓</div>
            <h2>Transferiniz gerçekleşti</h2>
            <dl className="summary">
              <dt>Alıcı</dt>
              <dd>
                {payeeName && <div>{payeeName}</div>}
                <span className="mono">{result.toWalletNumber}</span>
              </dd>
              <dt>Tutar</dt>
              <dd className="big">{formatMoney(result.amount, wallet.currency)}</dd>
              <dt>İşlem sonrası bakiye</dt>
              <dd>{formatMoney(result.balanceAfter, wallet.currency)}</dd>
              <dt>İşlem no</dt>
              <dd className="mono small">{result.transferId}</dd>
            </dl>
            <div className="form-actions">
              <Link className="btn btn-secondary" to="/sube">Hesaplarıma dön</Link>
              <button className="btn btn-primary" onClick={reset}>Yeni transfer</button>
            </div>
          </Card>
          <IdempotencyLab payload={payload} idempotencyKey={key} original={result} onAfter={refresh} />
        </>
      )}
    </>
  )
}

function Steps({ step }) {
  const steps = [
    ['form', 'Bilgiler'],
    ['confirm', 'Onay'],
    ['done', 'Sonuç'],
  ]
  const idx = steps.findIndex(([id]) => id === step)
  return (
    <ol className="steps">
      {steps.map(([id, label], i) => (
        <li key={id} className={i < idx ? 'done' : i === idx ? 'current' : ''}>
          <span>{i + 1}</span> {label}
        </li>
      ))}
    </ol>
  )
}
