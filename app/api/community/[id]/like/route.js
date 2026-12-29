import { all, insert, remove } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function POST(req, { params }) {
  const { id } = await params;
  const user = await currentUser(req);
  if (!user) return err('Please log in to like posts.', 401);
  const likes = await all('community_likes');
  const existing = likes.find(l => l.post_id === id && l.user_id === user.id);
  if (existing) await remove('community_likes', existing.id);
  else await insert('community_likes', { post_id: id, user_id: user.id });
  const count = (await all('community_likes')).filter(l => l.post_id === id).length;
  return json({ liked: !existing, likeCount: count });
}
