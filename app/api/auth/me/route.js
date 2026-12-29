import { currentUser, json, err, clearCookie } from '@/lib/auth';
import { update, remove, removeWhere, publicUser, hasNeon } from '@/lib/db';
import { usingDevSecret } from '@/lib/crypto';

export async function GET(req) {
  const user = await currentUser(req);
  return json({ user: publicUser(user), neon: hasNeon, devSecret: usingDevSecret });
}
export async function PATCH(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { name } = await req.json().catch(() => ({}));
  if (!name?.trim()) return err('Name cannot be empty.');
  const updated = await update('users', user.id, { name: name.trim() });
  return json({ user: publicUser(updated) });
}
export async function DELETE(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  await removeWhere('community_posts', 'user_id', user.id);
  await removeWhere('community_comments', 'user_id', user.id);
  await removeWhere('community_likes', 'user_id', user.id);
  await removeWhere('connected_accounts', 'user_id', user.id);
  await removeWhere('queue_posts', 'user_id', user.id);
  await removeWhere('articles', 'user_id', user.id);
  await removeWhere('automations', 'user_id', user.id);
  await remove('users', user.id);
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
}
