import { decryptText } from './crypto';

export class GeminiError extends Error {}

export async function geminiGenerate(user, prompt) {
  if (!user?.gemini_key_enc) {
    throw new GeminiError('NO_KEY: Add your free Gemini API key first. Get it free from Google AI Studio (aistudio.google.com/apikey), then paste it in Settings > Gemini key.');
  }
  const key = decryptText(user.gemini_key_enc);
  if (!key) throw new GeminiError('Your saved Gemini key could not be read. Please remove it in Settings and add it again.');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.8, maxOutputTokens: 8192 } }),
      signal: AbortSignal.timeout(45000),
    });
  } catch (e) {
    throw new GeminiError('Could not reach Google Gemini. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini request failed (${res.status})`;
    if (res.status === 400 && /api key/i.test(msg)) throw new GeminiError('Your Gemini API key looks invalid. Copy a fresh key from Google AI Studio and save it in Settings.');
    if (res.status === 429) throw new GeminiError('Gemini free quota reached for now. Wait a little and try again, or check your quota in Google AI Studio.');
    throw new GeminiError(msg);
  }
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (!text.trim()) throw new GeminiError('Gemini returned an empty answer. Try again with a clearer topic.');
  return text.trim();
}

export const AI_TOOLS = {
  post: { label: 'Social Post Writer', prompt: i => `Write one engaging social media post about: ${i.topic}. Language: ${i.language || 'English'}. Tone: ${i.tone || 'friendly and natural'}. Platform: ${i.platform || 'Facebook'}. Keep it human, no spam, add a question at the end to get comments, and 3-5 relevant hashtags. Return only the post text.` },
  article: { label: 'Blog Article Writer', prompt: i => `Write a complete SEO blog article about: ${i.topic}. Language: ${i.language || 'English'}. Start with a catchy H1 title on the first line prefixed with "# ". Then an introduction with a hook, clear ## headings, short paragraphs, a bullet list where useful, practical tips, and a conclusion. Around 800-1100 words. Natural human writing, no keyword stuffing. Return only the article in Markdown.` },
  news: { label: 'News Article Writer', prompt: i => `Write a complete news article based on this headline/details: ${i.topic}. Language: ${i.language || 'English'}. Start with "# " headline, then a strong lead paragraph answering who/what/when/where, then ## sections with details and background, and a closing paragraph. Do not invent fake quotes or statistics; write generally where details are unknown. Return only the article in Markdown.` },
  picture: { label: 'Pictures to Article', prompt: i => `A blogger uploaded a picture described as: ${i.topic}. Write a full SEO blog article about exactly what the picture shows. Language: ${i.language || 'English'}. Start with "# " title, hook introduction, ## headings, a list, practical tips, conclusion. 600-900 words. Return only the article in Markdown.` },
  script: { label: 'Script and 5 Hooks', prompt: i => `Write a short-video (Reels/Shorts/TikTok) script about: ${i.topic}. Language: ${i.language || 'English'}. First give 5 scroll-stopping hooks numbered 1-5. Then the full spoken script (45-60 seconds) in short natural lines, with [pause] markers where needed, ending with a call to action. Return only hooks + script.` },
  carousel: { label: 'Carousel Text Writer', prompt: i => `Write carousel slide text about: ${i.topic}. Language: ${i.language || 'English'}. Give 7 slides. Format each as "Slide N: <short bold headline>" then 1-2 short lines. Slide 1 is a hook, last slide is a call to action. Keep every slide under 25 words. Return only the slides.` },
  caption: { label: 'Caption and Hashtags', prompt: i => `Write 3 caption options for this post/photo: ${i.topic}. Platform: ${i.platform || 'Instagram'}. Language: ${i.language || 'English'}. Each caption natural and human, with 8-12 relevant hashtags. Number them 1-3. Return only the captions.` },
  keywords: { label: 'Keyword Research', prompt: i => `Do keyword research for the niche/topic: ${i.topic}. Language/market: ${i.language || 'English'}. Give: 10 main keywords, 10 long-tail keywords, search intent for each group, 5 article title ideas that can rank, and 5 questions people ask about this topic. Use clear headings and lists. Be honest that volumes are estimates.` },
  pinterest: { label: 'Pinterest Image Prompts', prompt: i => `Create 5 Pinterest pin image prompts about: ${i.topic}. Each prompt is for an AI image generator, tall 2:3 vertical image, detailed: subject, style, colours, lighting, text space at top, and the exact hook text to write on the pin. Number them 1-5. Return only the prompts.` },
  pincaption: { label: 'Pin Caption Writer', prompt: i => `Write 5 Pinterest pin titles + descriptions about: ${i.topic}. Language: ${i.language || 'English'}. Each: a click-worthy title (under 100 characters) and a keyword-rich description (2-3 sentences) ending with a call to action. Number them 1-5.` },
  boardplan: { label: 'Pinterest Board Planner', prompt: i => `Make a Pinterest board plan for this niche: ${i.topic}. Give 8 board names with descriptions, 5 pin ideas per board, best posting times, and a simple 7-day pinning schedule. Use clear headings.` },
  trending: { label: 'Trending Topics', prompt: i => `Give 10 fresh content topic ideas that are likely to perform well right now in this niche: ${i.topic}. Language: ${i.language || 'English'}. For each: the topic, why it works now, best platform, and a hook line. Number them 1-10.` },
  translate: { label: 'Translator', prompt: i => `Translate the following text to ${i.language || 'Urdu'}. Keep the meaning, tone and formatting. Return only the translation.\n\n${i.topic}` },
  shorts: { label: 'Shorts Ideas', prompt: i => `Give 10 viral short-video ideas about: ${i.topic}. Language: ${i.language || 'English'}. For each: title, first-3-seconds hook, what happens in the video in 2 lines, and the ending twist or call to action. Number them 1-10.` },
  improve: { label: 'Improve Post', prompt: i => `Improve this social media post. Make it more engaging and natural, keep the same language and meaning, fix mistakes, add a question at the end and 3-5 hashtags if missing. Return only the improved post.\n\n${i.topic}` },
};
