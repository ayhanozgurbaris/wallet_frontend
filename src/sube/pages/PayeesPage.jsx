import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Field } from '../../components/ui'
import { payees } from '../../utils/storage'
import { formatIban } from '../../utils/format'

/** Kayıtlı alıcılar şimdilik sadece tarayıcıda (localStorage) tutulur; backend'de karşılığı yok. */
export default function PayeesPage() {
  const navigate = useNavigate()
  const [list, setList] = useState(payees.list())
  const [form, setForm] = useState({ name: '', walletNumber: '' })
  const [error, setError] = useState(null)

  const update = (next) => {
    setList(next)
    payees.save(next)
  }

  const add = (e) => {
    e.preventDefault()
    const walletNumber = formatIban(form.walletNumber)
    if (!form.name.trim() || !walletNumber) return setError('Ad ve cüzdan numarası zorunludur')
    if (list.some((p) => p.walletNumber === walletNumber)) return setError('Bu cüzdan zaten kayıtlı')
    update([...list, { name: form.name.trim(), walletNumber }])
    setForm({ name: '', walletNumber: '' })
    setError(null)
  }

  return (
    <>
      <h1 className="page-title">Kayıtlı Alıcılar</h1>
      <Card title="Alıcılarım">
        {list.length === 0 ? (
          <p className="empty">Kayıtlı alıcınız yok.</p>
        ) : (
          <ul className="payee-list">
            {list.map((p) => (
              <li key={p.walletNumber}>
                <span className="avatar">{p.name.charAt(0)}</span>
                <div className="payee-main">
                  <div>{p.name}</div>
                  <div className="mono muted small">{p.walletNumber}</div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('/sube/transfer', { state: { walletNumber: p.walletNumber } })}
                >
                  Para gönder
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => update(list.filter((x) => x.walletNumber !== p.walletNumber))}
                >
                  Sil
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Yeni alıcı ekle">
        <form className="inline-form" onSubmit={add}>
          <Field label="Ad Soyad">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Cüzdan numarası (IBAN)">
            <input
              className="mono"
              value={form.walletNumber}
              onChange={(e) => setForm({ ...form, walletNumber: e.target.value })}
            />
          </Field>
          <button className="btn btn-primary">Ekle</button>
        </form>
        {error && <div className="alert alert-error">{error}</div>}
        <p className="footnote">Alıcılar bu tarayıcıda saklanır. Cüzdan numarasının doğruluğu transfer sırasında backend'de kontrol edilir.</p>
      </Card>
    </>
  )
}
