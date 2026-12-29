import { all, findUserById } from '@/lib/db';
import { json, err } from '@/lib/auth';
import { publishQueueItem, runAutomation, parseConfig } from '@/lib/runner';

export async function GET(req) {
  const secret = process.env.CRON_SECRET || process.env.POSTALPHA_CRON_SECRET;
  const auth = req.headers.get('authorization') || '';
  const url = new URL(req.url);
  if (secret && auth !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret)
    return err('Unauthorized cron request.', 401);
  const now = Date.now();
  const queue = (await all('queue_posts')).filter(q => q.status === 'scheduled' && q.scheduled_at && new Date(q.scheduled_at).getTime() <= now);
  const queueResults = [];
  for (const item of queue) queueResults.push({ id: item.id, ...(await publishQueueItem(item)) });
  const automations = (await all('automations')).filter(a => a.active);
  const autoResults = [];
  for (const a of automations) {
    const last = a.last_run ? new Date(a.last_run).getTime() : 0;
    const cfg = parseConfig(a);
    const waitH = parseFloat(cfg.waitHours);
    const gapMs = (waitH > 0 ? waitH : 24 / Math.max(1, a.posts_per_day || 1)) * 3600 * 1000;
    if (now - last < gapMs) continue;
    if (cfg.fromTime && cfg.untilTime) {
      const h = new Date(now).getUTCHours();
      const from = parseInt(cfg.fromTime), until = parseInt(cfg.untilTime);
      if (!Number.isNaN(from) && !Number.isNaN(until) && (h < from || h >= until)) continue;
    }
    const user = await findUserById(a.user_id);
    if (!user) continue;
    const r = await runAutomation(a, user);
    autoResults.push({ id: a.id, name: a.name, ok: r.ok, message: r.message });
  }
  return json({ ok: true, queueRun: queueResults.length, automationsRun: autoResults.length, autoResults });
}
