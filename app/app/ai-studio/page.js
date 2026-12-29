'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Sparkles, Copy, Save, Send, KeyRound } from 'lucide-react';
import { api, useToast } from '@/components/ui';

const TOOLS = [
  ['post', 'Social Post Writer', 'Topic for the post', 'e.g. benefits of morning walk for busy people'],
  ['article', 'Blog Article Writer', 'Article topic', 'e.g. best budget phones in Pakistan 2026'],
  ['news', 'News Article Writer', 'Headline and known details', 'e.g. Pakistan cricket team wins series…'],
  ['picture', 'Pictures to Article', 'Describe your picture', 'e.g. a plate of chicken biryani with raita on a wooden table'],
  ['script', 'Script + 5 Hooks', 'Video topic', 'e.g. how I earn from a Facebook Page'],
  ['carousel', 'Carousel Text', 'Carousel topic', 'e.g. 7 habits of successful bloggers'],
  ['caption', 'Caption + Hashtags', 'What is the post/photo about?', 'e.g. sunset at Hunza valley with friends'],
  ['keywords', 'Keyword Research', 'Niche or topic', 'e.g. nail art designs'],
  ['pinterest', 'Pinterest Prompts', 'Pin topic', 'e.g. small kitchen storage ideas'],
  ['pincaption', 'Pin Captions', 'Pin topic', 'e.g. mehndi designs for Eid'],
  ['boardplan', 'Board Planner', 'Your niche', 'e.g. healthy recipes'],
  ['trending', 'Trending Topics', 'Your niche', 'e.g. AI tools for students'],
  ['shorts', 'Shorts Ideas', 'Your niche', 'e.g. horror stories'],
  ['translate', 'Translator', 'Text to translate', 'Paste the text here…'],
];
const LANGS = ['English', 'Urdu', 'Roman Urdu', 'Hindi', 'Bangla', 'Arabic', 'Spanish'];

function Studio() {
  const params = useSearchParams();
  const [toast, showToast] = useToast();
  const [tool, setTool] = useState('post');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('friendly and natural');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    const t = params.get('tool');
    if (t && TOOLS.some(x => x[0] === t)) setTool(t);
    api('/api/accounts').then(d => setAccounts(d.accounts)).catch(() => {});
  }, [params]);

  const def = TOOLS.find(x => x[0] === tool);
  const isArticle = ['article', 'news', 'picture'].includes(tool);

  async function generate() {
    setBusy(true); setError(''); setResult('');
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool, topic, language, tone }) });
      setResult(d.text);
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  async function saveArticle() {
    try {
      await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: result }) });
      showToast('Saved to Article Library.');
    } catch (e) { setError(e.message); }
  }
  async function sendToComposer() {
    try {
      await api('/api/queue', { method: 'POST', body: JSON.stringify({ content: result, targetIds: [], mode: 'draft' }) });
      showToast('Saved as draft in Queue — open Composer/Queue to post it.');
    } catch (e) { setError(e.message); }
  }
  async function publishWp() {
    const wp = accounts.find(a => a.platform === 'wordpress');
    if (!wp) { setError('Connect a WordPress account in Accounts first, then publish from here.'); return; }
    setBusy(true);
    try {
      const saved = await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: result }) });
      const d = await api('/api/articles/publish', { method: 'POST', body: JSON.stringify({ articleId: saved.article.id, accountId: wp.id }) });
      showToast(d.url ? `Published: ${d.url}` : 'Published on WordPress.');
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>AI Studio</h1><p>Every tool runs on your own free Gemini key. No key, no fake output — add it once in Settings.</p></div>
        <Link href="/app/settings" className="btn ghost"><KeyRound size={17} /> Gemini key</Link>
      </div>
      <div className="tabs">
        {TOOLS.map(([key, label]) => (
          <button key={key} className={`tab ${tool === key ? 'active' : ''}`} onClick={() => { setTool(key); setResult(''); setError(''); }}>{label}</button>
        ))}
      </div>
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/settings" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Settings</Link>}</div>}
      <div className="card">
        <h3 style={{ marginBottom: 16 }}>{def[1]}</h3>
        <div className="field">
          <label>{def[2]}</label>
          <textarea value={topic} onChange={e => setTopic(e.target.value)} placeholder={def[3]} style={{ minHeight: tool === 'translate' ? 150 : 90 }} />
        </div>
        <div className="grid c2">
          <div className="field"><label>{tool === 'translate' ? 'Translate to' : 'Language'}</label>
            <select value={language} onChange={e => setLanguage(e.target.value)}>{LANGS.map(l => <option key={l}>{l}</option>)}</select></div>
          <div className="field"><label>Tone</label>
            <select value={tone} onChange={e => setTone(e.target.value)}>
              {['friendly and natural', 'professional', 'funny', 'emotional', 'educational'].map(t => <option key={t}>{t}</option>)}
            </select></div>
        </div>
        <button className="btn accent" onClick={generate} disabled={busy || !topic.trim()}>
          {busy ? <span className="spinner" /> : <Sparkles size={17} />} {busy ? 'Gemini is writing…' : `Generate with Gemini`}
        </button>
        {result && (
          <div style={{ marginTop: 24 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <button className="btn ghost small" onClick={() => { navigator.clipboard.writeText(result); showToast('Copied.'); }}><Copy size={15} /> Copy</button>
              {isArticle && <button className="btn ghost small" onClick={saveArticle}><Save size={15} /> Save to Articles</button>}
              {isArticle && <button className="btn ghost small" onClick={publishWp} disabled={busy}><Send size={15} /> Publish to WordPress</button>}
              {!isArticle && <button className="btn ghost small" onClick={sendToComposer}><Send size={15} /> Save as post draft</button>}
            </div>
            <div className="result-box">{result}</div>
          </div>
        )}
      </div>
    </>
  );
}
export default function AiStudio() {
  return <Suspense fallback={<div className="skeleton" />}><Studio /></Suspense>;
}
