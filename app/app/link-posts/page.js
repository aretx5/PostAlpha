'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StepCard, PreviewPanel, ToolFooter, LangSelect, lsSet, downloadText } from '@/components/toolkit';
import { LANGUAGES_37 } from '@/lib/options';

const TABS = [['post', 'Post'], ['auto', 'Auto post'], ['video', 'Video']];

export default function LinkPosts() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [url, setUrl] = useState('');
  const [language, setLanguage] = useState('English');
  const [tab, setTab] = useState('post');
  const [page, setPage] = useState(null);
  const [result, setResult] = useState('');
  const [accounts, setAccounts] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function readLink() {
    if (page && page.url === url.trim()) return page;
    const d = await api('/api/link', { method: 'POST', body: JSON.stringify({ url }) });
    setPage(d);
    return d;
  }
  async function generate() {
    setBusy('gen'); setError(''); setResult('');
    try {
      const p = await readLink();
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'linkposts', topic: `Title: ${p.title}\nURL: ${p.url}\n\n${p.text}`, language }) });
      setResult(d.text);
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  async function readOnly() {
    setBusy('read'); setError('');
    try { const p = await readLink(); showToast(`Read it: “${p.title}”.`); }
    catch (e) { setError(e.message); }
    setBusy('');
  }
  async function saveDraft() {
    try {
      await api('/api/queue', { method: 'POST', body: JSON.stringify({ content: result, targetIds: [], mode: 'draft' }) });
      showToast('Saved as draft in Posts.');
    } catch (e) { setError(e.message); }
  }
  async function loadAccounts() {
    if (accounts) return accounts;
    const d = await api('/api/accounts');
    setAccounts(d.accounts);
    return d.accounts;
  }
  async function makeAutomation() {
    setBusy('auto'); setError('');
    try {
      const p = await readLink();
      const accs = await loadAccounts();
      if (!accs.length) { setError('Connect an account first in Accounts — auto post needs somewhere to publish.'); setBusy(''); return; }
      await api('/api/automations', {
        method: 'POST',
        body: JSON.stringify({
          name: `From link: ${p.title}`.slice(0, 80),
          topic: `${p.title} (${p.url})`,
          language, targetAccountIds: accs.map(a => a.id), postsPerDay: 3,
          config: { source: 'topic', language, link: p.url, postsPerDay: 3, waitHours: 4, fromTime: '08:00', untilTime: '22:00', hashtags: true, addPicture: true, pictureStyle: 'real' },
        }),
      });
      showToast('Auto post created from this link. Manage it in Auto post.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  async function makeVideo() {
    setBusy('video'); setError('');
    try {
      const p = await readLink();
      lsSet('pa-faceless-prefill', p.title);
      window.location.href = '/app/faceless';
    } catch (e) { setError(e.message); setBusy(''); }
  }

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Turn a link into posts</h1><p>Paste any article or video page link. PostAlpha reads it, then makes posts, an auto post, or a video topic from it.</p></div></div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}

      <div className="two-col">
        <div>
          <StepCard n={1} title="Paste your link">
            <div className="field"><label>Link</label>
              <input value={url} onChange={e => { setUrl(e.target.value); setPage(null); }} placeholder="https://example.com/article" /></div>
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_37} />
            <button type="button" className="btn ghost" onClick={readOnly} disabled={!!busy || !url.trim()}>
              {busy === 'read' ? <span className="spinner dark" /> : <Icon name="BookOpen" size={16} />} Read it
            </button>
            {page && <p className="small muted" style={{ marginTop: 10 }}>Read: <b>{page.title}</b></p>}
          </StepCard>

          <StepCard n={2} title="What do you want from it?">
            <div className="tabs">
              {TABS.map(([key, label]) => (
                <button key={key} type="button" className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
              ))}
            </div>
            {tab === 'post' && (
              <>
                <p className="small muted" style={{ marginBottom: 14 }}>Gemini writes 5 ready posts from the link — hook, story, tips, question and quote angles.</p>
                <button type="button" className="btn accent" onClick={generate} disabled={!!busy || !url.trim() || hasKey === false}
                  title={hasKey === false ? 'Add your free Gemini key first' : undefined}>
                  {busy === 'gen' ? <span className="spinner" /> : <Icon name="Link2" size={17} />} {busy === 'gen' ? 'Reading link and writing…' : 'Make 5 posts'}
                </button>
              </>
            )}
            {tab === 'auto' && (
              <>
                <p className="small muted" style={{ marginBottom: 14 }}>Create an auto post on this link’s topic: AI writes fresh posts about it every day to all your connected accounts. You can fine-tune times and style afterwards in Auto post.</p>
                <button type="button" className="btn accent" onClick={makeAutomation} disabled={!!busy || !url.trim() || hasKey === false}
                  title={hasKey === false ? 'Add your free Gemini key first — AI writes these posts' : undefined}>
                  {busy === 'auto' ? <span className="spinner" /> : <Icon name="Bot" size={17} />} Create auto post from link
                </button>
              </>
            )}
            {tab === 'video' && (
              <>
                <p className="small muted" style={{ marginBottom: 14 }}>Open the faceless video maker with this link’s title as the topic, ready to turn into a Short.</p>
                <button type="button" className="btn accent" onClick={makeVideo} disabled={!!busy || !url.trim()}>
                  {busy === 'video' ? <span className="spinner" /> : <Icon name="Clapperboard" size={17} />} Make a video from this link
                </button>
              </>
            )}
          </StepCard>
        </div>

        <PreviewPanel title="Your posts" empty="Your 5 posts from the link show up here.">
          {result && (
            <div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <button type="button" className="btn ghost small" onClick={() => { navigator.clipboard.writeText(result); showToast('Copied.'); }}><Icon name="Copy" size={15} /> Copy</button>
                <button type="button" className="btn ghost small" onClick={saveDraft}><Icon name="Save" size={15} /> Save as post draft</button>
                <button type="button" className="btn ghost small" onClick={() => downloadText('link-posts.txt', result)}><Icon name="Download" size={15} /> Download</button>
              </div>
              <div className="result-box">{result}</div>
            </div>
          )}
        </PreviewPanel>
      </div>

      <ToolFooter name="Turn a link into posts"
        steps={[
          ['Paste a link', 'Any public article or video page. PostAlpha reads the title and text.'],
          ['Choose the output', 'Five ready posts, a daily auto post on the topic, or a faceless video.'],
          ['Post or save', 'Copy, download, or save straight to your drafts in Posts.'],
        ]}
        faqs={[
          ['Which links work?', 'Public pages anyone can open. Pages behind a login or paywall cannot be read.'],
          ['Does it copy the article word for word?', 'No. Gemini writes original posts based on the link, each from a different angle, with your link included.'],
          ['What does the Auto post tab do exactly?', 'It creates a daily automation on the link topic posting to all connected accounts. Edit or pause it any time in Auto post.'],
        ]} />
    </>
  );
}
