import { all, update } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';
import { publishToAccount } from '@/lib/publish';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { articleId, accountId } = await req.json().catch(() => ({}));
  const article = (await all('articles')).find(a => a.id === articleId && a.user_id === user.id);
  const account = (await all('connected_accounts')).find(a => a.id === accountId && a.user_id === user.id);
  if (!article) return err('Article not found.', 404);
  if (!account) return err('Select a connected account first. Connect WordPress in Accounts.');
  const r = await publishToAccount(account, { title: article.title, content: article.body });
  if (r.ok) await update('articles', article.id, { status: 'published' });
  return json(r, r.ok ? 200 : 502);
}
