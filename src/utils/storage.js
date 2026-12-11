/**
 * Tarayıcıda tutulan küçük veriler. Backend'de karşılığı olmayan (henüz) özellikler için:
 * oturum bilgisi ve kayıtlı alıcılar.
 */

const SESSION_KEY = 'sube.session'
const PAYEES_KEY = 'sube.payees'

export const session = {
  get: () => JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'),
  set: (value) => sessionStorage.setItem(SESSION_KEY, JSON.stringify(value)),
  clear: () => sessionStorage.removeItem(SESSION_KEY),
}

// Seed verisindeki ikinci demo kullanıcı: transferi hemen deneyebilmek için.
const DEFAULT_PAYEES = [{ name: 'Mehmet Kaya', walletNumber: 'TR33 0006 1000 0000 9876 5432 10' }]

export const payees = {
  list: () => JSON.parse(localStorage.getItem(PAYEES_KEY) || 'null') ?? DEFAULT_PAYEES,
  save: (list) => localStorage.setItem(PAYEES_KEY, JSON.stringify(list)),
}
