import { useMemo, useState } from 'react'
import { useWallet } from '../WalletContext'
import { Card, ErrorBox, Spinner } from '../../components/ui'
import TransactionList from '../TransactionList'

const FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'in', label: 'Gelen' },
  { id: 'out', label: 'Giden' },
]

export default function TransactionsPage() {
  const { wallet, loading, error, refresh } = useWallet()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return (wallet?.transactions || [])
      .filter((t) => filter === 'all' || (filter === 'in' ? t.amount > 0 : t.amount < 0))
      .filter((t) => !q || t.title.toLocaleLowerCase('tr-TR').includes(q))
  }, [wallet, filter, query])

  if (loading && !wallet) return <Spinner />
  if (error && !wallet) return <ErrorBox error={error} onRetry={refresh} />

  return (
    <>
      <h1 className="page-title">Hesap Hareketleri</h1>
      <Card
        title={<span className="mono">{wallet.walletNumber}</span>}
        actions={
          <button className="btn btn-secondary btn-sm" onClick={refresh} disabled={loading}>
            {loading ? 'Yenileniyor...' : '↻ Yenile'}
          </button>
        }
      >
        <div className="toolbar">
          <div className="segmented">
            {FILTERS.map((f) => (
              <button key={f.id} className={filter === f.id ? 'active' : ''} onClick={() => setFilter(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <input
            className="search"
            placeholder="Açıklamada ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <TransactionList transactions={list} currency={wallet.currency} />
        <p className="footnote">Backend şimdilik son 20 hareketi döner; sayfalama henüz yok.</p>
      </Card>
    </>
  )
}
