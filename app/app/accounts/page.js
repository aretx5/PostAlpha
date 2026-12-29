'use client';
import { useEffect, useState } from 'react';
import { Send, Globe, Facebook, Webhook, Trash2, Plug, Instagram, Music2, Youtube, Twitter, Pin, AtSign, Cloud, Video, MessageCircle, Info } from 'lucide-react';
import { api, useToast, ConfirmModal } from '@/components/ui';

const REAL = {
  telegram: {
    name: 'Telegram', icon: Send, blurb: 'Post to your channel with a bot. Create a bot with @BotFather, add it as channel admin.',
    fields: [['botToken', 'Bot token', '123456:ABC-DEF…'], ['chatId', 'Channel username or chat ID', '@mychannel']],
  },
  wordpress: {
    name: 'WordPress', icon: Globe, blurb: 'Publish articles to your site. In WordPress: Users → Profile → Application Passwords.',
    fields: [['siteUrl', 'Site URL', 'https://yourblog.com'], ['username', 'WordPress username', 'admin'], ['appPassword', 'Application Password', 'xxxx xxxx xxxx xxxx']],
  },
  facebook: {
    name: 'Facebook Page', icon: Facebook, blurb: 'Post to your Page with a Page access token from Meta Graph API Explorer (pages_manage_posts).',
    fields: [['pageId', 'Page ID', '1234567890'], ['pageToken', 'Page access token', 'EAAB…']],
  },
  webhook: {
    name: 'Webhook', icon: Webhook, blurb: 'Every post is sent as JSON to your URL — connect Make, Zapier, n8n or your own server.',
    fields: [['url', 'Webhook URL', 'https://…']],
  },
};
const OAUTH = [
  ['Instagram', Instagram, 'Meta app review (instagram_content_publish)'],
  ['TikTok', Music2, 'TikTok developer app + Content Posting API audit'],
  ['YouTube', Youtube, 'Google Cloud project + YouTube API quota approval'],
  ['X (Twitter)', Twitter, 'X developer account + paid API tier for posting'],
  ['Pinterest', Pin, 'Pinterest developer app approval'],
  ['Threads', AtSign, 'Meta app review (threads_content_publish)'],
  ['Bluesky', Cloud, 'App password support planned next'],
  ['Dailymotion', Video, 'Dailymotion partner API approval'],
  ['Blogger', MessageCircle, 'Google OAuth app verification'],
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

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Remove this account?" body="PostAlpha will stop posting to it and its saved token will be deleted. Automations using it will need a new target." confirmLabel="Remove account" danger busy={busy === 'delete'} onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Connected accounts</h1><p>Connect once, post everywhere. Tokens are encrypted and never shown again. Free: up to 3 per platform.</p></div>
      </div>
      {error && <div className="form-error">{error}</div>}
      {ok && <div className="form-ok">{ok}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 14 }}>Your accounts</h3>
        {accounts === null ? <div className="skeleton" style={{ minHeight: 70 }} /> : accounts.length === 0 ? (
          <p className="muted">No accounts connected yet. Connect your first one below — it takes two minutes.</p>
        ) : accounts.map(a => {
          const C = REAL[a.platform]?.icon || Plug;
          return (
            <div className="list-row" key={a.id}>
              <span className="tool-ico"><C size={20} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 650 }}>{a.label} <span className="badge" style={{ marginLeft: 6 }}>Connected</span></div>
                <div className="small muted" style={{ textTransform: 'capitalize' }}>{a.platform} · {a.hint}</div>
              </div>
              <button className="btn danger small" onClick={() => setDeleteId(a.id)}><Trash2 size={15} /> Remove</button>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 6 }}>Connect an account</h3>
        <p className="muted small" style={{ marginBottom: 18 }}>These four connect today with your own tokens and post for real. We test the connection before saving.</p>
        <div className="tabs">
          {Object.entries(REAL).map(([key, d]) => (
            <button key={key} className={`tab ${platform === key ? 'active' : ''}`} onClick={() => { setPlatform(key); setConfig({}); setError(''); setOk(''); }}>
              <d.icon size={15} style={{ verticalAlign: -2, marginRight: 6 }} />{d.name}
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
          <button className="btn ghost" onClick={test} disabled={!!busy}>{busy === 'test' ? <span className="spinner dark" /> : <Plug size={17} />} Test connection</button>
          <button className="btn accent" onClick={connect} disabled={!!busy}>{busy === 'connect' ? <span className="spinner" /> : null} Connect {def.name}</button>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 6 }}>More platforms</h3>
        <p className="muted small" style={{ marginBottom: 16 }}>These need each platform’s own OAuth app approval before any tool is allowed to post for you. We will not fake-connect them — when the app is approved, they will appear above like the others.</p>
        <div className="grid c3">
          {OAUTH.map(([name, C, need]) => (
            <div key={name} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 16 }}>
              <span className="tool-ico" style={{ background: 'var(--soft)', color: 'var(--muted)' }}><C size={20} /></span>
              <div style={{ fontWeight: 650, margin: '10px 0 4px' }}>{name}</div>
              <span className="badge amber"><Info size={13} /> OAuth approval needed</span>
              <p className="small muted" style={{ marginTop: 8 }}>Needs: {need}.</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
