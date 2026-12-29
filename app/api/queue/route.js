import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';
import { publishQueueItem } from '@/lib/runner';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const url = new URL(req.url);
  const status = url.searchParams.get('status') || '';
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1'));
  let items = (await all('queue_posts')).filter(q => q.user_id === user.id);
  if (status) items = items.filter(q => q.status === status);
  const total = items.length;
  return json({ items: items.slice((page - 1) * 10, page * 10), total, page, pages: Math.max(1, Math.ceil(total / 10)) });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { content, title, targetIds, mode, scheduledAt } = await req.json().catch(() => ({}));
  if (!content?.trim()) return err('Write your post first.');
  if (mode !== 'draft' && (!targetIds || !targetIds.length)) return err('Select at least one connected account, or save as draft.');
  if (mode === 'schedule' && !scheduledAt) return err('Pick a date and time for scheduling.');
  const item = await insert('queue_posts', {
    user_id: user.id, content: content.trim(), title: title?.trim() || '',
    target_ids: JSON.stringify(targetIds || []),
    status: mode === 'draft' ? 'draft' : mode === 'schedule' ? 'scheduled' : 'sending',
    scheduled_at: mode === 'schedule' ? new Date(scheduledAt).toISOString() : null, result: '',
  });
  if (mode === 'now') {
    const r = await publishQueueItem(item);
    return json({ item: { ...item, status: r.ok ? 'sent' : 'failed' }, results: r.results });
  }
  return json({ item });
}
