import { all, update } from './db';
import { publishToAccount } from './publish';
import { geminiGenerate } from './gemini';

export function parseConfig(a) { try { return a?.config ? JSON.parse(a.config) : {}; } catch { return {}; } }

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
  const cfg = parseConfig(automation);
  const targetIds = cfg.targetAccountIds?.length ? cfg.targetAccountIds : [automation.target_account_id];
  const accounts = (await all('connected_accounts')).filter(a => targetIds.includes(a.id) && a.user_id === automation.user_id);
  if (!accounts.length) {
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: 'Target account not found. Connect it again in Accounts.' });
    return { ok: false, message: 'Target account not found.' };
  }
  const language = cfg.language || automation.language || 'English';
  const words = cfg.lengthWords || '60-110';
  const sourceNote = cfg.source === 'trending' ? 'Pick a fresh angle that fits what people are searching and sharing right now. ' : '';
  const seriesNote = cfg.series && cfg.series !== 'off' ? `This is one part of a ${cfg.series}-part series; label it clearly (for example "Part 1/${cfg.series}") and end by teasing the next part. ` : '';
  const carouselNote = cfg.carousel ? 'Format as 5 carousel points: a hook line, then points 1-5, then a closing question. ' : '';
  const hashtagNote = cfg.hashtags === false ? 'Do not add hashtags. ' : 'End with 2-3 relevant hashtags. ';
  try {
    const results = [];
    let lastText = '';
    for (const account of accounts) {
      const isBlog = account.platform === 'wordpress';
      const prompt = isBlog
        ? `Write a complete SEO blog article about: ${automation.topic}. Language: ${language}. ${sourceNote}Start with "# " title, hook introduction, ## headings, list, tips, conclusion. 700-1000 words. Fresh angle. Return only the article in Markdown.`
        : `Write one fresh, engaging social media post about: ${automation.topic}. Language: ${language}. Length: ${words} words. ${sourceNote}${seriesNote}${carouselNote}Human tone, a question to get comments. ${hashtagNote}Return only the post text.`;
      let text = await geminiGenerate(user, prompt);
      if (!isBlog && cfg.link) text += `\n\n${cfg.textBeforeLink ? cfg.textBeforeLink + ' ' : ''}${cfg.link}`;
      lastText = text;
      const title = isBlog ? text.split('\n')[0].replace(/^#\s*/, '').slice(0, 140) : '';
      const r = await publishToAccount(account, { title, content: text });
      results.push(`${account.label}: ${r.ok ? 'Published' : 'Failed — ' + r.message}${r.url ? ' ' + r.url : ''}`);
    }
    const notes = [];
    if (cfg.addPicture) notes.push('Picture design is saved in the automation; text publishing does not attach a generated picture yet.');
    if (cfg.firstComment) notes.push(`First comment ready to paste: ${(cfg.firstCommentText || '').replace('{link}', cfg.firstCommentLink || cfg.link || '')}`);
    const msg = [...results, ...notes].join('\n');
    const ok = results.some(r => r.includes(': Published'));
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: msg });
    return { ok, message: msg, text: lastText };
  } catch (e) {
    await update('automations', automation.id, { last_run: new Date().toISOString(), last_result: e.message });
    return { ok: false, message: e.message };
  }
}
