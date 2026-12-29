import { all, hasNeon } from '@/lib/db';
import { currentUser, json } from '@/lib/auth';

export async function GET(req) {
  const [users, posts, queue, articles, automations, accounts] = await Promise.all([
    all('users'), all('community_posts'), all('queue_posts'), all('articles'), all('automations'), all('connected_accounts'),
  ]);
  const user = await currentUser(req);
  const mine = user ? {
    queue: queue.filter(q => q.user_id === user.id).length,
    scheduled: queue.filter(q => q.user_id === user.id && q.status === 'scheduled').length,
    sent: queue.filter(q => q.user_id === user.id && q.status === 'sent').length,
    articles: articles.filter(a => a.user_id === user.id).length,
    automations: automations.filter(a => a.user_id === user.id).length,
    activeAutomations: automations.filter(a => a.user_id === user.id && a.active).length,
    accounts: accounts.filter(a => a.user_id === user.id).length,
    communityPosts: posts.filter(p => p.user_id === user.id).length,
    waiting: queue.filter(q => q.user_id === user.id && ['draft', 'scheduled'].includes(q.status)).length,
    failed: queue.filter(q => q.user_id === user.id && q.status === 'failed').length,
    sent30: queue.filter(q => q.user_id === user.id && q.status === 'sent' && Date.now() - new Date(q.created_at).getTime() < 30 * 86400e3).length,
    failed30: queue.filter(q => q.user_id === user.id && q.status === 'failed' && Date.now() - new Date(q.created_at).getTime() < 30 * 86400e3).length,
    hasGemini: !!user.gemini_key_enc,
  } : null;
  return json({
    neon: hasNeon,
    total: { members: users.length, communityPosts: posts.length, postsSent: queue.filter(q => q.status === 'sent').length, articles: articles.length },
    mine,
  });
}
