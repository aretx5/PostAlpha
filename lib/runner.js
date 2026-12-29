import { all, update } from './db';
import { publishToAccount } from './publish';
import { geminiGenerate } from './gemini';

export async function publishQueueItem(item) {
  const targetIds = JSON.parse(item.target_ids || '[]');
  const accounts = (await all('connected_accounts')).filter(a => targetIds.includes(a.id) && a.user_id === item.user_id);
  if (!accounts.length) {
    const result = 'No connected account selected.';
    await update('queue_posts', item.id, { status: 'failed', result });
    return { ok: false, results: [{ label: '—', ok: false, message: result }] };
  }
  const results = [];
  for (const acc of accounts) {
    const r = await publishToAccount(acc, { title: item.title, content: item.content });
    results.push({ label: acc.label, platform: acc.platform, ...r });
  }
  const ok = results.some(r => r.ok);
  const resultText = results.map(r => `${r.label}: ${r.ok ? 'OK' : 'Failed'} — ${r.message}${r.url ? ' ' + r.url : ''}`).join('\n');
  await update('queue_posts', item.id, { status: ok ? 'sent' : 'failed', result: resultText });
  return { ok, results };
}

export async function runAutomation(automation, user) {
  const account = (await all('connected_accounts')).find(a => a.id === automation.target_account_id && a.user_id === automation.user_id);
  if (!account) {
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: 'Target account not found. Connect it again in Accounts.' });
    return { ok: false, message: 'Target account not found.' };
  }
  const isBlog = account.platform === 'wordpress';
  const prompt = isBlog
    ? `Write a complete SEO blog article about: ${automation.topic}. Language: ${automation.language || 'English'}. Start with "# " title, hook introduction, ## headings, list, tips, conclusion. 700-1000 words. Fresh angle, do not repeat a generic article. Return only the article in Markdown.`
    : `Write one fresh, engaging social media post about: ${automation.topic}. Language: ${automation.language || 'English'}. Human tone, a question at the end, 3-5 hashtags. Return only the post text.`;
  try {
    const text = await geminiGenerate(user, prompt);
    const title = isBlog ? (text.split('\n')[0].replace(/^#\s*/, '').slice(0, 140)) : '';
    const r = await publishToAccount(account, { title, content: text });
    const msg = r.ok ? `Published to ${account.label}. ${r.url || ''}`.trim() : `Publish failed: ${r.message}`;
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: msg });
    return { ok: r.ok, message: msg, text };
  } catch (e) {
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: e.message });
    return { ok: false, message: e.message };
  }
}
