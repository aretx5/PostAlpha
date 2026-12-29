import { currentUser, json, err } from '@/lib/auth';

function guardUrl(raw) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch { return null; }
  if (!['http:', 'https:'].includes(u.protocol)) return null;
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host === '::1') return null;
  return u;
}
const strip = s => (s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const pick = (block, tag) => strip(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))?.[1] || '');

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { url } = await req.json().catch(() => ({}));
  if (!url?.trim()) return err('Enter your website or RSS feed URL first.');
  const u = guardUrl(url.trim());
  if (!u) return err('That URL is not allowed. Use a public http/https website or feed URL.');
  const candidates = [u.toString()];
  if (!/\.(xml|rss|atom)$/i.test(u.pathname) && !/feed/i.test(u.pathname)) {
    candidates.push(new URL('/feed', u.origin).toString(), new URL('/rss.xml', u.origin).toString(), new URL('/atom.xml', u.origin).toString());
  }
  let lastError = '';
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { headers: { 'User-Agent': 'PostAlpha-RSS/1.0', Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(12000), redirect: 'follow' });
      if (!res.ok) { lastError = `HTTP ${res.status}`; continue; }
      const xml = (await res.text()).slice(0, 1000000);
      const blocks = [...xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)].map(m => m[1]);
      const entries = blocks.length ? blocks : [...xml.matchAll(/<entry[\s>]([\s\S]*?)<\/entry>/gi)].map(m => m[1]);
      if (!entries.length) { lastError = 'No articles found in that feed.'; continue; }
      const items = entries.slice(0, 20).map(b => {
        let link = pick(b, 'link');
        if (!link) link = b.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || '';
        return {
          title: pick(b, 'title') || 'Untitled',
          link,
          date: pick(b, 'pubDate') || pick(b, 'published') || pick(b, 'updated') || '',
          summary: (pick(b, 'description') || pick(b, 'summary') || pick(b, 'content')).slice(0, 400),
        };
      }).filter(i => i.link);
      if (!items.length) { lastError = 'Feed found but articles have no links.'; continue; }
      const feedTitle = pick(xml.split(/<item[\s>]|<entry[\s>]/i)[0], 'title');
      return json({ feedUrl: candidate, feedTitle, items });
    } catch (e) { lastError = e.message; }
  }
  return err(`Could not read that feed (${lastError}). Paste the direct RSS/Atom feed URL, e.g. yoursite.com/feed`, 502);
}
