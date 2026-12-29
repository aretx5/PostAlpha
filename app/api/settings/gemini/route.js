import { currentUser, json, err } from '@/lib/auth';
import { update } from '@/lib/db';
import { encryptText } from '@/lib/crypto';
import { userKeys } from '@/lib/gemini';

const mask = k => `••••••••${k.slice(-4)}`;

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const keys = userKeys(user);
  return json({ connected: keys.length > 0, count: keys.length, max: 10, masked: keys[0] ? mask(keys[0]) : null, keys: keys.map(mask) });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const body = await req.json().catch(() => ({}));
  let incoming = [];
  if (Array.isArray(body.keys)) incoming = body.keys;
  else if (typeof body.key === 'string') incoming = body.key.split(/[\n,]+/);
  incoming = incoming.map(k => String(k).trim()).filter(k => k.length >= 20);
  if (!incoming.length) return err('Paste your full Gemini API key from Google AI Studio.');
  const merged = [...new Set([...(body.replace ? [] : userKeys(user)), ...incoming])].slice(0, 10);
  await update('users', user.id, {
    gemini_key_enc: encryptText(merged[0]),
    gemini_keys_enc: encryptText(JSON.stringify(merged)),
  });
  return json({ ok: true, count: merged.length, max: 10, masked: mask(merged[0]), keys: merged.map(mask) });
}
export async function DELETE(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const body = await req.json().catch(() => ({}));
  const keys = userKeys(user);
  if (typeof body.index === 'number' && keys[body.index]) {
    const rest = keys.filter((_, i) => i !== body.index);
    await update('users', user.id, {
      gemini_key_enc: rest[0] ? encryptText(rest[0]) : null,
      gemini_keys_enc: rest.length ? encryptText(JSON.stringify(rest)) : null,
    });
    return json({ ok: true, count: rest.length, keys: rest.map(mask) });
  }
  await update('users', user.id, { gemini_key_enc: null, gemini_keys_enc: null });
  return json({ ok: true, count: 0, keys: [] });
}
