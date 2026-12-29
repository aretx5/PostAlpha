import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const page = Math.max(1, parseInt(new URL(req.url).searchParams.get('page') || '1'));
  const items = (await all('articles')).filter(a => a.user_id === user.id);
  return json({ items: items.slice((page - 1) * 10, page * 10), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / 10)) });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { title, body } = await req.json().catch(() => ({}));
  if (!body?.trim()) return err('Article body is empty.');
  const t = title?.trim() || body.split('\n')[0].replace(/^#\s*/, '').slice(0, 140) || 'Untitled article';
  const article = await insert('articles', { user_id: user.id, title: t, body: body.trim(), status: 'draft' });
  return json({ article });
}
