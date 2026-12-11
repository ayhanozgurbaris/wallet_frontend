import { request } from './client'

/** Yeni müşteri kaydı. Backend kullanıcıyı oluşturur, cüzdan event ile ayrıca açılır. */
export async function registerUser({ fullName, email }) {
  const res = await request('POST', '/api/users', { body: { fullName, email } })
  return res.data
}
