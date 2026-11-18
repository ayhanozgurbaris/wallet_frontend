import { useState, useEffect } from 'react'

export default function App() {
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Java backend'den cüzdan verisini çeken fonksiyon
  const fetchWallet = async () => {
    setLoading(true)
    setError(null)
    try {
      // Java servisimize GET isteği atıyoruz
      const response = await fetch('http://localhost:8080/api/wallet')
      if (!response.ok) {
        throw new Error(`HTTP Hata: ${response.status}`)
      }
      const data = await response.json()
      setWallet(data)
    } catch (err) {
      console.error('İstek hatası:', err)
      setError('Java backend servisine bağlanılamadı. Servisin 8080 portunda çalıştığından emin olun.')
    } finally {
      setLoading(false)
    }
  }

  // Sayfa ilk yüklendiğinde otomatik olarak isteği at
  useEffect(() => {
    fetchWallet()
  }, [])

  return (
    <div className="container">
      {/* Cüzdan Kartı */}
      <div className="card">
        <span className="wallet-badge">Dijital Cüzdan</span>
        
        {loading && <div className="status-box status-loading" style={{ marginTop: '16px' }}>Java backend'den veri yükleniyor...</div>}

        {error && (
          <div className="status-box status-error" style={{ marginTop: '16px' }}>
            <p>{error}</p>
            <button className="btn-refresh" onClick={fetchWallet} style={{ marginTop: '10px' }}>
              Tekrar Dene
            </button>
          </div>
        )}

        {wallet && (
          <>
            <div className="balance">
              {wallet.balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {wallet.currency}
            </div>
            <div className="user-info">Hesap Sahibi: <strong>{wallet.userName}</strong></div>
            <div className="wallet-number">{wallet.walletNumber}</div>
          </>
        )}
      </div>

      {/* Hesap Hareketleri */}
      {wallet && wallet.transactions && (
        <div className="card">
          <div className="tx-header">Son İşlemler</div>
          <ul className="tx-list">
            {wallet.transactions.map((tx) => (
              <li key={tx.id} className="tx-item">
                <div>
                  <div className="tx-title">{tx.title}</div>
                  <div className="tx-date">{tx.date}</div>
                </div>
                <div className={`tx-amount ${tx.amount > 0 ? 'positive' : 'negative'}`}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {wallet.currency}
                </div>
              </li>
            ))}
          </ul>

          <button className="btn-refresh" onClick={fetchWallet}>
            Verileri Yenile (API İsteği At)
          </button>
        </div>
      )}
    </div>
  )
}
