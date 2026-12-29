'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { FileText, Trash2, Send, Eye, Sparkles } from 'lucide-react';
import { api, useToast, ConfirmModal, Pager, timeAgo } from '@/components/ui';

export default function Articles() {
  const [toast, showToast] = useToast();
  const [items, setItems] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [accounts, setAccounts] = useState([]);
  const [view, setView] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    api(`/api/articles?page=${page}`).then(d => { setItems(d.items); setPages(d.pages); }).catch(e => setError(e.message));
  }, [page]);
  useEffect(() => { load(); api('/api/accounts').then(d => setAccounts(d.accounts)).catch(() => {}); }, [load]);

  async function publish(article) {
    const wp = accounts.find(a => a.platform === 'wordpress');
    if (!wp) { setError('Connect a WordPress account in Accounts first — then articles publish in one click.'); return; }
    setBusy(article.id); setError('');
    try {
      const d = await api('/api/articles/publish', { method: 'POST', body: JSON.stringify({ articleId: article.id, accountId: wp.id }) });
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
        <Link href="/app/ai-studio?tool=article" className="btn accent"><Sparkles size={17} /> Write with AI</Link>
      </div>
      {error && <div className="form-error">{error} <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Accounts</Link></div>}
      {items === null ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="card empty"><FileText size={38} /><p>No articles yet. Generate one in AI Studio and save it here.</p></div>
      ) : (
        <div className="card">
          {items.map(a => (
            <div className="list-row" key={a.id}>
              <span className="tool-ico"><FileText size={20} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 650 }}>{a.title}</div>
                <div className="small muted">{timeAgo(a.created_at)} · {a.body.split(/\s+/).length} words · <span className={`badge ${a.status === 'published' ? '' : 'grey'}`}>{a.status}</span></div>
              </div>
              <button className="btn ghost small" onClick={() => setView(view?.id === a.id ? null : a)}><Eye size={15} /> {view?.id === a.id ? 'Hide' : 'View'}</button>
              <button className="btn ghost small" onClick={() => publish(a)} disabled={busy === a.id}>{busy === a.id ? <span className="spinner dark" /> : <Send size={15} />} Publish</button>
              <button className="btn danger small" onClick={() => setDeleteId(a.id)} aria-label="Delete"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      )}
      {view && <div className="result-box" style={{ marginTop: 18 }}>{view.body}</div>}
      <Pager page={page} pages={pages} onPage={setPage} />
    </>
  );
}
