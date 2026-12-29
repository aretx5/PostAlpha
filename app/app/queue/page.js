'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api, useToast, ConfirmModal, Icon, Pager, timeAgo } from '@/components/ui';
import { StatChips, ToolFooter } from '@/components/toolkit';

const FILTERS = [['', 'All'], ['scheduled', 'Scheduled'], ['sent', 'Sent'], ['failed', 'Failed'], ['draft', 'Drafts']];
const BADGE = { draft: 'grey', scheduled: 'amber', sent: '', failed: 'red', sending: 'amber' };

export default function Queue() {
  const [toast, showToast] = useToast();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [accounts, setAccounts] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(() => {
    api(`/api/queue?page=${page}${filter ? `&status=${filter}` : ''}`).then(d => { setItems(d.items); setPages(d.pages); }).catch(e => setError(e.message));
  }, [page, filter]);

  const loadStats = useCallback(async () => {
    try {
      const [sent, scheduled, failed] = await Promise.all([
        api('/api/queue?status=sent&page=1'),
        api('/api/queue?status=scheduled&page=1'),
        api('/api/queue?status=failed&page=1'),
      ]);
      const weekAgo = Date.now() - 7 * 86400000;
      let thisWeek = sent.items.filter(i => new Date(i.created_at).getTime() >= weekAgo).length;
      let p = 1;
      while (thisWeek === p * 10 && p < sent.pages && p < 5) {
        p += 1;
        const more = await api(`/api/queue?status=sent&page=${p}`);
        thisWeek += more.items.filter(i => new Date(i.created_at).getTime() >= weekAgo).length;
      }
      setStats({ sent: sent.total, thisWeek, coming: scheduled.total, failed: failed.total });
    } catch { /* stats are a bonus; the list still works */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    loadStats();
    api('/api/accounts').then(d => setAccounts(d.accounts)).catch(() => {});
  }, [loadStats]);

  async function publish(item) {
    setBusy(item.id); setError('');
    try {
      const targetIds = JSON.parse(item.target_ids || '[]').length ? undefined : accounts.map(a => a.id);
      if (!targetIds && !JSON.parse(item.target_ids || '[]').length) throw new Error('Connect an account first.');
      if (targetIds && !targetIds.length) throw new Error('Connect an account in Accounts first, then publish this draft.');
      const d = await api(`/api/queue/${item.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'publish', targetIds }) });
      showToast(d.ok ? 'Posted.' : 'Posting failed — see the result on the post.');
    } catch (e) { setError(e.message); }
    setBusy(''); load(); loadStats();
  }
  async function cancel(item) {
    try { await api(`/api/queue/${item.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'cancel' }) }); load(); loadStats(); showToast('Moved back to drafts.'); }
    catch (e) { setError(e.message); }
  }
  async function remove() {
    try { await api(`/api/queue/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); load(); loadStats(); showToast('Deleted.'); }
    catch (e) { setError(e.message); }
  }

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this post?" body="Drafts and scheduled posts are removed. Posts already sent stay on their platforms." confirmLabel="Delete" danger onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Posts</h1><p>Drafts, scheduled, sent and failed — with the real result of every send.</p></div>
        <Link href="/app/composer" className="btn accent"><Icon name="PenLine" size={17} /> New post</Link>
      </div>
      <StatChips items={[
        ['sent in total', stats ? stats.sent : '…'],
        ['sent this week', stats ? stats.thisWeek : '…'],
        ['coming up', stats ? stats.coming : '…'],
        ['failed', stats ? stats.failed : '…'],
      ]} />
      {error && <div className="form-error">{error}</div>}
      <div className="tabs">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={`tab ${filter === key ? 'active' : ''}`} onClick={() => { setFilter(key); setPage(1); }}>{label}</button>
        ))}
      </div>
      {items === null ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="card empty"><Icon name="CalendarClock" size={38} /><p>Nothing here yet. Write a post in the Composer.</p></div>
      ) : (
        <div className="grid">
          {items.map(item => (
            <div className="card" key={item.id}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                <span className={`badge ${BADGE[item.status] || 'grey'}`}>{item.status}</span>
                <span className="small muted">{timeAgo(item.created_at)}{item.scheduled_at ? ` · scheduled ${new Date(item.scheduled_at).toLocaleString('en-GB')}` : ''}</span>
                <span style={{ flex: 1 }} />
                {(item.status === 'draft' || item.status === 'failed' || item.status === 'scheduled') && (
                  <button className="btn accent small" onClick={() => publish(item)} disabled={busy === item.id}>{busy === item.id ? <span className="spinner" /> : <Icon name="Send" size={15} />} Publish now</button>
                )}
                {item.status === 'scheduled' && <button className="btn ghost small" onClick={() => cancel(item)}><Icon name="XCircle" size={15} /> Cancel schedule</button>}
                <button className="btn danger small" onClick={() => setDeleteId(item.id)} aria-label="Delete"><Icon name="Trash2" size={15} /></button>
              </div>
              {item.title && <div style={{ fontWeight: 700 }}>{item.title}</div>}
              <p style={{ whiteSpace: 'pre-wrap', fontSize: 15, overflowWrap: 'anywhere' }}>{item.content}</p>
              {item.result && <p className="small muted" style={{ marginTop: 10, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.result}</p>}
            </div>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} onPage={setPage} />

      <ToolFooter name="Posts"
        steps={[
          ['Write once', 'Composer, auto post and website sharing all land here.'],
          ['Track every send', 'Scheduled, sent and failed with the real platform result on each post.'],
          ['Fix and retry', 'Publish a draft now, cancel a schedule, or retry a failed post in one tap.'],
        ]}
        faqs={[
          ['When do scheduled posts go out?', 'At your chosen time when the server schedule check runs. On free hosting that check is daily, so Publish now is the instant option.'],
          ['Why did a post fail?', 'The result line on the post shows the platform’s own error — usually an expired token. Reconnect that account in Accounts, then retry.'],
          ['Deleting a sent post here removes it from the platform?', 'No. It only removes the record here. Posts already published stay on their platforms.'],
        ]} />
    </>
  );
}
