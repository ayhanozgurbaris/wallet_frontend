import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { session } from '../utils/storage'
import { WalletProvider, useWallet } from './WalletContext'

const NAV = [
  { to: '/sube', label: 'Hesaplarım', end: true },
  { to: '/sube/hareketler', label: 'Hesap Hareketleri' },
  { to: '/sube/transfer', label: 'Para Transferi' },
  { to: '/sube/alicilar', label: 'Kayıtlı Alıcılar' },
]

/** Giriş yapılmış şube sayfalarının ortak iskeleti: üst bar, menü, içerik. */
export default function SubeLayout() {
  if (!session.get()) return <Navigate to="/giris" replace />
  return (
    <WalletProvider>
      <div className="shell">
        <TopBar />
        <div className="shell-body">
          <nav className="sidenav">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <main className="content">
            <Outlet />
          </main>
        </div>
      </div>
    </WalletProvider>
  )
}

function TopBar() {
  const navigate = useNavigate()
  const { wallet } = useWallet()
  const logout = () => {
    session.clear()
    navigate('/giris')
  }
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">C</span> Cüzdan <span className="brand-sub">İnternet Şube</span>
      </div>
      <div className="topbar-right">
        {wallet && <span className="welcome">Hoş geldiniz, <strong>{wallet.userName}</strong></span>}
        <button className="btn btn-ghost btn-sm" onClick={logout}>Güvenli Çıkış</button>
      </div>
    </header>
  )
}
