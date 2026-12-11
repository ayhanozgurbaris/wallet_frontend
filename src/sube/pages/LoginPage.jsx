import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { session } from '../../utils/storage'
import { Field } from '../../components/ui'

/**
 * Backend'de henüz kimlik doğrulama yok (Adım 2.11): her istek demo kullanıcı (id=1) adına çalışır.
 * Bu ekran şimdilik sadece şube akışını tamamlar; şifre backend'e gönderilmez ve kontrol edilmez.
 * JWT gelince burası /api/auth/login'i çağıracak.
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const [customerNo, setCustomerNo] = useState('ahmet@example.com')
  const [password, setPassword] = useState('')

  const submit = (e) => {
    e.preventDefault()
    session.set({ customerNo, loggedInAt: new Date().toISOString() })
    navigate('/sube')
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="brand brand-lg">
          <span className="brand-mark">C</span> Cüzdan
        </div>
        <h1>İnternet Şube</h1>
        <p>Bakiyenizi görüntüleyin, hesap hareketlerinizi inceleyin ve anında para transferi yapın.</p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <h2>Giriş Yap</h2>
        <div className="alert alert-info">
          Kimlik doğrulama henüz backend'de yok (yol haritası 2.11). Hangi bilgiyi girerseniz girin,
          demo kullanıcı <strong>Ahmet Yılmaz</strong> olarak giriş yapılır.
        </div>
        <Field label="Müşteri numarası / E-posta">
          <input value={customerNo} onChange={(e) => setCustomerNo(e.target.value)} required />
        </Field>
        <Field label="Şifre" hint="Şimdilik kontrol edilmiyor">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button className="btn btn-primary btn-block" type="submit">Giriş Yap</button>
        <p className="auth-footer">
          Müşterimiz değil misiniz? <Link to="/musteri-ol">Hemen müşteri olun</Link>
        </p>
      </form>
    </div>
  )
}
