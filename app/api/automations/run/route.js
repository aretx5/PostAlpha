import { all } from '@/lib/db';
import { currentUser, json, err } from '@/lib/auth';
import { runAutomation } from '@/lib/runner';

export async function POST(req) {
  const user = await currentUser(req);
  if (!user) return err('Please log in first.', 401);
  const { id } = await req.json().catch(() => ({}));
  const item = (await all('automations')).find(a => a.id === id && a.user_id === user.id);
  if (!item) return err('Automation not found.', 404);
  const r = await runAutomation(item, user);
  return json(r, r.ok ? 200 : 502);
}
