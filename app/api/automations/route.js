import { all, insert } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';

export async function GET(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const items = (await all('automations')).filter(a => a.user_id === user.id)
    .map(a => ({ ...a, config: safeParse(a.config) }));
  return json({ items });
}
function safeParse(v) { try { return v ? JSON.parse(v) : {}; } catch { return {}; } }
export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const body = await req.json().catch(() => ({}));
  const { name, topic, language, targetAccountId, targetAccountIds, postsPerDay, runTime, config } = body;
  if (!name?.trim() || !topic?.trim()) return err('Give the automation a name and a topic.');
  const targets = Array.isArray(targetAccountIds) && targetAccountIds.length ? targetAccountIds : (targetAccountId ? [targetAccountId] : []);
  if (!targets.length) return err('Select at least one connected account. Connect one in Accounts first.');
  const cfg = { ...(config && typeof config === 'object' ? config : {}), targetAccountIds: targets };
  const item = await insert('automations', {
    user_id: user.id, name: name.trim(), topic: topic.trim(), language: language || cfg.language || 'English',
    target_account_id: targets[0],
    posts_per_day: Math.min(24, Math.max(1, parseInt(postsPerDay ?? cfg.postsPerDay) || 3)),
    run_time: runTime || cfg.fromTime || '08:00', active: true, last_run: null, last_result: '',
    config: JSON.stringify(cfg),
  });
  return json({ item: { ...item, config: cfg } });
}
