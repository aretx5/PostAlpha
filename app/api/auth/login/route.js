import { findUserByEmail, publicUser } from '@/lib/db';
import { verifyPassword } from '@/lib/crypto';
import { sessionCookie, json, err } from '@/lib/auth';

export async function POST(req) {
  const { email, password } = await req.json().catch(() => ({}));
  const user = email ? await findUserByEmail(email) : null;
  if (!user || !verifyPassword(password || '', user.password_hash))
    return err('Wrong email or password. Please try again.', 401);
  if (process.env.ADMIN_EMAIL && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()) user.role = 'admin';
  return json({ user: publicUser(user) }, 200, { 'Set-Cookie': sessionCookie(user.id) });
}
