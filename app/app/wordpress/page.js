'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StatChips, StepCard, PreviewPanel, ToolFooter, LangSelect, SubjectPicker, downloadText } from '@/components/toolkit';
import { LANGUAGES_14 } from '@/lib/options';

export default function WordPressPage() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [accounts, setAccounts] = useState(null);
  const [articles, setArticles] = useState([]);
  const [articleTotal, setArticleTotal] = useState(0);
  const [automations, setAutomations] = useState([]);
  const [tab, setTab] = useState('ideas');
  const [subject, setSubject] = useState('');
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('English');
  const [result, setResult] = useState('');
  const [savedId, setSavedId] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [auto, setAuto] = useState({ name: '', topic: '', postsPerDay: '1', accountId: '' });

  const loadMeta = useCallback(() => {
    api('/api/accounts').then(d => {
      const wp = (d.accounts || []).filter(a => a.platform === 'wordpress');
      setAccounts(wp);
      setAuto(a => ({ ...a, accountId: a.accountId || wp[0]?.id || '' }));
    }).catch(() => setAccounts([]));
    api('/api/articles').then(d => { setArticles(d.items || []); setArticleTotal(d.total ?? (d.items || []).length); }).catch(() => {});
    api('/api/automations').then(d => setAutomations(d.items || [])).catch(() => {});
  }, []);
  useEffect(loadMeta, [loadMeta]);

  const wp = accounts || [];
  const topicReady = tab === 'ideas' ? !!subject : !!prompt.trim();

  async function generate() {
    setBusy('gen'); setError(''); setResult(''); setSavedId(null);
    const topic = tab === 'ideas'
      ? `Write a blog article about "${subject}" with a fresh, useful angle readers will search for.`
      : prompt.trim();
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'article', topic, language }) });
      setResult(d.text);
      showToast('Article ready. Save it as a draft or publish it below.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }

  async function ensureSaved() {
    if (savedId) return savedId;
    const d = await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: result }) });
    setSavedId(d.article.id);
    loadMeta();
    return d.article.id;
  }
  async function saveDraft() {
    setBusy('save'); setError('');
    try { await ensureSaved(); showToast('Saved as a draft in Articles.'); }
    catch (e) { setError(e.message); }
    setBusy('');
  }
  async function publish() {
    if (!wp.length) { setError('No WordPress site connected yet — the article can only be saved as a draft. Connect your site in Accounts to publish for real.'); return; }
    setBusy('pub'); setError('');
    try {
      const articleId = await ensureSaved();
      const d = await api('/api/articles/publish', { method: 'POST', body: JSON.stringify({ articleId, accountId: auto.accountId || wp[0].id }) });
      showToast(d.url ? `Published: ${d.url}` : 'Published on WordPress.');
      loadMeta();
    } catch (e) { setError(e.message); }
    setBusy('');
  }

  async function createAutomation(e) {
    e.preventDefault();
    if (!wp.length) { setError('Connect a WordPress site in Accounts first — an automation needs a real target site.'); return; }
    setBusy('auto'); setError('');
    try {
      await api('/api/automations', { method: 'POST', body: JSON.stringify({
        name: auto.name.trim(), topic: auto.topic.trim(), language,
        targetAccountId: auto.accountId || wp[0].id, postsPerDay: Number(auto.postsPerDay) || 1,
      }) });
      setAuto(a => ({ ...a, name: '', topic: '' }));
      showToast('Automation created. Manage it any time in Automations.');
      loadMeta();
    } catch (err) { setError(err.message); }
    setBusy('');
  }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>WordPress</h1><p>Write, publish and automate articles on your own WordPress site.</p></div>
        <Link href="/app/accounts" className="btn accent"><Icon name="Link2" size={17} /> Connect WordPress</Link>
      </div>
      <StatChips items={[
        ['sites connected', accounts === null ? '…' : `${wp.length} of 4`],
        ['articles in library', articleTotal],
        ['published (recent page)', articles.filter(a => a.status === 'published').length],
        ['automations', `${automations.length} of 6`],
      ]} />
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini</Link>}</div>}

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Connect your site</h2>
        <p className="muted small" style={{ marginBottom: 10 }}>
          Use your own domain with self-hosted WordPress. In WordPress go to <strong>Users → Profile → Application Passwords</strong>,
          create one for PostAlpha, then connect it in <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> — that is the real connection used for publishing.
        </p>
        <p className="muted small" style={{ marginBottom: 14 }}>
          <span className="badge amber">Note</span>{' '}Free WordPress.com sites do not allow Application Passwords or plugins, so they cannot be connected here. A free site on your own domain (WordPress.org software) works fine.
        </p>
        {accounts === null ? <div className="skeleton" /> : wp.length === 0 ? (
          <p className="small muted">{wp.length} of 4 sites connected. <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Connect your first site</Link> to publish and automate.</p>
        ) : wp.map(a => (
          <div className="list-row" key={a.id}>
            <span className="tool-ico"><Icon name="Globe" size={19} /></span>
            <div style={{ flex: 1, minWidth: 0 }}><strong>{a.label}</strong><div className="small muted">{a.hint}</div></div>
            <span className="badge">Connected</span>
          </div>
        ))}
      </section>

      <div className="two-col">
        <div>
          <StepCard n={1} title="Write an article">
            <div className="tabs">
              <button type="button" className={`tab ${tab === 'ideas' ? 'active' : ''}`} onClick={() => setTab('ideas')}>PostAlpha Ideas</button>
              <button type="button" className={`tab ${tab === 'prompt' ? 'active' : ''}`} onClick={() => setTab('prompt')}>My Own Prompt</button>
            </div>
            {tab === 'ideas'
              ? <SubjectPicker value={subject} onChange={setSubject} placeholder="Search article ideas…" />
              : <div className="field"><label>Your prompt</label>
                  <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g. best budget phones in Pakistan under Rs. 50,000 with buying advice" style={{ minHeight: 90 }} /></div>}
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
            <button className="btn accent" onClick={generate} disabled={busy === 'gen' || !topicReady || hasKey === false}>
              {busy === 'gen' ? <span className="spinner" /> : <Icon name="Sparkles" size={17} />} {busy === 'gen' ? 'Gemini is writing…' : 'Generate article'}
            </button>
            {!topicReady && <p className="muted small" style={{ marginTop: 8 }}>{tab === 'ideas' ? 'Pick a subject above first.' : 'Write your prompt above first.'}</p>}
          </StepCard>

          <StepCard n={2} title="Automate WordPress posting">
            <p className="muted small" style={{ marginBottom: 12 }}>
              {automations.length} of 6 automations used. Quick-create one here, or manage schedules, times and targets in{' '}
              <Link href="/app/automations" style={{ fontWeight: 700, textDecoration: 'underline' }}>Automations</Link>.
            </p>
            <form onSubmit={createAutomation}>
              <div className="field"><label>Automation name</label>
                <input value={auto.name} onChange={e => setAuto({ ...auto, name: e.target.value })} placeholder="e.g. Daily tech tips" required /></div>
              <div className="field"><label>Topic for every post</label>
                <input value={auto.topic} onChange={e => setAuto({ ...auto, topic: e.target.value })} placeholder="e.g. practical WordPress and blogging tips" required /></div>
              <div className="grid c2">
                <div className="field"><label>Posts per day</label>
                  <select value={auto.postsPerDay} onChange={e => setAuto({ ...auto, postsPerDay: e.target.value })}>
                    {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
                  </select></div>
                <div className="field"><label>Publish to</label>
                  <select value={auto.accountId} onChange={e => setAuto({ ...auto, accountId: e.target.value })} disabled={!wp.length}>
                    {wp.length === 0 ? <option value="">No site connected</option> : wp.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                  </select></div>
              </div>
              <button className="btn accent" disabled={busy === 'auto' || !wp.length || automations.length >= 6}>
                {busy === 'auto' ? <span className="spinner" /> : <Icon name="Bot" size={17} />} Create automation
              </button>
              {!wp.length && <p className="muted small" style={{ marginTop: 8 }}>Connect a WordPress site in Accounts first — automations publish to a real site, so this stays off until then.</p>}
              {automations.length >= 6 && <p className="muted small" style={{ marginTop: 8 }}>Automation limit reached (6). Delete one in Automations to add another.</p>}
            </form>
          </StepCard>
        </div>

        <PreviewPanel title="Article preview" empty="Your generated article shows up here. Then save it as a draft or publish it to WordPress.">
          {result ? (
            <>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <button className="btn ghost small" onClick={saveDraft} disabled={busy === 'save'}>
                  {busy === 'save' ? <span className="spinner dark" /> : <Icon name="Save" size={15} />} {savedId ? 'Draft saved' : 'Save draft'}</button>
                <button className="btn accent small" onClick={publish} disabled={busy === 'pub' || !wp.length}>
                  {busy === 'pub' ? <span className="spinner" /> : <Icon name="Send" size={15} />} Publish to WordPress</button>
                <button className="btn ghost small" onClick={() => navigator.clipboard.writeText(result).then(() => showToast('Article copied.')).catch(() => setError('Copy failed in this browser.'))}>
                  <Icon name="Copy" size={15} /> Copy</button>
                <button className="btn ghost small" onClick={() => downloadText('wordpress-article.txt', result)}>
                  <Icon name="Download" size={15} /> Download</button>
              </div>
              {!wp.length && <p className="muted small" style={{ marginBottom: 12 }}>No WordPress site connected, so publishing is off. Save the draft now and publish it later from <Link href="/app/articles" style={{ fontWeight: 650, textDecoration: 'underline' }}>Articles</Link> after connecting in Accounts.</p>}
              <div className="result-box">{result}</div>
            </>
          ) : null}
        </PreviewPanel>
      </div>

      <ToolFooter name="WordPress"
        steps={[
          ['Connect your own site', 'Application Password from your WordPress profile, connected once in Accounts.'],
          ['Generate the article', 'Pick a PostAlpha idea or use your own prompt, in 14 languages.'],
          ['Publish or automate', 'One click publishes now; automations keep posting on your schedule.'],
        ]}
        faqs={[
          ['Does a free WordPress.com blog work?', 'No. WordPress.com free plans block Application Passwords, which PostAlpha needs to publish. Use WordPress on your own domain and hosting instead.'],
          ['Where does my Application Password go?', 'It is stored encrypted with your connected account and only used to publish to your site. You can revoke it any time inside WordPress.'],
          ['What if I have no site yet?', 'You can still generate and save drafts here. Connect a site later and publish the drafts from Articles.'],
        ]} />
    </>
  );
}
