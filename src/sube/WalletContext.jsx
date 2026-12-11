import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getWallet } from '../api/wallet'

/** Şube sayfalarının ortak kullandığı cüzdan verisi; transferden sonra refresh() ile yenilenir. */
const WalletContext = createContext(null)

export function WalletProvider({ children }) {
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setWallet(await getWallet())
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return <WalletContext.Provider value={{ wallet, loading, error, refresh }}>{children}</WalletContext.Provider>
}

export function useWallet() {
  return useContext(WalletContext)
}
