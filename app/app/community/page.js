'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api, useToast, ConfirmModal, timeAgo, useMe, Icon } from '@/components/ui';
import { StatChips, ToolFooter } from '@/components/toolkit';

// Display label -> stored category value. 'AI & Tools' maps to the existing
// 'AI Tools' value so older posts stay findable; the rest are stored as-is.
const CATS = [
  ['All', 'All'], ['Blogging', 'Blogging'], ['SEO', 'SEO'], ['AdSense', 'AdSense'],
  ['Affiliate', 'Affiliate'], ['Traffic', 'Traffic'], ['AI & Tools', 'AI Tools'],
  ['Earning', 'Earning'], ['YouTube', 'YouTube'], ['Tips', 'Tips'], ['Questions', 'Questions'],
  ['General', 'General'], ['Facebook', 'Facebook'], ['Pinterest', 'Pinterest'],
];
const SORTS = ['Recent', 'Trending', 'Top', 'Most liked'];

export default function Community() {
  const me = useMe();
  const [toast, showToast] = useToast();
  const [posts, setPosts] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(false);
  const [sort, setSort] = useState('Recent');
  const [stats, setStats] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', category: 'General' });
  const [openComments, setOpenComments] = useState({});
  const [commentText, setCommentText] = useState({});
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchPage = useCallback((p, append, override) => {
    const f = override || { cat, q, mine };
    const params = new URLSearchParams({ page: p, ...(f.cat !== 'All' ? { cat: f.cat } : {}), ...(f.q ? { q: f.q } : {}), ...(f.mine ? { mine: 1 } : {}) });
    return api(`/api/community?${params}`).then(d => {
      setPosts(prev => append && prev ? [...prev, ...d.posts.filter(x => !prev.some(y => y.id === x.id))] : d.posts);
      setPages(d.pages); setPage(p);
    }).catch(e => setError(e.message));
  }, [cat, q, mine]);

  useEffect(() => { const t = setTimeout(() => fetchPage(1, false), 250); return () => clearTimeout(t); }, [fetchPage]);
  useEffect(() => { api('/api/stats').then(d => setStats(d.total)).catch(() => {}); }, []);

  const visible = useMemo(() => {
    if (!posts) return posts;
    const score = p => (p.likeCount || 0) + 2 * (p.commentCount || 0);
    const ageDays = p => Math.max(0, (Date.now() - new Date(p.created_at).getTime()) / 86400e3);
    const list = [...posts];
    if (sort === 'Most liked') list.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
    else if (sort === 'Top') list.sort((a, b) => score(b) - score(a));
    else if (sort === 'Trending') list.sort((a, b) => score(b) / (ageDays(b) + 1) - score(a) / (ageDays(a) + 1));
    else list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return list;
  }, [posts, sort]);

  async function createPost(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api('/api/community', { method: 'POST', body: JSON.stringify(form) });
      setForm({ title: '', body: '', category: 'General' }); setShowForm(false);
      setCat('All'); setMine(false); setSort('Recent');
      await fetchPage(1, false, { cat: 'All', q: '', mine: false });
      setQ('');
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
    try { await api(`/api/community/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); fetchPage(1, false); showToast('Post deleted.'); }
    catch (e) { setError(e.message); }
  }
  function sharePost(post) {
    const link = `${window.location.origin}/app/community#post-${post.id}`;
    navigator.clipboard.writeText(link)
      .then(() => showToast('Post link copied — share it anywhere.'))
      .catch(() => setError(`Copy failed. The link is ${link}`));
  }
  async function loadMore() {
    setLoadingMore(true);
    await fetchPage(page + 1, true);
    setLoadingMore(false);
  }

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this post?" body="The post and its comments will be removed for everyone." confirmLabel="Delete post" danger onConfirm={removePost} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Community</h1><p>Ask, answer and learn with other creators. Reading is open; posting uses your PostAlpha account.</p></div>
        {me?.user
          ? <button className="btn accent" onClick={() => setShowForm(s => !s)}><Icon name="PenLine" size={17} /> New post</button>
          : <Link href="/login" className="btn accent">Log in to post</Link>}
      </div>
      <StatChips items={[
        ['members', stats ? stats.members : '…'],
        ['community posts', stats ? stats.communityPosts : '…'],
        ['categories', CATS.length - 1],
        ['showing', posts ? posts.length : '…'],
      ]} />
      {error && <div className="form-error">{error}</div>}

      {showForm && (
        <form className="card" style={{ marginBottom: 18 }} onSubmit={createPost}>
          <div className="field"><label>Title</label>
            <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="What do you want to ask or share?" required /></div>
          <div className="field"><label>Your post</label>
            <textarea value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Give details — niche, platform, numbers. Real details get real answers." required /></div>
          <div className="field" style={{ maxWidth: 260 }}><label>Category</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATS.slice(1).map(([label, value]) => <option key={value} value={value}>{label}</option>)}
            </select></div>
          <button className="btn accent" disabled={busy}>{busy ? <span className="spinner" /> : null} Post to community</button>
        </form>
      )}

      <div style={{ position: 'relative', marginBottom: 14 }}>
        <span style={{ position: 'absolute', left: 14, top: 12, color: 'var(--muted)' }}><Icon name="Search" size={18} /></span>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search community posts…" style={{ paddingLeft: 42 }} />
      </div>

      <div className="chip-row" style={{ marginBottom: 12 }}>
        {CATS.map(([label, value]) => (
          <button key={value} type="button" className={`chip sm ${cat === value && !mine ? 'active' : ''}`}
            onClick={() => { setCat(value); setMine(false); }}>{label}</button>
        ))}
        {me?.user && <button type="button" className={`chip sm ${mine ? 'active' : ''}`} onClick={() => setMine(true)}>My posts</button>}
      </div>

      <div className="tabs">
        {SORTS.map(s => <button key={s} type="button" className={`tab ${sort === s ? 'active' : ''}`} onClick={() => setSort(s)}>{s}</button>)}
      </div>
      <p className="muted small" style={{ margin: '-4px 0 14px' }}>Sorting applies to the posts loaded below — use Load more to bring in older posts.</p>

      {visible === null ? <div className="skeleton" /> : visible.length === 0 ? (
        <div className="card empty"><Icon name="Users" size={38} /><p>No posts here yet. {me?.user ? 'Be the first to ask something.' : 'Log in and start the conversation.'}</p></div>
      ) : (
        <div className="grid">
          {visible.map(post => {
            const long = (post.body || '').length > 300;
            const isOpen = !!expanded[post.id];
            return (
              <article className="card" key={post.id} id={`post-${post.id}`}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                  <span className="avatar">{(post.author_name || '?')[0].toUpperCase()}</span>
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div style={{ fontWeight: 650, fontSize: 15 }}>{post.author_name}</div>
                    <div className="small muted">{timeAgo(post.created_at)}</div>
                  </div>
                  <span className="badge grey">{post.category === 'AI Tools' ? 'AI & Tools' : post.category}</span>
                  {me?.user && (post.user_id === me.user.id || me.user.role === 'admin') && (
                    <button className="btn danger small" onClick={() => setDeleteId(post.id)} aria-label="Delete post"><Icon name="Trash2" size={15} /></button>
                  )}
                </div>
                <h3 style={{ fontSize: 18, marginBottom: 6 }}>{post.title}</h3>
                <p className="muted" style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>
                  {long && !isOpen ? `${post.body.slice(0, 300)}…` : post.body}
                </p>
                <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
                  <button className="btn ghost small" onClick={() => toggleLike(post)} style={post.likedByMe ? { color: 'var(--danger)', borderColor: '#fecaca' } : {}}>
                    <Icon name="Heart" size={16} /> {post.likeCount}
                  </button>
                  <button className="btn ghost small" onClick={() => toggleComments(post)}>
                    <Icon name="MessageCircle" size={16} /> {post.commentCount} comments
                  </button>
                  {long && (
                    <button className="btn ghost small" onClick={() => setExpanded({ ...expanded, [post.id]: !isOpen })}>
                      <Icon name="Eye" size={16} /> {isOpen ? 'View less' : 'View full post'}
                    </button>
                  )}
                  <button className="btn ghost small" onClick={() => sharePost(post)}>
                    <Icon name="Share2" size={16} /> Share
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
                      <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                        <input value={commentText[post.id] || ''} onChange={e => setCommentText({ ...commentText, [post.id]: e.target.value })}
                          placeholder="Write a helpful answer…" style={{ flex: 1, minWidth: 200 }}
                          onKeyDown={e => e.key === 'Enter' && addComment(post)} />
                        <button className="btn accent small" onClick={() => addComment(post)}>Reply</button>
                      </div>
                    ) : <p className="small muted"><Link href="/login" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Log in</Link> to join the conversation.</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {posts && page < pages && (
        <div style={{ textAlign: 'center', marginTop: 18 }}>
          <button className="btn ghost" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? <span className="spinner dark" /> : <Icon name="ChevronDown" size={16} />} Load more posts (page {page} of {pages})
          </button>
        </div>
      )}

      <ToolFooter name="Community"
        steps={[
          ['Ask with details', 'Niche, platform and real numbers get real answers, not guesses.'],
          ['Answer and earn trust', 'Helpful replies and likes push good posts to Trending and Top.'],
          ['Share what works', 'Copy any post link and share your wins with other creators.'],
        ]}
        faqs={[
          ['Do I need an account to read?', 'No, reading is open. Posting, liking and commenting use your free PostAlpha account.'],
          ['Which category should I pick?', 'The closest one — SEO for ranking questions, Earning for income reports, Questions when you are not sure.'],
          ['Can I delete my post?', 'Yes, your own posts have a delete button. Admins can also remove posts that break the rules.'],
        ]} />
    </>
  );
}
