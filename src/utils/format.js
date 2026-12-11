export function formatMoney(value, currency = 'TRY') {
  const n = Number(value ?? 0)
  return n.toLocaleString('tr-TR', { style: 'currency', currency, minimumFractionDigits: 2 })
}

export function formatDate(isoDate) {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return isoDate
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
}

/** "TR92 0006 ..." gibi boşluklu IBAN biçimine çevirir. */
export function formatIban(raw) {
  return raw.replace(/\s+/g, '').toUpperCase().replace(/(.{4})/g, '$1 ').trim()
}

/** Kullanıcının yazdığı tutarı ("1.250,50" veya "1250.50") sayıya çevirir. */
export function parseAmount(text) {
  const normalized = normalizeAmount(text)
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

/** "1.250,50" → "1250.50". Virgül varsa ondalık ayırıcı odur, noktalar binlik ayırıcıdır. */
export function normalizeAmount(text) {
  const t = String(text).trim()
  return t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
}
