import { all, remove } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function DELETE(req, { params }) {
  const { id } = await params;
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const article = (await all('articles')).find(a => a.id === id && a.user_id === user.id);
  if (!article) return err('Article not found.', 404);
  await remove('articles', id);
  return json({ ok: true });
}
