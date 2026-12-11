import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DevPanel from './components/DevPanel'
import SubeLayout from './sube/SubeLayout'
import LoginPage from './sube/pages/LoginPage'
import RegisterPage from './sube/pages/RegisterPage'
import DashboardPage from './sube/pages/DashboardPage'
import TransactionsPage from './sube/pages/TransactionsPage'
import TransferPage from './sube/pages/TransferPage'
import PayeesPage from './sube/pages/PayeesPage'

/**
 * Uygulama bölümleri:
 *  - /giris, /musteri-ol, /sube/*  → müşteri tarafı (internet şube)
 *  - /admin/*                      → ileride: yönetim paneli (fraud kuralları, mutabakat vb.)
 * Her bölüm kendi klasöründe (src/sube, ileride src/admin); api/ ve components/ ortak.
 */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/giris" element={<LoginPage />} />
        <Route path="/musteri-ol" element={<RegisterPage />} />
        <Route path="/sube" element={<SubeLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="hareketler" element={<TransactionsPage />} />
          <Route path="transfer" element={<TransferPage />} />
          <Route path="alicilar" element={<PayeesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/sube" replace />} />
      </Routes>
      <DevPanel />
    </BrowserRouter>
  )
}
