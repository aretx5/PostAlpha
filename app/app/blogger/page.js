'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StatChips, StepCard, PreviewPanel, ToolFooter, ChipSelect, Toggle, LangSelect, SubjectPicker, downloadText, lsGet, lsSet } from '@/components/toolkit';
import { LANGUAGES_14 } from '@/lib/options';

const SHARE_TO = ['Facebook', 'Instagram', 'Pinterest', 'X'];
const MAX_ORDERS = 3;

function toHtml(md) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return md.split('\n').map(line => {
    const t = line.trim();
    if (t.startsWith('# ')) return `<h1>${esc(t.slice(2))}</h1>`;
    if (t.startsWith('## ')) return `<h2>${esc(t.slice(3))}</h2>`;
    if (t.startsWith('### ')) return `<h3>${esc(t.slice(4))}</h3>`;
    if (t.startsWith('- ') || t.startsWith('* ')) return `<li>${esc(t.slice(2))}</li>`;
    if (!t) return '';
    return `<p>${esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`;
  }).join('\n');
}

export default function Blogger() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [connected, setConnected] = useState(null);
  const [wpCount, setWpCount] = useState(0);
  const [blogId, setBlogId] = useState('');
  const [mode, setMode] = useState('category');
  const [subject, setSubject] = useState('');
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('English');
  const [pictures, setPictures] = useState(true);
  const [internalLinks, setInternalLinks] = useState('3');
  const [shareTo, setShareTo] = useState([]);
  const [orders, setOrders] = useState([]);
  const [result, setResult] = useState('');
  const [savedDraft, setSavedDraft] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setBlogId(localStorage.getItem('postalpha-blogger-id') || '');
    setOrders(lsGet('pa-blogger-orders', []));
    api('/api/accounts').then(d => {
      const blogs = (d.accounts || []).filter(a => a.platform === 'blogger' || a.platform === 'wordpress');
      setConnected(blogs.length);
      setWpCount(blogs.filter(a => a.platform === 'wordpress').length);
    }).catch(() => setConnected(0));
  }, []);

  const topicReady = mode === 'category' ? !!subject : !!prompt.trim();
  const ordersFull = orders.length >= MAX_ORDERS;

  function saveBlogId() {
    localStorage.setItem('postalpha-blogger-id', blogId.trim());
    showToast(blogId.trim() ? 'Blog ID saved in this browser.' : 'Blog ID cleared.');
  }
  function persistOrders(next) { setOrders(next); lsSet('pa-blogger-orders', next); }

  async function generate() {
    if (ordersFull) { setError(`You already have ${MAX_ORDERS} orders saved here. Delete an old order below to place a new one.`); return; }
    setBusy(true); setError(''); setResult(''); setSavedDraft(false);
    const base = mode === 'category'
      ? `Write a blog article in the category "${subject}" with a fresh, useful angle readers will search for.`
      : prompt.trim();
    const extras = [
      pictures ? 'Add [Image: short description] placeholders where a picture should go.' : 'Do not add image placeholders.',
      Number(internalLinks) > 0 ? `Suggest ${internalLinks} internal-link anchor texts in brackets like [Internal link: anchor text] where they fit naturally.` : '',
    ].filter(Boolean).join(' ');
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'blogger', topic: `${base} ${extras}`, language }) });
      setResult(d.text);
      let draftSaved = false;
      try { await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: d.text }) }); draftSaved = true; setSavedDraft(true); } catch { /* manual save button stays available */ }
      const title = (d.text.split('\n').find(l => l.trim()) || 'Blogger article').replace(/^#\s*/, '').slice(0, 90);
      persistOrders([{ id: Date.now(), title, subject: mode === 'category' ? subject : 'Own prompt', language, pictures, internalLinks, shareTo, body: d.text, draftSaved, createdAt: new Date().toISOString() }, ...orders].slice(0, MAX_ORDERS));
      showToast(draftSaved ? 'Article ready and saved as a draft in Articles.' : 'Article ready. Use Save draft below to keep it.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }

  async function saveArticle() {
    try { await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: result }) }); setSavedDraft(true); showToast('Saved to Article Library.'); }
    catch (e) { setError(e.message); }
  }
  const copy = (text, msg) => navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => setError('Copy failed in this browser — select the text and copy manually.'));

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Blogger</h1><p>Order an AI article for your Blogger blog — generated here, saved as a draft, ready to paste as HTML.</p></div></div>
      <StatChips items={[
        ['blogs connected', connected === null ? '…' : `${connected} of 4`],
        ['orders saved here', `${orders.length} of ${MAX_ORDERS}`],
        ['automations limit', '6'],
        ['languages', LANGUAGES_14.length],
      ]} />
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini</Link>}</div>}

      <div className="grid c2" style={{ marginBottom: 16 }}>
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Connect Blogger</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Direct Blogger publishing needs Google OAuth app approval, so PostAlpha does not fake-connect it. Generate the article here, copy the HTML, and paste it into Blogger (pencil icon, then HTML view). Your Blog ID is only saved in this browser for reference.</p>
          <div className="field"><label>Blog ID (optional, saved locally)</label>
            <input value={blogId} onChange={e => setBlogId(e.target.value)} placeholder="e.g. 1234567890123456789" inputMode="numeric" /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn ghost small" onClick={saveBlogId}><Icon name="Save" size={15} /> Save Blog ID</button>
            <Link href="/app/accounts" className="btn ghost small"><Icon name="Link2" size={15} /> Open Accounts</Link>
          </div>
        </section>
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Connect WordPress</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>{wpCount > 0 ? `${wpCount} WordPress site${wpCount === 1 ? '' : 's'} connected — articles can publish there in one click from Articles.` : 'No WordPress site connected yet. WordPress connects for real with an Application Password, so articles publish in one click.'}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/app/accounts" className="btn accent small"><Icon name="Link2" size={15} /> Connect in Accounts</Link>
            <Link href="/app/wordpress" className="btn ghost small"><Icon name="Globe" size={15} /> WordPress page</Link>
          </div>
        </section>
      </div>

      <div className="two-col">
        <div>
          <StepCard n={1} title="Order your article">
            <div className="field"><label>Article source</label>
              <ChipSelect options={[{ id: 'category', name: 'Pick a category' }, { id: 'prompt', name: 'My own prompt' }]} value={mode} onChange={setMode} /></div>
            {mode === 'category'
              ? <SubjectPicker value={subject} onChange={setSubject} placeholder="Search categories…" />
              : <div className="field"><label>Your prompt</label>
                  <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g. how to start a blog in Pakistan and earn from AdSense" style={{ minHeight: 90 }} /></div>}
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
          </StepCard>

          <StepCard n={2} title="Article options">
            <Toggle label="Add pictures" hint="The article gets [Image: …] placeholders showing where to add each picture in Blogger." checked={pictures} onChange={setPictures} />
            <div className="field" style={{ maxWidth: 220, marginTop: 12 }}><label>Internal links to suggest</label>
              <input type="number" min="0" max="10" value={internalLinks} onChange={e => setInternalLinks(e.target.value)} /></div>
            <div className="field"><label>Share to after publishing</label>
              <div className="chip-row">
                {SHARE_TO.map(s => (
                  <button key={s} type="button" className={`chip sm ${shareTo.includes(s) ? 'active' : ''}`}
                    onClick={() => setShareTo(shareTo.includes(s) ? shareTo.filter(x => x !== s) : [...shareTo, s])}>{s}</button>
                ))}
              </div>
              <p className="muted small" style={{ marginTop: 8 }}>Saved with your order as a reminder. Sharing itself happens from <Link href="/app/composer" style={{ fontWeight: 650, textDecoration: 'underline' }}>Composer</Link> once the post is live — nothing is posted automatically.</p>
            </div>
            {ordersFull && <div className="banner" style={{ marginBottom: 12 }}><Icon name="Info" size={18} /><div>You have {MAX_ORDERS} orders saved in this browser (the local limit). Delete an old order below to place a new one. Drafts in Articles are not affected.</div></div>}
            <button className="btn accent" onClick={generate} disabled={busy || !topicReady || hasKey === false || ordersFull}>
              {busy ? <span className="spinner" /> : <Icon name="BookOpen" size={17} />} {busy ? 'Gemini is writing…' : 'Generate article'}
            </button>
            {!topicReady && <p className="muted small" style={{ marginTop: 8 }}>{mode === 'category' ? 'Pick a category above first.' : 'Write your prompt above first.'}</p>}
          </StepCard>
        </div>

        <PreviewPanel title="Your article" empty="Your generated article shows up here, saved as a draft in Articles.">
          {result ? (
            <>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <button className="btn ghost small" onClick={() => copy(toHtml(result), 'HTML copied — paste into Blogger HTML view.')}><Icon name="Copy" size={15} /> Copy HTML</button>
                <button className="btn ghost small" onClick={() => copy(result, 'Article text copied.')}><Icon name="Copy" size={15} /> Copy text</button>
                <button className="btn ghost small" onClick={() => downloadText('blogger-article.html', toHtml(result), 'text/html')}><Icon name="Download" size={15} /> Export HTML</button>
                {savedDraft
                  ? <Link href="/app/articles" className="btn ghost small"><Icon name="Check" size={15} /> Draft saved — open Articles</Link>
                  : <button className="btn ghost small" onClick={saveArticle}><Icon name="Save" size={15} /> Save draft</button>}
              </div>
              <div className="result-box">{result}</div>
            </>
          ) : null}
        </PreviewPanel>
      </div>

      <section className="card" style={{ marginTop: 4 }}>
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Your orders</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>Kept in this browser only, maximum {MAX_ORDERS} orders. The article itself is also saved as a draft in <Link href="/app/articles" style={{ fontWeight: 650, textDecoration: 'underline' }}>Articles</Link>.</p>
        {orders.length === 0 ? <div className="empty"><p>No orders yet. Generate your first article above.</p></div> : orders.map(o => (
          <div className="list-row" key={o.id}>
            <span className="tool-ico"><Icon name="BookOpen" size={19} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 650 }}>{o.title}</div>
              <div className="small muted">{o.subject} · {o.language}{o.shareTo?.length ? ` · share to ${o.shareTo.join(', ')}` : ''} · {new Date(o.createdAt).toLocaleDateString('en-GB')}</div>
            </div>
            <span className={`badge ${o.draftSaved ? '' : 'grey'}`}>{o.draftSaved ? 'Draft saved' : 'Local only'}</span>
            <button className="btn ghost small" onClick={() => { setResult(o.body); setSavedDraft(!!o.draftSaved); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon name="Eye" size={15} /> View</button>
            <button className="btn danger small" aria-label="Delete order" onClick={() => persistOrders(orders.filter(x => x.id !== o.id))}><Icon name="Trash2" size={15} /></button>
          </div>
        ))}
      </section>

      <ToolFooter name="Blogger"
        steps={[
          ['Pick a category or prompt', 'Choose from the subject list or write exactly what the article should cover, in 14 languages.'],
          ['Gemini writes it', 'A full article with headings, picture placeholders and internal-link suggestions, saved as a draft.'],
          ['Paste into Blogger', 'Copy the HTML, open Blogger HTML view, paste, add your pictures, and publish.'],
        ]}
        faqs={[
          ['Why can PostAlpha not publish to Blogger directly?', 'Blogger publishing needs Google OAuth app approval for the whole app. Until that approval exists, the honest route is copy-paste HTML — it takes under a minute and nothing is fake-connected.'],
          ['Why only 3 orders here?', 'Orders are stored in this browser to keep the page light. Your articles themselves live permanently as drafts in the Article Library.'],
          ['Does share-to post automatically?', 'No. It is saved with the order as your sharing plan. After the post is live, share it from Composer to your connected accounts.'],
        ]} />
    </>
  );
}
