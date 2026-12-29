'use client';
import { useEffect, useState } from 'react';
import { api, useToast, ConfirmModal, Icon } from '@/components/ui';
import { StatChips, ToolFooter } from '@/components/toolkit';

const REAL = {
  telegram: {
    name: 'Telegram', icon: 'Send', blurb: 'Post to your channel with your own bot. Create a bot with @BotFather, add it as channel admin.',
    fields: [['botToken', 'Bot token', '123456:ABC-DEF…'], ['chatId', 'Channel username or chat ID', '@mychannel']],
  },
  wordpress: {
    name: 'WordPress', icon: 'Globe', blurb: 'Publish articles to your site. In WordPress: Users → Profile → Application Passwords.',
    fields: [['siteUrl', 'Site URL', 'https://yourblog.com'], ['username', 'WordPress username', 'admin'], ['appPassword', 'Application Password', 'xxxx xxxx xxxx xxxx']],
  },
  facebook: {
    name: 'Facebook Page', icon: 'Facebook', blurb: 'Post to your Page with a Page access token from Meta Graph API Explorer (pages_manage_posts). A System User token from Business Settings never expires — that is the recommended way.',
    fields: [['pageId', 'Page ID', '1234567890'], ['pageToken', 'Page access token', 'EAAB…']],
  },
  webhook: {
    name: 'Webhook', icon: 'Webhook', blurb: 'Every post is sent as JSON to your URL — connect Make, Zapier, n8n or your own server.',
    fields: [['url', 'Webhook URL', 'https://…']],
  },
};

// The 10 posting platforms, how each one connects, and its honest status today.
const PLATFORMS = [
  { key: 'facebook', name: 'Facebook Page', icon: 'Facebook', method: 'System User token from Meta Business Settings — never expires.', live: true },
  { key: 'instagram', name: 'Instagram', icon: 'Instagram', method: 'Your own Meta app with instagram_content_publish approval.', live: false },
  { key: 'x', name: 'X (Twitter)', icon: 'Twitter', method: 'Cookie / session sign-in from your own browser session.', live: false },
  { key: 'threads', name: 'Threads', icon: 'AtSign', method: 'Your own Meta app with threads_content_publish approval.', live: false },
  { key: 'pinterest', name: 'Pinterest', icon: 'Pin', method: 'One-click OAuth once the Pinterest app is approved.', live: false },
  { key: 'telegram', name: 'Telegram', icon: 'Send', method: 'Your own bot from @BotFather, added as channel admin.', live: true },
  { key: 'tiktok', name: 'TikTok', icon: 'Music2', method: 'Direct post API after audit, or self-upload the finished video.', live: false },
  { key: 'youtube', name: 'YouTube Shorts', icon: 'Youtube', method: 'Google OAuth with YouTube upload scope approval.', live: false },
  { key: 'dailymotion', name: 'Dailymotion', icon: 'Video', method: 'Dailymotion partner API approval.', live: false },
  { key: 'bluesky', name: 'Bluesky', icon: 'Cloud', method: 'App password from your Bluesky settings — no app review.', live: false },
];

export default function Accounts() {
  const [toast, showToast] = useToast();
  const [accounts, setAccounts] = useState(null);
  const [platform, setPlatform] = useState('telegram');
  const [label, setLabel] = useState('');
  const [config, setConfig] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = () => api('/api/accounts').then(d => setAccounts(d.accounts)).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  async function test() {
    setBusy('test'); setError(''); setOk('');
    try { const d = await api('/api/accounts/test', { method: 'POST', body: JSON.stringify({ platform, config }) }); setOk(d.message); }
    catch (e) { setError(e.message); }
    setBusy('');
  }
  async function connect() {
    setBusy('connect'); setError(''); setOk('');
    try {
      const d = await api('/api/accounts', { method: 'POST', body: JSON.stringify({ platform, label, config }) });
      showToast(d.message || 'Account connected.');
      setLabel(''); setConfig({});
      load();
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  async function remove() {
    setBusy('delete');
    try { await api(`/api/accounts/${deleteId}`, { method: 'DELETE' }); showToast('Account removed.'); setDeleteId(null); load(); }
    catch (e) { setError(e.message); }
    setBusy('');
  }
  const def = REAL[platform];
  const countFor = key => (accounts || []).filter(a => a.platform === key).length;
  const liveCount = PLATFORMS.filter(p => p.live).length;

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Remove this account?" body="PostAlpha will stop posting to it and its saved token will be deleted. Automations using it will need a new target." confirmLabel="Remove account" danger busy={busy === 'delete'} onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Connected accounts</h1><p>Connect once, post everywhere. Tokens are encrypted and never shown again. Free: up to 3 accounts per platform.</p></div>
      </div>
      <StatChips items={[
        ['accounts connected', accounts === null ? '…' : accounts.length],
        ['platforms posting today', `${liveCount} of ${PLATFORMS.length}`],
        ['free per platform', '3 accounts'],
      ]} />
      {error && <div className="form-error">{error}</div>}
      {ok && <div className="form-ok">{ok}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 14 }}>Your accounts</h3>
        {accounts === null ? <div className="skeleton" style={{ minHeight: 70 }} /> : accounts.length === 0 ? (
          <p className="muted">No accounts connected yet. Connect your first one below — it takes two minutes.</p>
        ) : accounts.map(a => (
          <div className="list-row" key={a.id}>
            <span className="tool-ico"><Icon name={REAL[a.platform]?.icon || 'Plug'} size={20} /></span>
            <div style={{ flex: 1, minWidth: 150 }}>
              <div style={{ fontWeight: 650 }}>{a.label} <span className="badge" style={{ marginLeft: 6 }}>Connected</span></div>
              <div className="small muted" style={{ textTransform: 'capitalize' }}>{a.platform} · {a.hint}</div>
            </div>
            <button className="btn danger small" onClick={() => setDeleteId(a.id)}><Icon name="Trash2" size={15} /> Remove</button>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 6 }}>Connect an account</h3>
        <p className="muted small" style={{ marginBottom: 18 }}>These connect today with your own tokens and post for real. We test the connection before saving.</p>
        <div className="tabs">
          {Object.entries(REAL).map(([key, d]) => (
            <button key={key} className={`tab ${platform === key ? 'active' : ''}`} onClick={() => { setPlatform(key); setConfig({}); setError(''); setOk(''); }}>
              <Icon name={d.icon} size={15} /> {d.name} <span className="muted">({countFor(key)}/3)</span>
            </button>
          ))}
        </div>
        <p className="small muted" style={{ marginBottom: 16 }}>{def.blurb}</p>
        <div className="field">
          <label>Account name (only you see this)</label>
          <input value={label} onChange={e => setLabel(e.target.value)} placeholder={`My ${def.name}`} />
        </div>
        <div className="grid c2">
          {def.fields.map(([key, labelText, ph]) => (
            <div className="field" key={key}>
              <label>{labelText}</label>
              <input value={config[key] || ''} onChange={e => setConfig({ ...config, [key]: e.target.value })} placeholder={ph} autoComplete="off" />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn ghost" onClick={test} disabled={!!busy}>{busy === 'test' ? <span className="spinner dark" /> : <Icon name="Plug" size={17} />} Test connection</button>
          <button className="btn accent" onClick={connect} disabled={!!busy}>{busy === 'connect' ? <span className="spinner" /> : null} Connect {def.name}</button>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 6 }}>All 10 platforms</h3>
        <p className="muted small" style={{ marginBottom: 16 }}>How each platform connects, honestly. Platforms marked “approval needed” require that platform’s own app review before any tool may post for you — we will not fake-connect them. WordPress and Webhook above also post today.</p>
        <div className="grid c3">
          {PLATFORMS.map(p => (
            <div key={p.key} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 16 }}>
              <span className="tool-ico" style={p.live ? undefined : { background: 'var(--soft)', color: 'var(--muted)' }}><Icon name={p.icon} size={20} /></span>
              <div style={{ fontWeight: 650, margin: '10px 0 4px' }}>{p.name}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {p.live
                  ? <span className="badge">Posts today</span>
                  : <span className="badge amber"><Icon name="Info" size={13} /> Approval needed</span>}
                <span className="badge grey">{countFor(p.key)} of 3 free</span>
              </div>
              <p className="small muted" style={{ marginTop: 8 }}>{p.method}</p>
            </div>
          ))}
        </div>
      </div>

      <ToolFooter name="Connected accounts"
        steps={[
          ['Connect with your token', 'Telegram bot, Facebook Page, WordPress or a webhook — tested before saving.'],
          ['Post everywhere at once', 'Composer, auto post and website sharing publish to every ticked account.'],
          ['Tokens stay private', 'Encrypted at rest, never shown again, removable in one tap.'],
        ]}
        faqs={[
          ['Why do some platforms say approval needed?', 'Instagram, TikTok, YouTube and others require their own app review before any tool can post for you. Until approved, PostAlpha prepares the content and you post it in the app — no fake connections.'],
          ['How many accounts can I connect free?', 'Up to 3 per platform, shown on each platform card as “x of 3 free”.'],
          ['What is a Facebook System User token?', 'A token created in Meta Business Settings that does not expire, unlike the short-lived Graph API Explorer token. It is the reliable way to keep a Page posting.'],
        ]} />
    </>
  );
}
