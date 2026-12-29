import { all, remove, update } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';
import { publishQueueItem } from '@/lib/runner';

async function own(req, id) {
  const user = await currentUser(req);
  if (!user) return { error: err('Please log in first.', 401) };
  const item = (await all('queue_posts')).find(q => q.id === id && q.user_id === user.id);
  if (!item) return { error: err('Post not found.', 404) };
  return { user, item };
}
export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await own(req, id);
  if (error) return error;
  await remove('queue_posts', id);
  return json({ ok: true });
}
export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, item } = await own(req, id);
  if (error) return error;
  const { action, targetIds } = await req.json().catch(() => ({}));
  if (action === 'publish') {
    let it = item;
    if (targetIds?.length) it = await update('queue_posts', id, { target_ids: JSON.stringify(targetIds) });
    const r = await publishQueueItem(it);
    return json({ ok: r.ok, results: r.results });
  }
  if (action === 'cancel') {
    await update('queue_posts', id, { status: 'draft', scheduled_at: null });
    return json({ ok: true });
  }
  return err('Unknown action.');
}
