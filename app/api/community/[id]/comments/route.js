import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req, { params }) {
  const { id } = await params;
  const comments = (await all('community_comments')).filter(c => c.post_id === id).reverse();
  return json({ comments });
}
export async function POST(req, { params }) {
  const { id } = await params;
  const user = await currentUser(req);
  if (!user) return err('Please log in to comment.', 401);
  const { body } = await req.json().catch(() => ({}));
  if (!body?.trim()) return err('Write your comment first.');
  const comment = await insert('community_comments', { post_id: id, user_id: user.id, author_name: user.name, body: body.trim().slice(0, 2000) });
  return json({ comment });
}
