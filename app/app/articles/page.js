'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api, useToast, ConfirmModal, Pager, timeAgo, Icon } from '@/components/ui';
import { StatChips } from '@/components/toolkit';

const PAGE_SIZE = 10;
const MAX_PAGES_FETCH = 20; // up to 200 articles loaded for search + stats

export default function Articles() {
  const [toast, showToast] = useToast();
  const [all, setAll] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [accounts, setAccounts] = useState([]);
  const [wpId, setWpId] = useState('');
  const [view, setView] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const first = await api('/api/articles?page=1');
      let items = first.items || [];
      const pagesToFetch = Math.min(first.pages || 1, MAX_PAGES_FETCH);
      if (pagesToFetch > 1) {
        const rest = await Promise.all(
          Array.from({ length: pagesToFetch - 1 }, (_, i) => api(`/api/articles?page=${i + 2}`).catch(() => ({ items: [] })))
        );
        items = [...items, ...rest.flatMap(d => d.items || [])];
      }
      setAll(items);
      setTotal(first.total ?? items.length);
    } catch (e) { setError(e.message); setAll([]); }
  }, []);

  useEffect(() => {
    load();
    api('/api/accounts').then(d => {
      const wp = (d.accounts || []).filter(a => a.platform === 'wordpress');
      setAccounts(wp);
      setWpId(wp[0]?.id || '');
    }).catch(() => {});
  }, [load]);

  const drafts = (all || []).filter(a => a.status !== 'published').length;
  const published = (all || []).filter(a => a.status === 'published').length;
  const capped = total > (all || []).length;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (all || []).filter(a =>
      (status === 'all' || (status === 'published' ? a.status === 'published' : a.status !== 'published')) &&
      (!needle || `${a.title} ${a.body}`.toLowerCase().includes(needle)));
  }, [all, q, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const items = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function publish(article) {
    if (!wpId) { setError('Connect a WordPress account in Accounts first — then articles publish in one click.'); return; }
    setBusy(article.id); setError('');
    try {
      const d = await api('/api/articles/publish', { method: 'POST', body: JSON.stringify({ articleId: article.id, accountId: wpId }) });
      showToast(d.url ? `Published: ${d.url}` : 'Published on WordPress.');
      load();
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  async function remove() {
    try { await api(`/api/articles/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); load(); showToast('Article deleted.'); }
    catch (e) { setError(e.message); }
  }

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this article?" body="It will be removed from your library. Copies already published on WordPress stay there." confirmLabel="Delete article" danger onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Article Library</h1><p>Articles you generated or saved. Publish any of them to WordPress in one click.</p></div>
        <Link href="/app/ai-studio?tool=article" className="btn accent"><Icon name="Sparkles" size={17} /> Write with AI</Link>
      </div>
      <StatChips items={[
        ['total articles', all === null ? '…' : total],
        ['drafts', all === null ? '…' : drafts],
        ['published', all === null ? '…' : published],
        ['WordPress sites', accounts.length],
      ]} />
      {capped && <p className="muted small" style={{ margin: '-10px 0 16px' }}>Showing the latest {(all || []).length} of {total} articles for search and stats.</p>}
      {error && <div className="form-error">{error} <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Accounts</Link></div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <span style={{ position: 'absolute', left: 14, top: 12, color: 'var(--muted)' }}><Icon name="Search" size={18} /></span>
          <input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search articles by title or text…" style={{ paddingLeft: 42 }} />
        </div>
        <div className="chip-row" style={{ alignSelf: 'center' }}>
          {[['all', 'All'], ['draft', 'Drafts'], ['published', 'Published']].map(([id, label]) => (
            <button key={id} type="button" className={`chip sm ${status === id ? 'active' : ''}`} onClick={() => { setStatus(id); setPage(1); }}>{label}</button>
          ))}
        </div>
        {accounts.length > 1 && (
          <div className="field" style={{ marginBottom: 0, minWidth: 200 }}>
            <label>Publish to</label>
            <select value={wpId} onChange={e => setWpId(e.target.value)}>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>
        )}
      </div>

      {all === null ? <div className="skeleton" /> : filtered.length === 0 ? (
        <div className="card empty"><Icon name="FileText" size={38} />
          <p>{(all || []).length === 0 ? 'No articles yet. Generate one in AI Studio and save it here.' : 'No articles match your search. Try a different word or filter.'}</p>
          {(all || []).length > 0 && <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => { setQ(''); setStatus('all'); }}>Clear search</button>}
        </div>
      ) : (
        <div className="card">
          {items.map(a => (
            <div className="list-row" key={a.id}>
              <span className="tool-ico"><Icon name="FileText" size={20} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 650 }}>{a.title}</div>
                <div className="small muted">{timeAgo(a.created_at)} · {a.body.split(/\s+/).length} words · <span className={`badge ${a.status === 'published' ? '' : 'grey'}`}>{a.status}</span></div>
              </div>
              <button className="btn ghost small" onClick={() => setView(view?.id === a.id ? null : a)}><Icon name="Eye" size={15} /> {view?.id === a.id ? 'Hide' : 'View'}</button>
              <button className="btn ghost small" onClick={() => navigator.clipboard.writeText(a.body).then(() => showToast('Article copied.')).catch(() => setError('Copy failed in this browser.'))}><Icon name="Copy" size={15} /> Copy</button>
              <button className="btn ghost small" onClick={() => publish(a)} disabled={busy === a.id}>{busy === a.id ? <span className="spinner dark" /> : <Icon name="Send" size={15} />} Publish</button>
              <button className="btn danger small" onClick={() => setDeleteId(a.id)} aria-label="Delete"><Icon name="Trash2" size={15} /></button>
            </div>
          ))}
        </div>
      )}
      {view && <div className="result-box" style={{ marginTop: 18 }}>{view.body}</div>}
      <Pager page={safePage} pages={pages} onPage={setPage} />
    </>
  );
}
