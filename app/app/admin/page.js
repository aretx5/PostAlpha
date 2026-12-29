'use client';
import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { api, useToast, ConfirmModal, timeAgo } from '@/components/ui';

export default function Admin() {
  const [toast, showToast] = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = () => api('/api/admin').then(setData).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  async function remove() {
    try { await api('/api/admin', { method: 'DELETE', body: JSON.stringify({ postId: deleteId }) }); setDeleteId(null); load(); showToast('Post removed.'); }
    catch (e) { setError(e.message); }
  }

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Remove this community post?" body="Moderation action — the post disappears for everyone." confirmLabel="Remove post" danger onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Admin</h1><p>Users and community moderation. Only the ADMIN_EMAIL account sees this.</p></div>
      </div>
      {error && <div className="form-error">{error}</div>}
      {!data && !error ? <div className="skeleton" /> : data && (
        <>
          <div className="grid c3" style={{ marginBottom: 18 }}>
            <div className="stat"><b>{data.stats.users}</b><span>registered users</span></div>
            <div className="stat"><b>{data.stats.posts}</b><span>community posts</span></div>
            <div className="stat"><b>{data.stats.sent}</b><span>posts sent platform-wide</span></div>
          </div>
          <div className="card" style={{ marginBottom: 18 }}>
            <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><ShieldCheck size={19} /> Users</h3>
            {data.users.length === 0 ? <p className="muted">No users yet.</p> : data.users.map(u => (
              <div className="list-row" key={u.id}>
                <span className="avatar">{u.name[0].toUpperCase()}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 650 }}>{u.name} {u.role === 'admin' && <span className="badge" style={{ marginLeft: 6 }}>Admin</span>}</div>
                  <div className="small muted">{u.email} · joined {timeAgo(u.created_at)} · Gemini {u.hasGemini ? 'connected' : 'not added'}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 8 }}>Community posts (latest 50)</h3>
            {data.posts.map(p => (
              <div className="list-row" key={p.id}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650 }}>{p.title}</div>
                  <div className="small muted">{p.author_name} · {p.category} · {timeAgo(p.created_at)}</div>
                </div>
                <button className="btn danger small" onClick={() => setDeleteId(p.id)}><Trash2 size={15} /> Remove</button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
