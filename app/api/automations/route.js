import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const items = (await all('automations')).filter(a => a.user_id === user.id);
  return json({ items });
}
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { name, topic, language, targetAccountId, postsPerDay, runTime } = await req.json().catch(() => ({}));
  if (!name?.trim() || !topic?.trim()) return err('Give the automation a name and a topic.');
  if (!targetAccountId) return err('Select a connected account as the target. Connect one in Accounts first.');
  const item = await insert('automations', {
    user_id: user.id, name: name.trim(), topic: topic.trim(), language: language || 'English',
    target_account_id: targetAccountId, posts_per_day: Math.min(10, Math.max(1, parseInt(postsPerDay) || 1)),
    run_time: runTime || '09:00', active: true, last_run: null, last_result: '',
  });
  return json({ item });
}
