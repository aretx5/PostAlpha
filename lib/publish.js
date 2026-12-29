import { decryptText } from './crypto';

export function accountConfig(account) {
  try { return JSON.parse(decryptText(account.config_enc) || '{}'); } catch { return {}; }
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(20000) });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 300) }; }
  return { ok: res.ok, status: res.status, data };
}

// Test a connection without posting. Returns {ok, message}
export async function testAccount(platform, cfg) {
  try {
    if (platform === 'telegram') {
      const r = await fetchJson(`https://api.telegram.org/bot${cfg.botToken}/getMe`);
      if (!r.data.ok) return { ok: false, message: r.data.description || 'Telegram rejected this bot token.' };
      return { ok: true, message: `Connected to bot @${r.data.result.username}. Make sure the bot is admin of ${cfg.chatId}.` };
    }
    if (platform === 'wordpress') {
      const base = cfg.siteUrl.replace(/\/$/, '');
      const auth = Buffer.from(`${cfg.username}:${cfg.appPassword}`).toString('base64');
      const r = await fetchJson(`${base}/wp-json/wp/v2/users/me`, { headers: { Authorization: `Basic ${auth}` } });
      if (!r.ok) return { ok: false, message: r.data.message || `WordPress returned ${r.status}. Check site URL, username and Application Password.` };
      return { ok: true, message: `Connected to WordPress as ${r.data.name || cfg.username}.` };
    }
    if (platform === 'facebook') {
      const r = await fetchJson(`https://graph.facebook.com/v21.0/${cfg.pageId}?fields=name&access_token=${encodeURIComponent(cfg.pageToken)}`);
      if (!r.ok) return { ok: false, message: r.data?.error?.message || 'Facebook rejected this Page token.' };
      return { ok: true, message: `Connected to Facebook Page "${r.data.name}".` };
    }
    if (platform === 'webhook') {
      const r = await fetchJson(cfg.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'PostAlpha', type: 'test', message: 'PostAlpha connection test' }) });
      if (!r.ok) return { ok: false, message: `Webhook returned HTTP ${r.status}.` };
      return { ok: true, message: 'Test JSON sent to your webhook successfully.' };
    }
    return { ok: false, message: 'Unknown platform.' };
  } catch (e) {
    return { ok: false, message: `Connection failed: ${e.message}` };
  }
}

// Publish content {title, content} to one account. Returns {ok, message, url?}
export async function publishToAccount(account, { title, content }) {
  const cfg = accountConfig(account);
  try {
    if (account.platform === 'telegram') {
      const text = title ? `${title}\n\n${content}` : content;
      const r = await fetchJson(`https://api.telegram.org/bot${cfg.botToken}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: cfg.chatId, text: text.slice(0, 4096) }),
      });
      if (!r.data.ok) return { ok: false, message: r.data.description || 'Telegram send failed.' };
      return { ok: true, message: 'Sent to Telegram.' };
    }
    if (account.platform === 'wordpress') {
      const base = cfg.siteUrl.replace(/\/$/, '');
      const auth = Buffer.from(`${cfg.username}:${cfg.appPassword}`).toString('base64');
      const postTitle = title || content.split('\n')[0].replace(/^#\s*/, '').slice(0, 120) || 'PostAlpha post';
      const html = content.split(/\n{2,}/).map(p => {
        if (p.startsWith('## ')) return `<h2>${p.slice(3)}</h2>`;
        if (p.startsWith('# ')) return '';
        return `<p>${p.replace(/\n/g, '<br>')}</p>`;
      }).join('\n');
      const r = await fetchJson(`${base}/wp-json/wp/v2/posts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
        body: JSON.stringify({ title: postTitle, content: html, status: 'publish' }),
      });
      if (!r.ok) return { ok: false, message: r.data.message || `WordPress returned ${r.status}.` };
      return { ok: true, message: 'Published on WordPress.', url: r.data.link };
    }
    if (account.platform === 'facebook') {
      const message = title ? `${title}\n\n${content}` : content;
      const r = await fetchJson(`https://graph.facebook.com/v21.0/${cfg.pageId}/feed`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: cfg.pageToken }),
      });
      if (!r.ok) return { ok: false, message: r.data?.error?.message || 'Facebook post failed.' };
      return { ok: true, message: 'Posted to Facebook Page.', url: `https://facebook.com/${r.data.id}` };
    }
    if (account.platform === 'webhook') {
      const r = await fetchJson(cfg.url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'PostAlpha', type: 'post', title: title || '', content, sent_at: new Date().toISOString() }),
      });
      if (!r.ok) return { ok: false, message: `Webhook returned HTTP ${r.status}.` };
      return { ok: true, message: 'Sent to webhook.' };
    }
    return { ok: false, message: 'This platform needs OAuth app approval and cannot post yet.' };
  } catch (e) {
    return { ok: false, message: `Publish failed: ${e.message}` };
  }
}
