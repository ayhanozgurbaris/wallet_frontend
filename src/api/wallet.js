import { request } from './client'

/** Giriş yapmış kullanıcının cüzdanı ve son 20 hareketi. (Yanıt ApiResponse ile sarılı değil.) */
export function getWallet() {
  return request('GET', '/api/wallet')
}

/**
 * Para transferi. idempotencyKey aynı kalırsa backend parayı ikinci kez göndermez,
 * ilk transferin yanıtını tekrar döner.
 */
export async function transfer({ toWalletNumber, amount, description }, idempotencyKey) {
  const res = await request('POST', '/api/wallet/transfers', {
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { toWalletNumber, amount, description: description || null },
  })
  return res.data
}
