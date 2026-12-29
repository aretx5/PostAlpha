'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Search, PenLine, Trash2, Users } from 'lucide-react';
import { api, useToast, ConfirmModal, Pager, timeAgo, useMe } from '@/components/ui';

const CATS = ['All', 'General', 'Blogging', 'Facebook', 'Pinterest', 'AI Tools', 'AdSense'];

export default function Community() {
  const me = useMe();
  const [toast, showToast] = useToast();
  const [posts, setPosts] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', category: 'General' });
  const [openComments, setOpenComments] = useState({});
  const [commentText, setCommentText] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page, ...(cat !== 'All' ? { cat } : {}), ...(q ? { q } : {}), ...(mine ? { mine: 1 } : {}) });
    api(`/api/community?${params}`).then(d => { setPosts(d.posts); setPages(d.pages); }).catch(e => setError(e.message));
  }, [page, cat, q, mine]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function createPost(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/community', { method: 'POST', body: JSON.stringify(form) });
      setForm({ title: '', body: '', category: 'General' }); setShowForm(false); setPage(1); load();
      showToast('Posted to the community.');
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  async function toggleLike(post) {
    if (!me?.user) { setError('Please log in to like posts.'); return; }
    try {
      const d = await api(`/api/community/${post.id}/like`, { method: 'POST' });
      setPosts(ps => ps.map(p => p.id === post.id ? { ...p, likedByMe: d.liked, likeCount: d.likeCount } : p));
    } catch (e) { setError(e.message); }
  }
  async function toggleComments(post) {
    if (openComments[post.id]) { setOpenComments({ ...openComments, [post.id]: null }); return; }
    const d = await api(`/api/community/${post.id}/comments`).catch(() => ({ comments: [] }));
    setOpenComments({ ...openComments, [post.id]: d.comments });
  }
  async function addComment(post) {
    const body = (commentText[post.id] || '').trim();
    if (!body) return;
    try {
      const d = await api(`/api/community/${post.id}/comments`, { method: 'POST', body: JSON.stringify({ body }) });
      setOpenComments({ ...openComments, [post.id]: [...(openComments[post.id] || []), d.comment] });
      setCommentText({ ...commentText, [post.id]: '' });
      setPosts(ps => ps.map(p => p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p));
    } catch (e) { setError(e.message); }
  }
  async function removePost() {
    try { await api(`/api/community/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); load(); showToast('Post deleted.'); }
    catch (e) { setError(e.message); }
  }

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this post?" body="The post and its comments will be removed for everyone." confirmLabel="Delete post" danger onConfirm={removePost} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Community</h1><p>Ask, answer and learn with other creators. Reading is open; posting uses your PostAlpha account.</p></div>
        {me?.user
          ? <button className="btn accent" onClick={() => setShowForm(s => !s)}><PenLine size={17} /> New post</button>
          : <Link href="/login" className="btn accent">Log in to post</Link>}
      </div>
      {error && <div className="form-error">{error}</div>}
      {showForm && (
        <form className="card" style={{ marginBottom: 18 }} onSubmit={createPost}>
          <div className="field"><label>Title</label>
            <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="What do you want to ask or share?" required /></div>
          <div className="field"><label>Your post</label>
            <textarea value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Give details — niche, platform, numbers. Real details get real answers." required /></div>
          <div className="field" style={{ maxWidth: 260 }}><label>Category</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATS.slice(1).map(c => <option key={c}>{c}</option>)}
            </select></div>
          <button className="btn accent" disabled={busy}>{busy ? <span className="spinner" /> : null} Post to community</button>
        </form>
      )}
      <div style={{ position: 'relative', marginBottom: 14 }}>
        <Search size={18} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--muted)' }} />
        <input value={q} onChange={e => { setQ(e.target.value); setPage(1); }} placeholder="Search community posts…" style={{ paddingLeft: 42 }} />
      </div>
      <div className="tabs">
        {CATS.map(c => <button key={c} className={`tab ${cat === c && !mine ? 'active' : ''}`} onClick={() => { setCat(c); setMine(false); setPage(1); }}>{c}</button>)}
        {me?.user && <button className={`tab ${mine ? 'active' : ''}`} onClick={() => { setMine(true); setPage(1); }}>My posts</button>}
      </div>
      {posts === null ? <div className="skeleton" /> : posts.length === 0 ? (
        <div className="card empty"><Users size={38} /><p>No posts here yet. {me?.user ? 'Be the first to ask something.' : 'Log in and start the conversation.'}</p></div>
      ) : (
        <div className="grid">
          {posts.map(post => (
            <article className="card" key={post.id}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                <span className="avatar">{(post.author_name || '?')[0].toUpperCase()}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 650, fontSize: 15 }}>{post.author_name}</div>
                  <div className="small muted">{timeAgo(post.created_at)}</div>
                </div>
                <span className="badge grey">{post.category}</span>
                {me?.user && (post.user_id === me.user.id || me.user.role === 'admin') && (
                  <button className="btn danger small" onClick={() => setDeleteId(post.id)} aria-label="Delete post"><Trash2 size={15} /></button>
                )}
              </div>
              <h3 style={{ fontSize: 18, marginBottom: 6 }}>{post.title}</h3>
              <p className="muted" style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>{post.body}</p>
              <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                <button className="btn ghost small" onClick={() => toggleLike(post)} style={post.likedByMe ? { color: 'var(--danger)', borderColor: '#fecaca' } : {}}>
                  <Heart size={16} fill={post.likedByMe ? 'currentColor' : 'none'} /> {post.likeCount}
                </button>
                <button className="btn ghost small" onClick={() => toggleComments(post)}>
                  <MessageCircle size={16} /> {post.commentCount} comments
                </button>
              </div>
              {openComments[post.id] && (
                <div style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
                  {openComments[post.id].length === 0 && <p className="small muted">No comments yet. Be the first to answer.</p>}
                  {openComments[post.id].map(c => (
                    <div key={c.id} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                      <span className="avatar" style={{ width: 32, height: 32, fontSize: 13 }}>{(c.author_name || '?')[0].toUpperCase()}</span>
                      <div><strong className="small">{c.author_name}</strong> <span className="small muted">· {timeAgo(c.created_at)}</span>
                        <div style={{ fontSize: 14.5, whiteSpace: 'pre-wrap' }}>{c.body}</div></div>
                    </div>
                  ))}
                  {me?.user ? (
                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                      <input value={commentText[post.id] || ''} onChange={e => setCommentText({ ...commentText, [post.id]: e.target.value })}
                        placeholder="Write a helpful answer…" onKeyDown={e => e.key === 'Enter' && addComment(post)} />
                      <button className="btn accent small" onClick={() => addComment(post)}>Reply</button>
                    </div>
                  ) : <p className="small muted"><Link href="/login" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Log in</Link> to join the conversation.</p>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} onPage={setPage} />
    </>
  );
}
