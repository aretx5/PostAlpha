import { currentUser, json, err } from '@/lib/auth';
import { geminiGenerate, geminiTestKey, GeminiError } from '@/lib/gemini';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { key } = await req.json().catch(() => ({}));
  try {
    const message = key?.trim()
      ? await geminiTestKey(key.trim())
      : (await geminiGenerate(user, 'Reply with exactly: Gemini is working')).slice(0, 120);
    return json({ ok: true, message, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });
  } catch (e) {
    if (e instanceof GeminiError) return err(e.message, e.message.startsWith('NO_KEY') ? 428 : 502);
    return err('Gemini test failed. Please try again.', 500);
  }
}
