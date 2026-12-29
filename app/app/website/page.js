'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useToast, ConfirmModal, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StepCard, PreviewPanel, ToolFooter, ChipSelect, Toggle, LangSelect, lsGet, lsSet } from '@/components/toolkit';
import { LANGUAGES_37 } from '@/lib/options';

const CAPTIONS = [
  { id: 'ai', name: 'AI caption' },
  { id: 'title', name: 'Title only' },
  { id: 'title-line', name: 'Title + first line' },
];

export default function Website() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [form, setForm] = useState({
    name: '', url: '', captionMode: 'ai', language: 'English',
    hashtags: true, addPicture: true, firstComment: false, firstCommentText: '',
    postsPerDay: 3, waitHours: 4, fromTime: '08:00', untilTime: '22:00',
  });
  const [saved, setSaved] = useState([]);
  const [feed, setFeed] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [deleteIdx, setDeleteIdx] = useState(null);
  const set = patch => setForm(f => ({ ...f, ...patch }));

  useEffect(() => {
    const sites = lsGet('pa-website-share', []);
    setSaved(Array.isArray(sites) ? sites : []);
    const last = localStorage.getItem('postalpha-website') || '';
    if (last) set({ url: last });
    api('/api/accounts').then(d => { setAccounts(d.accounts); setSelected(d.accounts.map(a => a.id)); }).catch(() => {});
  }, []);

  async function checkFeed(url) {
    const d = await api('/api/rss', { method: 'POST', body: JSON.stringify({ url }) });
    setFeed(d);
    localStorage.setItem('postalpha-website', url);
    return d;
  }
  async function load() {
    setBusy('load'); setError(''); setFeed(null);
    try {
      const d = await checkFeed(form.url);
      showToast(`Feed loaded: ${d.items.length} articles.`);
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  function startSharing() {
    setError('');
    if (!form.url.trim()) { setError('Paste your website or RSS address first.'); return; }
    if (!selected.length) { setError('Tick at least one account to post to.'); return; }
    const entry = { ...form, url: form.url.trim(), name: form.name.trim() || form.url.trim(), targetAccountIds: selected, savedAt: new Date().toISOString() };
    const next = [entry, ...saved.filter(s => s.url !== entry.url)];
    setSaved(next); lsSet('pa-website-share', next);
    showToast('Sharing setup saved on this device. Use Check now to share the latest articles.');
  }
  function removeSaved() {
    const next = saved.filter((_, i) => i !== deleteIdx);
    setSaved(next); lsSet('pa-website-share', next); setDeleteIdx(null);
    showToast('Saved site removed.');
  }
  function useSaved(site) {
    set({ ...site });
    setSelected(site.targetAccountIds?.length ? site.targetAccountIds : accounts.map(a => a.id));
    setBusy('load'); setError('');
    checkFeed(site.url).then(d => showToast(`Feed loaded: ${d.items.length} articles.`)).catch(e => setError(e.message)).finally(() => setBusy(''));
  }

  async function buildCaption(item) {
    if (form.captionMode === 'title') return `${item.title}\n\n${item.link}`;
    if (form.captionMode === 'title-line') {
      const firstLine = (item.summary || '').split(/(?<=[.!?])\s/)[0] || '';
      return `${item.title}${firstLine ? `\n\n${firstLine}` : ''}\n\n${item.link}`;
    }
    const d = await api('/api/ai', {
      method: 'POST',
      body: JSON.stringify({
        tool: 'post', language: form.language,
        topic: `Write a social post sharing this article. Title: ${item.title}\nSummary: ${item.summary || ''}\nEnd with this link exactly: ${item.link}${form.hashtags ? '\nAdd 3-5 relevant hashtags.' : '\nNo hashtags.'}`,
      }),
    });
    return d.text;
  }
  async function share(item) {
    if (!selected.length) { setError('Connect an account first, then share articles to it.'); return; }
    setBusy(item.link); setError('');
    try {
      const content = await buildCaption(item);
      const d = await api('/api/queue', { method: 'POST', body: JSON.stringify({ content, title: item.title, targetIds: selected, mode: 'now' }) });
      showToast(d.results?.some(r => r.ok) ? 'Shared to your accounts.' : 'Sharing failed — check Posts for results.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  const toggle = id => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const aiCaptionBlocked = form.captionMode === 'ai' && hasKey === false;

  return (
    <>
      {toast}
      {deleteIdx !== null && <ConfirmModal title="Remove this saved site?" body="Only the saved setup on this device is removed. Articles already shared stay published." confirmLabel="Remove site" danger onConfirm={removeSaved} onCancel={() => setDeleteIdx(null)} />}
      <div className="page-head"><div><h1>Share from my website</h1><p>Connect your blog or RSS feed once. New articles get shared to your accounts with a caption in your language.</p></div></div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}

      <div className="two-col">
        <div>
          <StepCard n={1} title="Your website">
            <div className="field"><label>Name</label>
              <input value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. My health blog" /></div>
            <div className="field"><label>Website or RSS address</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input value={form.url} onChange={e => set({ url: e.target.value })} placeholder="e.g. yourblog.com or yourblog.com/feed" style={{ flex: 1, minWidth: 200 }} />
                <button type="button" className="btn accent" onClick={load} disabled={busy === 'load' || !form.url.trim()}>
                  {busy === 'load' ? <span className="spinner" /> : <Icon name="Rss" size={16} />} Check feed
                </button>
              </div>
              <p className="small muted" style={{ marginTop: 8 }}>WordPress, Blogger, RSS and Atom feeds work. Paste your homepage and PostAlpha tries /feed, /rss.xml and /atom.xml automatically.</p>
            </div>
            <div className="field"><label>Caption</label>
              <ChipSelect options={CAPTIONS} value={form.captionMode} onChange={v => set({ captionMode: v })} />
              {aiCaptionBlocked && <p className="small muted" style={{ marginTop: 6 }}>AI caption needs your Gemini key. Title modes work without one.</p>}
            </div>
            <LangSelect value={form.language} onChange={v => set({ language: v })} options={LANGUAGES_37} />
            <Toggle label="Add hashtags" checked={form.hashtags} onChange={v => set({ hashtags: v })} />
            <Toggle label="Add picture" hint="Use the article picture where the platform supports it." checked={form.addPicture} onChange={v => set({ addPicture: v })} />
            <Toggle label="First comment" hint="Put the article link in the first comment too." checked={form.firstComment} onChange={v => set({ firstComment: v })} />
            {form.firstComment && (
              <div className="field"><label>Comment text (use {'{link}'} for the article link)</label>
                <input value={form.firstCommentText} onChange={e => set({ firstCommentText: e.target.value })} placeholder="Read the full article: {link}" /></div>
            )}
          </StepCard>

          <StepCard n={2} title="Post to">
            {accounts.length === 0
              ? <p className="small muted">No accounts connected yet. <Link href="/app/accounts" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Connect Telegram, WordPress, Facebook Page or a webhook</Link> to share for real.</p>
              : accounts.map(a => (
                <label key={a.id} className="toggle-row">
                  <input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} />
                  <span>{a.label} <span className="muted small" style={{ textTransform: 'capitalize' }}>({a.platform})</span></span>
                </label>
              ))}
          </StepCard>

          <StepCard n={3} title="When">
            <div className="grid c2">
              <div className="field"><label>Posts per day (1–24)</label>
                <input type="number" min="1" max="24" value={form.postsPerDay} onChange={e => set({ postsPerDay: e.target.value })} /></div>
              <div className="field"><label>Wait between posts (hours)</label>
                <input type="number" min="0" max="24" value={form.waitHours} onChange={e => set({ waitHours: e.target.value })} /></div>
              <div className="field"><label>From</label>
                <input type="time" value={form.fromTime} onChange={e => set({ fromTime: e.target.value })} /></div>
              <div className="field"><label>Until</label>
                <input type="time" value={form.untilTime} onChange={e => set({ untilTime: e.target.value })} /></div>
            </div>
            <p className="small muted">Honest note: checking your feed every hour needs a cron job on the server. On free hosting that check runs daily, so use “Check feed” here any time to share new articles right away — that always works.</p>
            <button type="button" className="btn accent" onClick={startSharing}><Icon name="Play" size={17} /> Start sharing</button>
          </StepCard>

          {saved.length > 0 && (
            <section className="card step-card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>Saved sites</h2>
              {saved.map((s, i) => (
                <div className="list-row" key={`${s.url}-${i}`}>
                  <span className="tool-ico"><Icon name="Globe" size={19} /></span>
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontWeight: 650 }}>{s.name}</div>
                    <div className="small muted">{s.url} · {CAPTIONS.find(c => c.id === s.captionMode)?.name || s.captionMode} · {s.language} · {s.postsPerDay}/day {s.fromTime}–{s.untilTime}</div>
                  </div>
                  <button type="button" className="btn ghost small" onClick={() => useSaved(s)} disabled={busy === 'load'}>Check now</button>
                  <button type="button" className="btn danger small" onClick={() => setDeleteIdx(i)} aria-label="Remove saved site"><Icon name="Trash2" size={15} /></button>
                </div>
              ))}
            </section>
          )}
        </div>

        <PreviewPanel title="Latest articles" empty="Check your feed and your latest articles show up here, ready to share.">
          {feed && (
            <div>
              <p className="small muted" style={{ marginBottom: 12 }}>{feed.feedTitle || 'Your articles'} · {feed.items.length} latest articles</p>
              {feed.items.map(item => (
                <div key={item.link} className="check-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650 }}>{item.title}</div>
                    {item.summary && <div className="small muted">{item.summary.slice(0, 160)}…</div>}
                    <a href={item.link} target="_blank" rel="noreferrer" className="small" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Open article <Icon name="ExternalLink" size={12} /></a>
                    {item.date && <span className="small muted"> · {item.date}</span>}
                  </div>
                  <button type="button" className="btn accent small" onClick={() => share(item)} disabled={busy === item.link || aiCaptionBlocked}
                    title={aiCaptionBlocked ? 'AI caption needs your Gemini key — or switch to a title caption' : undefined}>
                    {busy === item.link ? <span className="spinner" /> : <Icon name="Send" size={15} />} Share now
                  </button>
                </div>
              ))}
            </div>
          )}
        </PreviewPanel>
      </div>

      <ToolFooter name="Share from my website"
        steps={[
          ['Add your site', 'Paste your homepage or RSS address — PostAlpha finds the feed itself.'],
          ['Pick the caption', 'AI caption in your language, title only, or title plus the first line.'],
          ['Share everywhere', 'New articles go to every ticked account. Check now shares instantly.'],
        ]}
        faqs={[
          ['Which websites work?', 'Any site with an RSS or Atom feed: WordPress, Blogger, Ghost and most blogs. Paste the homepage and PostAlpha tries the common feed addresses.'],
          ['How often is my feed checked?', 'Automatic checking needs a server cron job; on free hosting it runs once a day. The Check feed button here always works instantly.'],
          ['Does the AI caption change my article?', 'No. It only writes the social post that shares your article, and your original link stays in the post.'],
        ]} />
    </>
  );
}
