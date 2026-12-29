import { insert, findUserByEmail, publicUser } from '@/lib/db';
import { hashPassword } from '@/lib/crypto';
import { sessionCookie, json, err } from '@/lib/auth';

export async function POST(req) {
  const { name, email, password } = await req.json().catch(() => ({}));
  if (!name?.trim() || !email?.includes('@') || !password || password.length < 6)
    return err('Enter your name, a valid email and a password of at least 6 characters.');
  if (await findUserByEmail(email)) return err('An account with this email already exists. Please log in.');
  const role = process.env.ADMIN_EMAIL && email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
  const user = await insert('users', { name: name.trim(), email: email.trim().toLowerCase(), password_hash: hashPassword(password), role, gemini_key_enc: null });
  return json({ user: publicUser(user) }, 200, { 'Set-Cookie': sessionCookie(user.id) });
}
