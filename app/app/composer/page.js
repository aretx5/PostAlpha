'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, ToolFooter, lsGet } from '@/components/toolkit';

export default function Composer() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [accounts, setAccounts] = useState(null);
  const [selected, setSelected] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [when, setWhen] = useState('');
  const [busy, setBusy] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [media, setMedia] = useState(null);

  useEffect(() => {
    api('/api/accounts').then(d => { setAccounts(d.accounts); setSelected(d.accounts.map(a => a.id)); }).catch(e => setError(e.message));
    const prefill = lsGet('pa-composer-prefill', '');
    const text = typeof prefill === 'string' ? prefill : (prefill?.text || prefill?.topic || '');
    if (text) {
      setContent(text);
      try { localStorage.removeItem('pa-composer-prefill'); } catch {}
      showToast('Topic added from Trending. Press “AI write post” or write it yourself.');
    }
  }, []);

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
      else showToast('Draft saved in Posts.');
      if (mode !== 'now') { setContent(''); setTitle(''); }
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  const toggle = id => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const noAccounts = accounts !== null && accounts.length === 0;

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>New post</h1><p>Write once. Post to every connected account together.</p></div>
        <Link href="/app/queue" className="btn ghost"><Icon name="CalendarClock" size={17} /> View posts</Link>
      </div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      {noAccounts && (
        <div className="card" style={{ marginBottom: 18, textAlign: 'center', padding: 28 }}>
          <span className="tool-ico" style={{ margin: '0 auto' }}><Icon name="Plug" size={22} /></span>
          <h3 style={{ margin: '12px 0 6px' }}>No accounts yet — add an account first</h3>
          <p className="muted small" style={{ maxWidth: 480, margin: '0 auto 16px' }}>
            Connect Telegram, a Facebook Page, WordPress or a webhook and this composer posts for real.
            Until then you can still write below and save drafts — posting and scheduling unlock once an account is connected.
          </p>
          <Link href="/app/accounts" className="btn accent"><Icon name="Plus" size={17} /> Add an account</Link>
        </div>
      )}
      <div className="card">
        <div className="field">
          <label>Photo or video from your gallery (optional)</label>
          <input type="file" accept="image/*,video/*" onChange={e => {
            const f = e.target.files?.[0];
            if (f) setMedia({ name: f.name, type: f.type, url: URL.createObjectURL(f) });
          }} />
          {media && (
            <div style={{ marginTop: 12 }}>
              {media.type.startsWith('video')
                ? <video src={media.url} controls style={{ width: '100%', maxWidth: 420, borderRadius: 12 }} />
                : <img src={media.url} alt={media.name} style={{ width: '100%', maxWidth: 420, borderRadius: 12 }} />}
              <p className="small muted" style={{ marginTop: 8 }}>{media.name} — preview stays on your device. Your caption posts to connected accounts now; attach this file in the platform app where media upload needs its own approval.</p>
              <button type="button" className="btn ghost small" onClick={() => setMedia(null)}>Remove media</button>
            </div>
          )}
        </div>
        <div className="field">
          <label>Title (optional — used for WordPress articles)</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Post title" />
        </div>
        <div className="field">
          <label>Your post{noAccounts ? ' (draft mode — connect an account to publish)' : ''}</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Write your post here… or write just a topic and press “AI write post”." style={{ minHeight: 170 }} />
          <div className="small muted" style={{ marginTop: 6 }}>{content.length} characters</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <button className="btn ghost small" onClick={() => aiWrite('write')} disabled={!!busy || hasKey === false}
            title={hasKey === false ? 'Add your free Gemini key first' : undefined}>
            {busy === 'ai' ? <span className="spinner dark" /> : <Icon name="Sparkles" size={16} />} AI write post</button>
          <button className="btn ghost small" onClick={() => aiWrite('improve')} disabled={!!busy || hasKey === false}
            title={hasKey === false ? 'Add your free Gemini key first' : undefined}>
            <Icon name="Sparkles" size={16} /> AI improve</button>
          {hasKey === false && <span className="small muted" style={{ alignSelf: 'center' }}>AI buttons need your Gemini key.</span>}
        </div>
        <label>Post to</label>
        {accounts === null ? <div className="skeleton" style={{ minHeight: 60 }} /> : noAccounts ? (
          <p className="small muted" style={{ marginBottom: 0 }}>No accounts connected yet — save this as a draft, then publish it from Posts once an account is added.</p>
        ) : (
          <div className="grid c2">
            {accounts.map(a => (
              <label key={a.id} style={{ display: 'flex', gap: 11, alignItems: 'center', border: '1px solid var(--line)', borderRadius: 12, padding: '13px 15px', cursor: 'pointer', margin: 0, fontWeight: 500 }}>
                <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
                <span style={{ flex: 1, minWidth: 0 }}>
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
          <button className="btn accent" onClick={() => submit('now')} disabled={!!busy || noAccounts}
            title={noAccounts ? 'Add an account first to publish' : undefined}>
            {busy === 'now' ? <span className="spinner" /> : <Icon name="Send" size={17} />} Post now</button>
          <button className="btn" onClick={() => submit('schedule')} disabled={!!busy || !when || noAccounts}
            title={noAccounts ? 'Add an account first to schedule' : undefined}>
            <Icon name="CalendarClock" size={17} /> Schedule</button>
          <button className="btn ghost" onClick={() => submit('draft')} disabled={!!busy}><Icon name="Save" size={17} /> Save draft</button>
        </div>
        {results && (
          <div style={{ marginTop: 24 }}>
            <h3 style={{ marginBottom: 10 }}>Results</h3>
            {results.map((r, i) => (
              <div key={i} className="check-item">
                <span className={`check-ico ${r.ok ? 'done' : ''}`} style={!r.ok ? { background: '#fef2f2', color: 'var(--danger)' } : {}}>
                  <Icon name={r.ok ? 'CheckCircle2' : 'XCircle'} size={17} />
                </span>
                <div><strong>{r.label}</strong> <span className="muted small">({r.platform})</span><div className="small muted">{r.message} {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>View post</a>}</div></div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ToolFooter name="the Composer"
        steps={[
          ['Write or let AI write', 'Type a topic and AI writes the post, or improve your own draft.'],
          ['Tick your accounts', 'One post goes to every connected account together.'],
          ['Post, schedule or draft', 'Publish now, pick a time, or save it in Posts for later.'],
        ]}
        faqs={[
          ['Can I write before connecting an account?', 'Yes — drafts always work. Posting and scheduling unlock as soon as one account is connected.'],
          ['What happens to my photo or video?', 'The preview stays on your device and the caption posts now. Platforms that need their own media-upload approval get the file attached in their app.'],
          ['Where do drafts live?', 'In Posts, under the Drafts tab, ready to publish to all your accounts in one tap.'],
        ]} />
    </>
  );
}
