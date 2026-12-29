'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api, useToast, ConfirmModal, Icon, timeAgo } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StatChips, StepCard, ToolFooter, ChipSelect, Toggle, LangSelect, SubjectPicker } from '@/components/toolkit';
import { LANGUAGES_37, POST_LENGTHS } from '@/lib/options';

const SOURCES = [
  { id: 'category', name: 'A category' },
  { id: 'trending', name: 'Trending' },
  { id: 'topic', name: 'My own topic' },
];
const SERIES = [
  { id: 'off', name: 'Off' }, { id: '2', name: '2 parts' }, { id: '3', name: '3 parts' }, { id: '5', name: '5 parts' },
];

export default function Automations() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [items, setItems] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [mode, setMode] = useState('ai');
  const [form, setForm] = useState({
    name: '', source: 'category', category: '', topic: '', language: 'English',
    pictureDesign: 'branding', length: 'medium', link: '', textBeforeLink: '',
    series: 'off', addPicture: true, pictureStyle: 'real', carousel: false,
    hashtags: true, firstComment: false, firstCommentText: '', firstCommentLink: '',
    postsPerDay: 3, waitHours: 4, fromTime: '08:00', untilTime: '22:00',
  });
  const [targets, setTargets] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const set = patch => setForm(f => ({ ...f, ...patch }));

  const load = useCallback(() => {
    api('/api/automations').then(d => setItems(d.items)).catch(e => setError(e.message));
    api('/api/accounts').then(d => { setAccounts(d.accounts); setTargets(t => t.length ? t : d.accounts.map(a => a.id)); }).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  const topicValue = form.source === 'category' ? form.category
    : form.source === 'trending' ? (form.topic.trim() || 'Trending topics right now')
    : form.topic.trim();

  async function create(e) {
    e.preventDefault(); setBusy('create'); setError('');
    if (!topicValue) { setError(form.source === 'category' ? 'Pick a category first.' : 'Write your topic first.'); setBusy(''); return; }
    if (!targets.length) { setError('Tick at least one account to post to.'); setBusy(''); return; }
    const length = POST_LENGTHS.find(l => l.id === form.length) || POST_LENGTHS[1];
    try {
      await api('/api/automations', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name, topic: topicValue, language: form.language,
          targetAccountIds: targets, postsPerDay: Number(form.postsPerDay),
          config: {
            source: form.source, category: form.category, language: form.language,
            lengthWords: length.words, pictureDesign: form.pictureDesign,
            link: form.link.trim(), textBeforeLink: form.textBeforeLink.trim(),
            series: form.series, addPicture: form.addPicture, pictureStyle: form.pictureStyle,
            carousel: form.carousel, hashtags: form.hashtags,
            firstComment: form.firstComment, firstCommentText: form.firstCommentText.trim(),
            firstCommentLink: form.firstCommentLink.trim(),
            postsPerDay: Number(form.postsPerDay), waitHours: Number(form.waitHours),
            fromTime: form.fromTime, untilTime: form.untilTime,
          },
        }),
      });
      set({ name: '', topic: '' });
      load(); showToast('Auto post started. Press Run now on it below to test today.');
    } catch (err) { setError(err.message); }
    setBusy('');
  }
  async function run(item) {
    setBusy(item.id); setError('');
    try { const d = await api('/api/automations/run', { method: 'POST', body: JSON.stringify({ id: item.id }) }); showToast(d.message); }
    catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(''); load();
  }
  async function toggle(item) {
    try { await api(`/api/automations/${item.id}`, { method: 'PATCH', body: JSON.stringify({ active: !item.active }) }); load(); }
    catch (e) { setError(e.message); }
  }
  async function remove() {
    try { await api(`/api/automations/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); load(); showToast('Automation deleted.'); }
    catch (e) { setError(e.message); }
  }
  const accountName = id => accounts.find(a => a.id === id)?.label || 'account removed';
  const toggleTarget = id => setTargets(t => t.includes(id) ? t.filter(x => x !== id) : [...t, id]);
  const activeCount = (items || []).filter(a => a.active).length;
  const postsToday = (items || []).filter(a => a.active).reduce((s, a) => s + (a.posts_per_day || 0), 0);

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this automation?" body="It will stop writing and posting. Posts already published stay published." confirmLabel="Delete automation" danger onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Auto post</h1><p>Set it once. AI writes fresh posts and PostAlpha publishes them to your accounts on your schedule.</p></div>
      </div>
      <StatChips items={[['automations', items === null ? '…' : items.length], ['active now', activeCount], ['posts planned per day', postsToday], ['accounts connected', accounts.length]]} />
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}

      <div className="grid c2" style={{ marginBottom: 18 }}>
        <button type="button" className={`cat-card ${mode === 'ai' ? 'active' : ''}`} onClick={() => setMode('ai')}>
          <Icon name="Bot" size={22} />
          <div style={{ fontSize: 16, margin: '8px 0 4px' }}>AI writes for me</div>
          <p className="muted small" style={{ fontWeight: 400 }}>Pick a category, trending topics or your own topic. Gemini writes every post fresh.</p>
        </button>
        <Link href="/app/website" className="cat-card" style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
          <Icon name="Globe" size={22} />
          <div style={{ fontSize: 16, margin: '8px 0 4px' }}>Share from my website</div>
          <p className="muted small" style={{ fontWeight: 400 }}>New articles from your blog or RSS feed are shared to your accounts automatically.</p>
        </Link>
      </div>

      <form onSubmit={create}>
        <StepCard n={1} title="What should AI write about?">
          {accounts.length === 0 && (
            <div className="banner"><Icon name="Bot" size={19} /><div>Connect an account first in <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> — auto post publishes to a real channel, page or blog.</div></div>
          )}
          <div className="field"><label>Name</label>
            <input value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Daily health tips" required /></div>
          <div className="field"><label>Source</label>
            <ChipSelect options={SOURCES} value={form.source} onChange={v => set({ source: v })} /></div>
          {form.source === 'category' && <SubjectPicker value={form.category} onChange={v => set({ category: v })} />}
          {form.source === 'trending' && (
            <div className="field"><label>Trending area (optional)</label>
              <textarea value={form.topic} onChange={e => set({ topic: e.target.value })} placeholder="e.g. trending in Pakistan, cricket and tech. Leave empty for general trending topics." style={{ minHeight: 70 }} /></div>
          )}
          {form.source === 'topic' && (
            <div className="field"><label>Your topic</label>
              <textarea value={form.topic} onChange={e => set({ topic: e.target.value })} placeholder="e.g. simple health tips for busy people, one practical tip per post" style={{ minHeight: 70 }} /></div>
          )}
          <div className="grid c2">
            <LangSelect value={form.language} onChange={v => set({ language: v })} options={LANGUAGES_37} />
            <div className="field"><label>Picture design</label>
              <select value={form.pictureDesign} onChange={e => set({ pictureDesign: e.target.value })}>
                <option value="branding">Branding (my logo and colours)</option>
                <option value="none">No design</option>
              </select></div>
          </div>
          <div className="field"><label>Post length</label>
            <ChipSelect options={POST_LENGTHS} value={form.length} onChange={v => set({ length: v })} /></div>
          <div className="grid c2">
            <div className="field"><label>Your link (optional)</label>
              <input value={form.link} onChange={e => set({ link: e.target.value })} placeholder="https://yourwebsite.com" /></div>
            <div className="field"><label>Text before link</label>
              <input value={form.textBeforeLink} onChange={e => set({ textBeforeLink: e.target.value })} placeholder="e.g. Read more here:" /></div>
          </div>
          <div className="field"><label>Series</label>
            <ChipSelect options={SERIES} value={form.series} onChange={v => set({ series: v })} />
            <p className="small muted" style={{ marginTop: 6 }}>A series splits one idea into connected parts posted one after another.</p></div>
        </StepCard>

        <StepCard n={2} title="Picture and extras">
          <Toggle label="Add picture" hint="Attach a picture to every post." checked={form.addPicture} onChange={v => set({ addPicture: v })} />
          {form.addPicture && (
            <div className="field"><label>Picture style</label>
              <ChipSelect options={[{ id: 'real', name: 'Real photo' }, { id: 'design', name: 'Design card' }]} value={form.pictureStyle} onChange={v => set({ pictureStyle: v })} /></div>
          )}
          <Toggle label="Make carousel" hint="Turn the post into a 5-point carousel where the platform supports it." checked={form.carousel} onChange={v => set({ carousel: v })} />
          <Toggle label="Add hashtags" hint="AI adds relevant hashtags at the end of each post." checked={form.hashtags} onChange={v => set({ hashtags: v })} />
          <Toggle label="First comment" hint="Post a first comment under every post — good for links some platforms hide in captions." checked={form.firstComment} onChange={v => set({ firstComment: v })} />
          {form.firstComment && (
            <div className="grid c2">
              <div className="field"><label>Comment text (use {'{link}'} for the link)</label>
                <input value={form.firstCommentText} onChange={e => set({ firstCommentText: e.target.value })} placeholder="Full details here: {link}" /></div>
              <div className="field"><label>Link in comment</label>
                <input value={form.firstCommentLink} onChange={e => set({ firstCommentLink: e.target.value })} placeholder="https://yourwebsite.com/page" /></div>
            </div>
          )}
        </StepCard>

        <StepCard n={3} title="Post to">
          {accounts.length === 0
            ? <p className="small muted">No accounts connected yet. <Link href="/app/accounts" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Connect an account</Link> to start auto posting.</p>
            : accounts.map(a => (
              <label key={a.id} className="toggle-row">
                <input type="checkbox" checked={targets.includes(a.id)} onChange={() => toggleTarget(a.id)} />
                <span>{a.label} <span className="muted small" style={{ textTransform: 'capitalize' }}>({a.platform})</span></span>
              </label>
            ))}
        </StepCard>

        <StepCard n={4} title="When">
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
          <p className="small muted">Exact minutes are randomized inside your window so posts look natural, not robotic. Honest note: on free hosting the schedule check (cron) runs once a day, so timed posts go out on that daily run — “Run now” below always works instantly.</p>
          <button className="btn accent" disabled={busy === 'create' || accounts.length === 0 || hasKey === false}
            title={hasKey === false ? 'Add your free Gemini key first — AI writes these posts' : undefined}>
            {busy === 'create' ? <span className="spinner" /> : <Icon name="Play" size={17} />} Start auto post
          </button>
          {hasKey === false && <p className="small muted" style={{ marginTop: 8 }}>Start is off until a Gemini key is saved, because AI writes every post.</p>}
        </StepCard>
      </form>

      <h2 style={{ fontSize: 20, margin: '22px 0 12px' }}>Your automations</h2>
      {items === null ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="card empty"><Icon name="Bot" size={38} /><p>No automations yet. Create your first one above.</p></div>
      ) : (
        <div className="grid">
          {items.map(a => {
            const c = a.config || {};
            const chips = [
              c.source === 'category' ? `Category: ${c.category || a.topic}` : c.source === 'trending' ? 'Trending' : `Topic: ${a.topic}`,
              a.language, `${a.posts_per_day}/day`,
              c.fromTime && c.untilTime ? `${c.fromTime}–${c.untilTime}` : `at ${a.run_time}`,
              c.waitHours != null ? `wait ${c.waitHours}h` : null,
              c.lengthWords ? `${c.lengthWords} words` : null,
              c.series && c.series !== 'off' ? `Series of ${c.series}` : null,
              c.carousel ? 'Carousel' : null,
              c.addPicture ? (c.pictureStyle === 'design' ? 'Design card' : 'Real photo') : null,
              c.hashtags ? 'Hashtags' : null,
              c.firstComment ? 'First comment' : null,
              ...(Array.isArray(c.targetAccountIds) && c.targetAccountIds.length ? c.targetAccountIds : [a.target_account_id]).map(id => `→ ${accountName(id)}`),
            ].filter(Boolean);
            return (
              <div className="card" key={a.id}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <span className="tool-ico"><Icon name="Bot" size={20} /></span>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ fontWeight: 700 }}>{a.name} <span className={`badge ${a.active ? '' : 'grey'}`} style={{ marginLeft: 6 }}>{a.active ? 'Active' : 'Paused'}</span></div>
                    <div className="chip-row" style={{ marginTop: 8 }}>
                      {chips.map((chip, i) => <span key={i} className="chip sm">{chip}</span>)}
                    </div>
                    {a.last_run && <div className="small muted" style={{ marginTop: 6 }}>Last run {timeAgo(a.last_run)}: {a.last_result}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn accent small" onClick={() => run(a)} disabled={busy === a.id || hasKey === false}
                      title={hasKey === false ? 'Add your free Gemini key first' : undefined}>
                      {busy === a.id ? <span className="spinner" /> : <Icon name="Play" size={15} />} Run now</button>
                    <button className="btn ghost small" onClick={() => toggle(a)}><Icon name={a.active ? 'Pause' : 'Play'} size={15} /> {a.active ? 'Pause' : 'Resume'}</button>
                    <button className="btn danger small" onClick={() => setDeleteId(a.id)} aria-label="Delete"><Icon name="Trash2" size={15} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ToolFooter name="Auto post"
        steps={[
          ['Pick a source', 'A category, trending topics, or your own topic — in any of 37 languages.'],
          ['Set the style', 'Length, picture, carousel, hashtags, series and a first comment with your link.'],
          ['It posts itself', 'Choose accounts and times. Pause, resume or run instantly any time.'],
        ]}
        faqs={[
          ['Does AI repeat the same post?', 'No. Every run asks Gemini for a fresh post on your topic, and recent posts are avoided so your feed stays varied.'],
          ['Why did my timed post not go at the exact minute?', 'Minutes are randomized inside your window on purpose. Also, on free hosting the schedule check runs once a day, so posts go out on that daily run. Run now is always instant.'],
          ['What does a series do?', 'One idea is split into 2, 3 or 5 connected parts posted in order, which keeps readers coming back for the next part.'],
        ]} />
    </>
  );
}
