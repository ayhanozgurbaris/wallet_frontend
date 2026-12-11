import { useState } from 'react'
import { Link } from 'react-router-dom'
import { registerUser } from '../../api/users'
import { ErrorBox, Field } from '../../components/ui'

/** POST /api/users: kullanıcı oluşur, UserRegistered event'iyle cüzdanı ayrıca açılır. */
export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [created, setCreated] = useState(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const fieldErrors = error?.fieldErrors || {}

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      setCreated(await registerUser(form))
    } catch (err) {
      setError(err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand brand-lg">
          <span className="brand-mark">C</span> Cüzdan
        </div>
        <h1>Müşteri Ol</h1>
        <p>Birkaç bilgiyle başvurun; dijital cüzdanınız hesabınızla birlikte otomatik açılsın.</p>
      </div>

      {created ? (
        <div className="auth-card">
          <div className="success-icon">✓</div>
          <h2>Başvurunuz alındı</h2>
          <p>
            Sayın <strong>{created.fullName}</strong>, müşteri numaranız <strong>{created.id}</strong>.
            Cüzdanınız arka planda açılıyor.
          </p>
          <div className="alert alert-info">
            Kimlik doğrulama gelene kadar bu kullanıcıyla giriş yapılamaz; şube her zaman demo kullanıcıyla açılır.
          </div>
          <Link className="btn btn-primary btn-block" to="/giris">Giriş sayfasına dön</Link>
        </div>
      ) : (
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>Bilgileriniz</h2>
          <Field label="Ad Soyad" error={fieldErrors.fullName}>
            <input value={form.fullName} onChange={set('fullName')} maxLength={100} />
          </Field>
          <Field label="E-posta" error={fieldErrors.email}>
            <input type="email" value={form.email} onChange={set('email')} maxLength={255} />
          </Field>
          {error && !error.fieldErrors && <ErrorBox error={error} />}
          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Gönderiliyor...' : 'Başvur'}
          </button>
          <p className="auth-footer">
            Zaten müşteri misiniz? <Link to="/giris">Giriş yapın</Link>
          </p>
        </form>
      )}
    </div>
  )
}
