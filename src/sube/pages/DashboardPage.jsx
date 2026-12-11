import { Link } from 'react-router-dom'
import { useWallet } from '../WalletContext'
import { Card, ErrorBox, Spinner } from '../../components/ui'
import TransactionList from '../TransactionList'
import { formatMoney } from '../../utils/format'
import CopyButton from '../CopyButton'

export default function DashboardPage() {
  const { wallet, loading, error, refresh } = useWallet()

  if (loading && !wallet) return <Spinner label="Hesap bilgileriniz yükleniyor..." />
  if (error && !wallet) return <ErrorBox error={error} onRetry={refresh} />

  const tx = wallet.transactions || []
  const incoming = tx.filter((t) => t.amount > 0).reduce((s, t) => s + Number(t.amount), 0)
  const outgoing = tx.filter((t) => t.amount < 0).reduce((s, t) => s + Number(t.amount), 0)

  return (
    <>
      <h1 className="page-title">Hesaplarım</h1>

      <div className="account-card">
        <div className="account-top">
          <span className="account-type">Vadesiz {wallet.currency} Cüzdan</span>
          <button className="btn btn-glass btn-sm" onClick={refresh} disabled={loading}>
            {loading ? 'Yenileniyor...' : '↻ Yenile'}
          </button>
        </div>
        <div className="account-label">Kullanılabilir bakiye</div>
        <div className="account-balance">{formatMoney(wallet.balance, wallet.currency)}</div>
        <div className="account-iban">
          <span className="mono">{wallet.walletNumber}</span>
          <CopyButton text={wallet.walletNumber.replace(/\s/g, '')} light />
        </div>
        <div className="account-owner">{wallet.userName}</div>
      </div>

      <div className="quick-actions">
        <Link to="/sube/transfer" className="quick">
          <span className="quick-icon">⇄</span> Para Gönder
        </Link>
        <Link to="/sube/hareketler" className="quick">
          <span className="quick-icon">≡</span> Hareketler
        </Link>
        <Link to="/sube/alicilar" className="quick">
          <span className="quick-icon">★</span> Kayıtlı Alıcılar
        </Link>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-label">Son hareketlerde gelen</div>
          <div className="stat-value positive">{formatMoney(incoming, wallet.currency)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Son hareketlerde giden</div>
          <div className="stat-value negative">{formatMoney(outgoing, wallet.currency)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Hareket sayısı</div>
          <div className="stat-value">{tx.length}</div>
        </div>
      </div>

      <Card title="Son İşlemler" actions={<Link to="/sube/hareketler">Tümünü gör →</Link>}>
        <TransactionList transactions={tx.slice(0, 5)} currency={wallet.currency} />
      </Card>
    </>
  )
}
