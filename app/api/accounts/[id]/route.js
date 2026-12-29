import { all, remove } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function DELETE(req, { params }) {
  const { id } = await params;
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const account = (await all('connected_accounts')).find(a => a.id === id && a.user_id === user.id);
  if (!account) return err('Account not found.', 404);
  await remove('connected_accounts', id);
  return json({ ok: true });
}
