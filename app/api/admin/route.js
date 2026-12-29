import { all, remove, publicUser } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user || user.role !== 'admin') return err('Admin access only. Set ADMIN_EMAIL in Vercel env to your email.', 403);
  const [users, posts, queue] = await Promise.all([all('users'), all('community_posts'), all('queue_posts')]);
  return json({ users: users.map(publicUser), posts: posts.slice(0, 50), stats: { users: users.length, posts: posts.length, sent: queue.filter(q => q.status === 'sent').length } });
}
export async function DELETE(req) {
  const user = await currentUser(req);
  if (!user || user.role !== 'admin') return err('Admin access only.', 403);
  const { postId } = await req.json().catch(() => ({}));
  if (!postId) return err('Missing post id.');
  await remove('community_posts', postId);
  return json({ ok: true });
}
