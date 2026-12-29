import { currentUser, json, err } from '@/lib/auth';
import { update } from '@/lib/db';
import { encryptText, decryptText } from '@/lib/crypto';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const key = user.gemini_key_enc ? decryptText(user.gemini_key_enc) : null;
  return json({ connected: !!key, masked: key ? `••••••••${key.slice(-4)}` : null });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { key } = await req.json().catch(() => ({}));
  if (!key?.trim() || key.trim().length < 20) return err('Paste your full Gemini API key from Google AI Studio.');
  await update('users', user.id, { gemini_key_enc: encryptText(key.trim()) });
  return json({ ok: true, masked: `••••••••${key.trim().slice(-4)}` });
}
export async function DELETE(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  await update('users', user.id, { gemini_key_enc: null });
  return json({ ok: true });
}
