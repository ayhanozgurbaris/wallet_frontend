import { formatDate, formatMoney } from '../utils/format'

export default function TransactionList({ transactions, currency }) {
  if (!transactions.length) return <p className="empty">Gösterilecek hareket yok.</p>
  return (
    <ul className="tx-list">
      {transactions.map((t) => {
        const positive = t.amount > 0
        return (
          <li key={t.id} className="tx-item">
            <span className={`tx-icon ${positive ? 'in' : 'out'}`}>{positive ? '↓' : '↑'}</span>
            <div className="tx-main">
              <div className="tx-title">{t.title}</div>
              <div className="tx-date">{formatDate(t.date)}</div>
            </div>
            <div className={`tx-amount ${positive ? 'positive' : 'negative'}`}>
              {positive ? '+' : ''}
              {formatMoney(t.amount, currency)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
