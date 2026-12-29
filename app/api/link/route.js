import { currentUser, json, err } from '@/lib/auth';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  let { url } = await req.json().catch(() => ({}));
  if (!url?.trim()) return err('Paste a link first.');
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url.trim();
  let u;
  try { u = new URL(url); } catch { return err('That link does not look valid.'); }
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return err('That URL is not allowed. Use a public link.');
  try {
    const res = await fetch(u.toString(), { headers: { 'User-Agent': 'PostAlpha-Link/1.0' }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    if (!res.ok) return err(`That page returned HTTP ${res.status}. Check the link and try again.`, 502);
    const html = (await res.text()).slice(0, 800000);
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g, '').trim();
    const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 6000);
    if (text.length < 80) return err('That page had almost no readable text. Try an article link.', 502);
    return json({ url: u.toString(), title, text });
  } catch (e) {
    return err(`Could not fetch that link: ${e.message}`, 502);
  }
}
