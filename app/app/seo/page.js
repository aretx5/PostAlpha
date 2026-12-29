'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { StatChips, ToolFooter, LangSelect, lsGet, lsSet } from '@/components/toolkit';
import { LANGUAGES_14, COUNTRIES_50 } from '@/lib/options';

// Extra checks derived only from data the API already returned — nothing invented.
function extraChecks(r) {
  const https = /^https:\/\//i.test(r.url || '');
  return [
    { label: 'Secure HTTPS URL', ok: https, detail: https ? 'Page loads over HTTPS' : 'Page is not on HTTPS', fix: 'Install a free SSL certificate (most hosts offer Let’s Encrypt) and redirect HTTP to HTTPS.' },
    { label: 'Page title present', ok: !!(r.title || '').trim(), detail: r.title ? 'Title found in the page head' : 'No title returned', fix: 'Add a <title> tag — it is the headline search engines and AI answers show.' },
    { label: 'Deep content (600+ words)', ok: (r.words || 0) >= 600, detail: `${r.words || 0} words on the page`, fix: 'Expand the page past 600 useful words: examples, steps and answers to related questions.' },
  ];
}

export default function SeoChecker() {
  const [toast, showToast] = useToast();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [kw, setKw] = useState({ country: 'Pakistan', language: 'English', niche: '' });

  useEffect(() => {
    setHistory(lsGet('pa-seo-history', []));
    setKw(k => ({ ...k, ...lsGet('pa-seo-keywords', {}) }));
  }, []);

  async function runCheck(target) {
    const value = (target ?? url).trim();
    if (!value) return;
    setBusy(true); setError(''); setResult(null);
    try {
      const d = await api('/api/seo', { method: 'POST', body: JSON.stringify({ url: value }) });
      setResult(d);
      const next = [{ url: d.url, score: d.score, at: new Date().toISOString() },
        ...lsGet('pa-seo-history', []).filter(h => h.url !== d.url)].slice(0, 8);
      setHistory(next); lsSet('pa-seo-history', next);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  function saveKw(next) { setKw(next); lsSet('pa-seo-keywords', next); }

  const checks = result ? [...result.checks, ...extraChecks(result)] : [];
  const passed = checks.filter(c => c.ok).length;

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>AEO / SEO Checker</h1><p>Fetches your real page and checks title, headings, schema and more — so Google and AI answers can quote you.</p></div>
        <span className="badge"><Icon name="Check" size={14} /> No Gemini key needed</span>
      </div>
      <StatChips items={[['checks per page', '13'], ['score', 'out of 100'], ['Gemini key', 'Not needed'], ['saved history', `${history.length} sites`]]} />
      {error && <div className="form-error">{error}</div>}

      <form className="card" onSubmit={e => { e.preventDefault(); runCheck(); }} style={{ marginBottom: 18 }}>
        <div className="field" style={{ marginBottom: 0 }}><label>Your website or page</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input value={url} onChange={e => setUrl(e.target.value)} placeholder="yourblog.com/my-article" style={{ flex: 1, minWidth: 220 }} required />
            <button className="btn accent" disabled={busy}>{busy ? <span className="spinner" /> : <Icon name="ScanSearch" size={17} />} {busy ? 'Checking…' : 'Check my site'}</button>
          </div>
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>The check itself is free and needs no Gemini key. If you have a key saved, Gemini adds written suggestions under the results.</p>
      </form>

      {result && (
        <>
          <div className="card" style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap', marginBottom: 18 }}>
            <div style={{
              width: 118, height: 118, borderRadius: '50%', display: 'grid', placeItems: 'center', flex: 'none', textAlign: 'center',
              background: result.score >= 70 ? 'var(--accent-soft)' : result.score >= 40 ? '#fffbeb' : '#fef2f2',
              color: result.score >= 70 ? 'var(--accent-dark)' : result.score >= 40 ? 'var(--warn)' : 'var(--danger)',
            }}>
              <div><span style={{ fontSize: 38, fontWeight: 800, lineHeight: 1 }}>{result.score}</span>
              <div className="small" style={{ fontWeight: 650 }}>/ 100</div></div>
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <h3 style={{ fontSize: 19 }}>{result.title || result.url}</h3>
              <p className="muted small">{result.url} · {result.words} words · {passed}/{checks.length} checks passed</p>
              <p className="small" style={{ marginTop: 6 }}>{result.score >= 70 ? 'Good shape. Fix the remaining items to get quoted more.' : result.score >= 40 ? 'Workable, but AI answers will struggle to quote this page. Fix the red items first.' : 'This page needs work before search and AI can understand it. Start from the top.'}</p>
              <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => runCheck(result.url)} disabled={busy}>
                <Icon name="RefreshCw" size={14} /> Re-check this page</button>
            </div>
          </div>
          <div className="card">
            {checks.map(c => (
              <div className="check-item" key={c.label}>
                <span className={`check-ico ${c.ok ? 'done' : ''}`} style={!c.ok ? { background: '#fef2f2', color: 'var(--danger)' } : {}}>
                  <Icon name={c.ok ? 'CheckCircle2' : 'XCircle'} size={17} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650, fontSize: 15 }}>{c.label}</div>
                  <div className="small muted">{c.detail}</div>
                  {!c.ok && <div className="small" style={{ color: 'var(--accent-dark)', marginTop: 2 }}>Fix: {c.fix}</div>}
                </div>
                <span className={`badge ${c.ok ? '' : 'amber'}`}>{c.ok ? 'Pass' : 'Fix'}</span>
              </div>
            ))}
            <p className="muted small" style={{ marginTop: 12 }}>Score comes from the 10 core page checks. The last 3 checks are calculated from the same returned page data (URL, title, word count) to help you fix more.</p>
          </div>
          {result.aiTips && (
            <div className="card" style={{ marginTop: 18 }}>
              <h3 style={{ marginBottom: 12 }}>Gemini suggestions</h3>
              <div className="result-box">{result.aiTips}</div>
            </div>
          )}
        </>
      )}

      <div className="grid c2" style={{ marginTop: 18, alignItems: 'start' }}>
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Recent checks</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Saved in this browser. Tap a site to check it again.</p>
          {history.length === 0 ? <div className="empty"><p>No checks yet. Your last sites will appear here.</p></div> : (
            <>
              {history.map(h => (
                <div className="list-row" key={h.url}>
                  <span className={`badge ${h.score >= 70 ? '' : 'amber'}`}>{h.score}/100</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="small" style={{ fontWeight: 650, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.url}</div>
                    <div className="small muted">{new Date(h.at).toLocaleString('en-GB')}</div>
                  </div>
                  <button className="btn ghost small" disabled={busy} onClick={() => { setUrl(h.url); runCheck(h.url); }}>Check again</button>
                </div>
              ))}
              <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => { setHistory([]); lsSet('pa-seo-history', []); showToast('History cleared.'); }}>
                <Icon name="Trash2" size={14} /> Clear history</button>
            </>
          )}
        </section>

        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Keyword Research</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Pick your market, then open the keyword tool — your choices are saved here for next time.</p>
          <div className="field"><label>Country</label>
            <select value={kw.country} onChange={e => saveKw({ ...kw, country: e.target.value })}>
              {COUNTRIES_50.map(c => <option key={c}>{c}</option>)}
            </select></div>
          <LangSelect value={kw.language} onChange={v => saveKw({ ...kw, language: v })} options={LANGUAGES_14} />
          <div className="field"><label>Niche or topic</label>
            <input value={kw.niche} onChange={e => saveKw({ ...kw, niche: e.target.value })} placeholder="e.g. home remedies, tech tips" /></div>
          <Link href="/app/ai-studio?tool=keywords" className="btn accent"><Icon name="Search" size={16} /> Open Keyword Research</Link>
          <p className="muted small" style={{ marginTop: 10 }}>Keyword Research runs on your Gemini key in AI Studio. Mention “{kw.country}” and your niche in the topic there for local results.</p>
        </section>
      </div>

      <ToolFooter name="AEO Checker"
        steps={[
          ['Paste your page', 'Any public page URL — homepage or a single article.'],
          ['See the real score', 'We fetch the live page and grade 13 on-page checks out of 100.'],
          ['Fix and re-check', 'Every failed check comes with a plain fix. Re-check to watch the score climb.'],
        ]}
        faqs={[
          ['Do I need a Gemini key for this?', 'No. The checker reads your page directly. A saved Gemini key only adds optional written suggestions.'],
          ['What is AEO?', 'Answer Engine Optimization — making your page easy for AI answers (ChatGPT, Gemini, Google AI) to understand and quote, not just rank.'],
          ['Why did my page fail to load?', 'The page must be public and reachable. Password-protected, localhost or bot-blocked pages cannot be fetched.'],
        ]} />
    </>
  );
}
