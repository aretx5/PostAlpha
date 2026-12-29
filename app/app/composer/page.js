'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Send, CalendarClock, Save, Sparkles, CheckCircle2, XCircle, Link2 } from 'lucide-react';
import { api, useToast } from '@/components/ui';

export default function Composer() {
  const [toast, showToast] = useToast();
  const [accounts, setAccounts] = useState(null);
  const [selected, setSelected] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/api/accounts').then(d => { setAccounts(d.accounts); setSelected(d.accounts.map(a => a.id)); }).catch(e => setError(e.message)); }, []);

  async function aiWrite(mode) {
    if (!content.trim()) { setError(mode === 'improve' ? 'Write a rough post first, then AI will improve it.' : 'Write your topic first, then AI will write the post.'); return; }
    setBusy('ai'); setError('');
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: mode === 'improve' ? 'improve' : 'post', topic: content }) });
      setContent(d.text);
      showToast('AI wrote your post. Edit it, then post.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  async function submit(mode) {
    setBusy(mode); setError(''); setResults(null);
    try {
      const d = await api('/api/queue', {
        method: 'POST',
        body: JSON.stringify({ content, title, targetIds: selected, mode, scheduledAt: mode === 'schedule' ? when : null }),
      });
      if (mode === 'now') { setResults(d.results); showToast(d.results.some(r => r.ok) ? 'Posted.' : 'Posting failed — see results below.'); }
      else if (mode === 'schedule') showToast('Scheduled. It will post at your chosen time via the cron runner.');
      else showToast('Draft saved in Queue.');
      if (mode !== 'now') { setContent(''); setTitle(''); }
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  const toggle = id => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>Composer</h1><p>Write once. Post to every connected account together.</p></div>
        <Link href="/app/queue" className="btn ghost"><CalendarClock size={17} /> View queue</Link>
      </div>
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/settings" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Settings</Link>}</div>}
      <div className="card">
        <div className="field">
          <label>Title (optional — used for WordPress articles)</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Post title" />
        </div>
        <div className="field">
          <label>Your post</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Write your post here… or write just a topic and press “AI write post”." style={{ minHeight: 170 }} />
          <div className="small muted" style={{ marginTop: 6 }}>{content.length} characters</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <button className="btn ghost small" onClick={() => aiWrite('write')} disabled={!!busy}>{busy === 'ai' ? <span className="spinner dark" /> : <Sparkles size={16} />} AI write post</button>
          <button className="btn ghost small" onClick={() => aiWrite('improve')} disabled={!!busy}><Sparkles size={16} /> AI improve</button>
        </div>
        <label>Post to</label>
        {accounts === null ? <div className="skeleton" style={{ minHeight: 60 }} /> : accounts.length === 0 ? (
          <div className="banner" style={{ marginBottom: 0 }}>
            <Link2 size={19} />
            <div>No accounts connected yet. <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Connect Telegram, WordPress, Facebook Page or a webhook</Link> — then this composer posts for real. You can still save drafts now.</div>
          </div>
        ) : (
          <div className="grid c2">
            {accounts.map(a => (
              <label key={a.id} style={{ display: 'flex', gap: 11, alignItems: 'center', border: '1px solid var(--line)', borderRadius: 12, padding: '13px 15px', cursor: 'pointer', margin: 0, fontWeight: 500 }}>
                <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
                <span style={{ flex: 1 }}>
                  <span style={{ fontWeight: 650, display: 'block' }}>{a.label}</span>
                  <span className="small muted" style={{ textTransform: 'capitalize' }}>{a.platform} · {a.hint}</span>
                </span>
                <span className="badge">Connected</span>
              </label>
            ))}
          </div>
        )}
        <div className="field" style={{ marginTop: 22, maxWidth: 340 }}>
          <label>Schedule for (optional)</label>
          <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn accent" onClick={() => submit('now')} disabled={!!busy}>{busy === 'now' ? <span className="spinner" /> : <Send size={17} />} Post now</button>
          <button className="btn" onClick={() => submit('schedule')} disabled={!!busy || !when}><CalendarClock size={17} /> Schedule</button>
          <button className="btn ghost" onClick={() => submit('draft')} disabled={!!busy}><Save size={17} /> Save draft</button>
        </div>
        {results && (
          <div style={{ marginTop: 24 }}>
            <h3 style={{ marginBottom: 10 }}>Results</h3>
            {results.map((r, i) => (
              <div key={i} className="check-item">
                <span className={`check-ico ${r.ok ? 'done' : ''}`} style={!r.ok ? { background: '#fef2f2', color: 'var(--danger)' } : {}}>
                  {r.ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                </span>
                <div><strong>{r.label}</strong> <span className="muted small">({r.platform})</span><div className="small muted">{r.message} {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>View post</a>}</div></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
