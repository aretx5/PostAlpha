'use client';
import { useState } from 'react';
import { ScanSearch, CheckCircle2, XCircle } from 'lucide-react';

export default function SeoChecker() {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function check(e) {
    e.preventDefault();
    setBusy(true); setError(''); setResult(null);
    try {
      const res = await fetch('/api/seo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Check failed.');
      setResult(d);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <>
      <div className="page-head">
        <div><h1>AEO / SEO Checker</h1><p>Fetches your real page and checks title, headings, schema and more — so Google and AI answers can quote you.</p></div>
      </div>
      {error && <div className="form-error">{error}</div>}
      <form className="card" onSubmit={check} style={{ marginBottom: 18 }}>
        <div className="field"><label>Page URL</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input value={url} onChange={e => setUrl(e.target.value)} placeholder="yourblog.com/my-article" style={{ flex: 1, minWidth: 230 }} required />
            <button className="btn accent" disabled={busy}>{busy ? <span className="spinner" /> : <ScanSearch size={17} />} {busy ? 'Checking…' : 'Check page'}</button>
          </div>
        </div>
      </form>
      {result && (
        <>
          <div className="card" style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap', marginBottom: 18 }}>
            <div style={{
              width: 104, height: 104, borderRadius: '50%', display: 'grid', placeItems: 'center', flex: 'none',
              background: result.score >= 70 ? 'var(--accent-soft)' : result.score >= 40 ? '#fffbeb' : '#fef2f2',
              color: result.score >= 70 ? 'var(--accent-dark)' : result.score >= 40 ? 'var(--warn)' : 'var(--danger)',
              fontSize: 34, fontWeight: 800,
            }}>{result.score}</div>
            <div>
              <h3 style={{ fontSize: 19 }}>{result.title || result.url}</h3>
              <p className="muted small">{result.url} · {result.words} words · {result.checks.filter(c => c.ok).length}/{result.checks.length} checks passed</p>
              <p className="small" style={{ marginTop: 6 }}>{result.score >= 70 ? 'Good shape. Fix the remaining items to get quoted more.' : result.score >= 40 ? 'Workable, but AI answers will struggle to quote this page. Fix the red items first.' : 'This page needs work before search and AI can understand it. Start from the top.'}</p>
            </div>
          </div>
          <div className="card">
            {result.checks.map(c => (
              <div className="check-item" key={c.label}>
                <span className={`check-ico ${c.ok ? 'done' : ''}`} style={!c.ok ? { background: '#fef2f2', color: 'var(--danger)' } : {}}>
                  {c.ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 650, fontSize: 15 }}>{c.label}</div>
                  <div className="small muted">{c.detail}</div>
                  {!c.ok && <div className="small" style={{ color: 'var(--accent-dark)', marginTop: 2 }}>Fix: {c.fix}</div>}
                </div>
              </div>
            ))}
          </div>
          {result.aiTips && (
            <div className="card" style={{ marginTop: 18 }}>
              <h3 style={{ marginBottom: 12 }}>Gemini suggestions</h3>
              <div className="result-box">{result.aiTips}</div>
            </div>
          )}
        </>
      )}
    </>
  );
}
