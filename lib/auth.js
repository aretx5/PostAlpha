import { verifySession, signSession } from './crypto';
import { findUserById } from './db';

export function sessionCookie(userId) {
  const token = signSession({ uid: userId, exp: Date.now() + 30 * 24 * 3600 * 1000 });
  return `pa_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}`;
}
export function clearCookie() { return 'pa_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'; }

export async function currentUser(req) {
  const cookie = req.headers.get('cookie') || '';
  const m = cookie.match(/pa_session=([^;]+)/);
  if (!m) return null;
  const payload = verifySession(decodeURIComponent(m[1]));
  if (!payload) return null;
  const user = await findUserById(payload.uid);
  if (!user) return null;
  if (process.env.ADMIN_EMAIL && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()) user.role = 'admin';
  return user;
}
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });
export const err = (message, status = 400) => json({ error: message }, status);
