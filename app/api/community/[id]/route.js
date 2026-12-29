import { all, remove, removeWhere } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function DELETE(req, { params }) {
  const { id } = await params;
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const post = (await all('community_posts')).find(p => p.id === id);
  if (!post) return err('Post not found.', 404);
  if (post.user_id !== user.id && user.role !== 'admin') return err('You can only delete your own posts.', 403);
  await removeWhere('community_comments', 'post_id', id);
  await removeWhere('community_likes', 'post_id', id);
  await remove('community_posts', id);
  return json({ ok: true });
}
