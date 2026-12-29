import { currentUser, json, err } from '@/lib/auth';
import { geminiGenerate, AI_TOOLS, GeminiError } from '@/lib/gemini';
import { insert } from '@/lib/db';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { tool, topic, language, tone, platform, image } = await req.json().catch(() => ({}));
  const def = AI_TOOLS[tool];
  if (!def) return err('Unknown AI tool.');
  if (!topic?.trim()) return err('Write your topic or text first.');
  try {
    let img = null;
    if (image?.data && image?.mimeType) {
      if (!/^image\/(png|jpe?g|webp)$/.test(image.mimeType)) return err('Use a PNG, JPG or WebP image.');
      if (image.data.length > 5500000) return err('Image is too large. Use an image under about 4 MB.');
      img = { data: image.data, mimeType: image.mimeType };
    }
    const text = await geminiGenerate(user, def.prompt({ topic: topic.trim(), language, tone, platform }), img);
    await insert('ai_generations', { user_id: user.id, tool }).catch(() => {});
    return json({ text, tool: def.label });
  } catch (e) {
    if (e instanceof GeminiError) return err(e.message, e.message.startsWith('NO_KEY') ? 428 : 502);
    return err('AI generation failed. Please try again.', 500);
  }
}
