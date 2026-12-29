import { decryptText } from './crypto';

export class GeminiError extends Error {}

export function userKeys(user) {
  const keys = [];
  if (user?.gemini_keys_enc) {
    try { const arr = JSON.parse(decryptText(user.gemini_keys_enc) || '[]'); if (Array.isArray(arr)) keys.push(...arr.filter(Boolean)); } catch {}
  }
  if (user?.gemini_key_enc) {
    const k = decryptText(user.gemini_key_enc);
    if (k && !keys.includes(k)) keys.unshift(k);
  }
  return keys;
}

async function callGemini(key, prompt, image) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: image ? [{ text: prompt }, { inline_data: { mime_type: image.mimeType, data: image.data } }] : [{ text: prompt }] }], generationConfig: { temperature: 0.8, maxOutputTokens: 8192 } }),
      signal: AbortSignal.timeout(45000),
    });
  } catch (e) {
    throw new GeminiError('Could not reach Google Gemini. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini request failed (${res.status})`;
    if (res.status === 400 && /api key/i.test(msg)) throw new GeminiError('Your Gemini API key looks invalid. Copy a fresh key from Google AI Studio and save it in Gemini settings.');
    if (res.status === 429) throw new GeminiError('Gemini free quota reached for now. Wait a little and try again, or add another free key in Gemini settings.');
    throw new GeminiError(msg);
  }
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (!text.trim()) throw new GeminiError('Gemini returned an empty answer. Try again with a clearer topic.');
  return text.trim();
}

export async function geminiGenerate(user, prompt, image) {
  const keys = userKeys(user);
  if (!keys.length) {
    throw new GeminiError('NO_KEY: Add your free Gemini API key first. Get it free from Google AI Studio (aistudio.google.com/apikey), then paste it in Gemini settings.');
  }
  let lastErr = null;
  for (const key of keys) {
    try { return await callGemini(key, prompt, image); }
    catch (e) {
      lastErr = e;
      // Quota or invalid key: try the next saved key before giving up.
      if (/quota|invalid/i.test(e.message)) continue;
      throw e;
    }
  }
  throw lastErr;
}

export async function geminiTestKey(key) {
  const text = await callGemini(key, 'Reply with exactly: Gemini is working');
  return text.slice(0, 120);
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
  linkposts: { label: 'Turn a Link into Posts', prompt: i => `Turn this link content into 5 ready-to-post social media posts. Language: ${i.language || 'English'}. Each post different angle (hook, story, tips, question, quote), human tone, 3-5 hashtags each. Number them 1-5. Return only the posts.\n\n${i.topic}` },
  shortsgen: { label: 'Shorts Generator', prompt: i => `Generate 5 complete short videos (Reels/Shorts/TikTok) about: ${i.topic}. Language: ${i.language || 'English'}. For each short give exactly: "Short N", "Hook:" first 3 seconds line, "Script:" spoken lines for 30-45 seconds, "Caption:" with hashtags. Separate shorts with a line of ---. Return only the 5 shorts.` },
  prompts: { label: 'Prompts Content', prompt: i => `Create before/after image content prompts about: ${i.topic}. Language: ${i.language || 'English'}. Give: 5 before/after AI image prompt pairs (Before prompt + After prompt, detailed, same angle), 3 blog article ideas using these images, and 3 reel ideas with hooks. Use clear headings.` },
  bilibili: { label: 'Bilibili', prompt: i => `Prepare a Bilibili video package about: ${i.topic}. Give: 3 Chinese (Simplified) title options with English meaning in brackets, a Chinese description, 10 Chinese tags, and a spoken script outline in ${i.language || 'English'} with Chinese hook line at the start. Use clear headings.` },
  quiz: { label: 'Quiz Maker', prompt: i => `Create a quiz about: ${i.topic}. Language: ${i.language || 'English'}. Return ONLY valid JSON, no markdown fences, in this exact shape: {"title":"...","questions":[{"q":"...","options":["...","...","...","..."],"answer":0,"why":"short explanation"}]}. Make 8 questions, answer is the index (0-3) of the correct option. Facts must be correct.` },
  threads: { label: 'Threads Grow', prompt: i => `Make a Threads growth plan for: ${i.topic}. Language: ${i.language || 'English'}. The plan length is in the topic if given (14, 21 or 30 days, default 14). For each day: post type, exact post text ready to copy, and one reply/engagement action. Keep posts short and human. Start with a 3-line strategy summary.` },
  audio: { label: 'Audio Maker', prompt: i => `Write a long audio story/script about: ${i.topic}. Language: ${i.language || 'English'}. Split into "Part 1" and "Part 2" with those exact headings. Each part is spoken narration only (no stage directions), natural sentences, around 450-600 words per part, ending Part 1 on a cliffhanger and Part 2 with a satisfying ending.` },
  music: { label: 'Music Scripts Maker', prompt: i => `Create an AI music package for acemusic.ai / Suno style tools about: ${i.topic}. Give: 1) Style prompt (genre like phonk/funk/BGM, mood, instruments, BPM, key), 2) Song structure with timestamps (intro, build, drop, breakdown, outro), 3) Lyrics or vocal chops if suitable, 4) Title ideas (5), 5) Negative prompt (what to avoid). Use clear headings.` },
  traffic: { label: 'Traffic Gainer', prompt: i => `Turn this blog article/topic into a traffic reel: ${i.topic}. Language: ${i.language || 'English'}. Give: 1) 3 hook lines for the first 3 seconds, 2) a 30-second spoken script that teaches the best part and stops before the full answer, 3) on-screen text lines, 4) caption ending with "Full article link in the first comment", 5) the exact first-comment text with a placeholder for the link. Use clear headings.` },
  pinaffiliate: { label: 'Pin Affiliate', prompt: i => `Create Pinterest affiliate pin content for this product/link: ${i.topic}. Language: ${i.language || 'English'}. Give: 5 pin titles (under 100 characters), 3 keyword-rich pin descriptions with a call to action, 10 hashtags/keywords, and 3 tall pin image prompt ideas. Use clear headings. Do not invent prices or fake reviews.` },
  pinblogger: { label: 'Pin Blogger', prompt: i => `For this topic, create a blog article plus its Pinterest pin: ${i.topic}. Language: ${i.language || 'English'}. First the article in Markdown starting with "# " title, hook intro, ## headings, list, conclusion (600-800 words). Then a heading "## Pin text" with pin title, pin description and the hook text to write on the tall pin image.` },
  blogger: { label: 'Blogger Article', prompt: i => `Write a complete Blogger blog article about: ${i.topic}. Language: ${i.language || 'English'}. Start with "# " title, hook introduction, ## headings, short paragraphs, a bullet list, practical tips, conclusion, and a final line "Labels: label1, label2, label3". Around 800-1000 words. Return only the article in Markdown.` },
  faceless: { label: 'Faceless Studio Script', prompt: i => `Write a faceless short-video script about: ${i.topic}. Language: ${i.language || 'English'}. Give: "Hook:" line, then 6 scenes numbered, each with "Scene N" spoken line (one short sentence) and "Visual:" what to show on screen. End with a call to action line. Keep total speaking time 35-50 seconds.` },
  trendingcountry: { label: 'Trending Now', prompt: i => `Give 12 content ideas likely to perform well right now for this country and niche: ${i.topic}. Language: ${i.language || 'English'}. For each: topic, why it works now, best platform, hook line. Number 1-12. Be honest these are AI estimates from patterns, not live search data.` }
,
  hooks: { label: '5 Hooks', prompt: i => `Give exactly 5 scroll-stopping hooks for a video about: ${i.topic}. Language: ${i.language || 'Roman Urdu'}. Number them 1-5, one hook per line, each under 15 words, spoken style. Return only the 5 hooks.` },
  fullscript: { label: 'Full Script', prompt: i => `Write a full spoken video script. Topic and chosen hook and length are in this brief: ${i.topic}. Language: ${i.language || 'Roman Urdu'}. Start with the hook exactly, then natural spoken lines with [pause] markers, simple words, strong ending with a call to action. Return only the script.` },
  quizideas: { label: 'Quiz Ideas', prompt: i => `Give 5 quiz topic ideas in this category: ${i.topic}. Language: ${i.language || 'English'}. Number 1-5, each with a catchy quiz title and one sample question. Return only the ideas.` },
  audioideas: { label: 'Audio Story Ideas', prompt: i => `Give 5 long audio story ideas in this category: ${i.topic}. Language: ${i.language || 'Hindi'}. Number 1-5, each with a title and a 2-line story hook ending on a cliffhanger. Return only the ideas.` },
  musicideas: { label: 'Music Ideas', prompt: i => `Give 5 AI music track ideas in this style: ${i.topic}. Number 1-5, each with a track title, mood, BPM and a one-line style prompt for acemusic.ai / Suno. Return only the ideas.` },
  topics5: { label: '5 Topics', prompt: i => `Give 5 documentary/video topic ideas about: ${i.topic}. Language: ${i.language || 'Urdu'}. Number 1-5, each with a strong title and a 2-line angle. Return only the topics.` },
  trendranked: { label: 'Trending Ranked', prompt: i => `List 10 topics likely trending now for: ${i.topic}. Language: ${i.language || 'English'}. For each give exactly: "N. Topic — est. searches: X — why now: one line — headline: one news-style headline". These are AI estimates from patterns, not live data; say so in one short line at the top. Return only the list.` },
  carouselauto: { label: 'Carousel Slides', prompt: i => `Write carousel slide text. Brief (subject, slides count): ${i.topic}. Language: ${i.language || 'English'}. Format each as "Slide N: <short bold headline>" then 1-2 short lines. Slide 1 hook, last slide call to action. Return only the slides.` }
};
