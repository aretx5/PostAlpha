import { currentUser, json, err } from '@/lib/auth';
import { geminiGenerate } from '@/lib/gemini';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  let { url } = await req.json().catch(() => ({}));
  if (!url?.trim()) return err('Enter a website URL first.');
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url.trim();
  let html;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'PostAlpha-SEO-Checker/1.0' }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    if (!res.ok) return err(`That page returned HTTP ${res.status}. Check the URL and try again.`, 502);
    html = (await res.text()).slice(0, 800000);
  } catch (e) {
    return err(`Could not fetch that page: ${e.message}`, 502);
  }
  const pick = re => (html.match(re)?.[1] || '').replace(/<[^>]+>/g, '').trim();
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] || '';
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  const h2count = (html.match(/<h2[\s>]/gi) || []).length;
  const imgCount = (html.match(/<img[\s>]/gi) || []).length;
  const imgAlt = (html.match(/<img[^>]+alt=["'][^"']+["']/gi) || []).length;
  const hasSchema = /application\/ld\+json/i.test(html);
  const hasOg = /property=["']og:title["']/i.test(html);
  const hasCanonical = /rel=["']canonical["']/i.test(html);
  const hasViewport = /name=["']viewport["']/i.test(html);
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  const checks = [
    { label: 'Title tag', ok: title.length >= 15 && title.length <= 65, detail: title ? `"${title}" (${title.length} characters)` : 'Missing', fix: 'Write a clear title of 15-65 characters with your main keyword.' },
    { label: 'Meta description', ok: metaDesc.length >= 70 && metaDesc.length <= 170, detail: metaDesc ? `${metaDesc.length} characters` : 'Missing', fix: 'Add a meta description of 70-170 characters that makes people click.' },
    { label: 'One clear H1 heading', ok: h1.length === 1, detail: h1.length ? `${h1.length} found: ${h1[0].slice(0, 80)}` : 'None found', fix: 'Use exactly one H1 that says what the page is about.' },
    { label: 'Subheadings (H2)', ok: h2count >= 2, detail: `${h2count} found`, fix: 'Break the content with H2 subheadings so readers and AI can scan it.' },
    { label: 'Enough content', ok: words >= 300, detail: `${words} words`, fix: 'Aim for at least 300 useful words that fully answer the topic.' },
    { label: 'Structured data (schema)', ok: hasSchema, detail: hasSchema ? 'JSON-LD found' : 'Not found', fix: 'Add Article/FAQ schema so AI answers can quote your page correctly.' },
    { label: 'Open Graph tags', ok: hasOg, detail: hasOg ? 'og:title found' : 'Not found', fix: 'Add og:title, og:description and og:image for good social shares.' },
    { label: 'Canonical URL', ok: hasCanonical, detail: hasCanonical ? 'Found' : 'Not found', fix: 'Add a canonical link to avoid duplicate-content problems.' },
    { label: 'Mobile viewport', ok: hasViewport, detail: hasViewport ? 'Found' : 'Not found', fix: 'Add the viewport meta tag so the page works on phones.' },
    { label: 'Image alt text', ok: imgCount === 0 || imgAlt / imgCount >= 0.7, detail: `${imgAlt}/${imgCount} images have alt text`, fix: 'Give most images short, descriptive alt text.' },
  ];
  const score = Math.round((checks.filter(c => c.ok).length / checks.length) * 100);
  let aiTips = null;
  if (user.gemini_key_enc) {
    try {
      aiTips = await geminiGenerate(user, `You are an SEO/AEO expert. A page (${url}) scored ${score}/100. Title: ${title}. H1: ${h1[0] || 'none'}. Words: ${words}. Failed checks: ${checks.filter(c => !c.ok).map(c => c.label).join(', ') || 'none'}. Give 5 specific, practical improvements so Google and AI answers (ChatGPT, Gemini) can find and quote this page. Short bullet list.`);
    } catch { aiTips = null; }
  }
  return json({ url, score, title, words, checks, aiTips });
}
