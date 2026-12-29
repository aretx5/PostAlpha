'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Bot, Play, Pause, Trash2, Plus } from 'lucide-react';
import { api, useToast, ConfirmModal, timeAgo } from '@/components/ui';

export default function Automations() {
  const [toast, showToast] = useToast();
  const [items, setItems] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({ name: '', topic: '', language: 'English', targetAccountId: '', postsPerDay: 1, runTime: '09:00' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(() => {
    api('/api/automations').then(d => setItems(d.items)).catch(e => setError(e.message));
    api('/api/accounts').then(d => { setAccounts(d.accounts); if (d.accounts[0]) setForm(f => ({ ...f, targetAccountId: f.targetAccountId || d.accounts[0].id })); }).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e) {
    e.preventDefault(); setBusy('create'); setError('');
    try {
      await api('/api/automations', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...form, name: '', topic: '' });
      load(); showToast('Automation created. Press Run now to test it today.');
    } catch (err) { setError(err.message); }
    setBusy('');
  }
  async function run(item) {
    setBusy(item.id); setError('');
    try { const d = await api('/api/automations/run', { method: 'POST', body: JSON.stringify({ id: item.id }) }); showToast(d.message); }
    catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(''); load();
  }
  async function toggle(item) {
    try { await api(`/api/automations/${item.id}`, { method: 'PATCH', body: JSON.stringify({ active: !item.active }) }); load(); }
    catch (e) { setError(e.message); }
  }
  async function remove() {
    try { await api(`/api/automations/${deleteId}`, { method: 'DELETE' }); setDeleteId(null); load(); showToast('Automation deleted.'); }
    catch (e) { setError(e.message); }
  }
  const accountName = id => accounts.find(a => a.id === id)?.label || 'account removed';

  return (
    <>
      {toast}
      {deleteId && <ConfirmModal title="Delete this automation?" body="It will stop writing and posting. Posts already published stay published." confirmLabel="Delete automation" danger onConfirm={remove} onCancel={() => setDeleteId(null)} />}
      <div className="page-head">
        <div><h1>Automations</h1><p>Pick a topic and a target. Gemini writes fresh content and PostAlpha publishes it — run now, or on schedule via cron.</p></div>
      </div>
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/settings" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Settings</Link>}</div>}
      <form className="card" style={{ marginBottom: 18 }} onSubmit={create}>
        <h3 style={{ marginBottom: 16 }}>New automation</h3>
        {accounts.length === 0 && (
          <div className="banner"><Bot size={19} /><div>Connect an account first in <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> — automations publish to a real channel, page or blog.</div></div>
        )}
        <div className="grid c2">
          <div className="field"><label>Name</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Daily health tips" required /></div>
          <div className="field"><label>Topic (AI writes about this)</label>
            <input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} placeholder="e.g. simple health tips for busy people" required /></div>
          <div className="field"><label>Publish to</label>
            <select value={form.targetAccountId} onChange={e => setForm({ ...form, targetAccountId: e.target.value })} required>
              <option value="">Select connected account…</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.label} ({a.platform})</option>)}
            </select></div>
          <div className="field"><label>Language</label>
            <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
              {['English', 'Urdu', 'Roman Urdu', 'Hindi', 'Bangla', 'Arabic'].map(l => <option key={l}>{l}</option>)}
            </select></div>
          <div className="field"><label>Posts per day</label>
            <input type="number" min="1" max="10" value={form.postsPerDay} onChange={e => setForm({ ...form, postsPerDay: e.target.value })} /></div>
          <div className="field"><label>Preferred time</label>
            <input type="time" value={form.runTime} onChange={e => setForm({ ...form, runTime: e.target.value })} /></div>
        </div>
        <button className="btn accent" disabled={busy === 'create' || accounts.length === 0}>
          {busy === 'create' ? <span className="spinner" /> : <Plus size={17} />} Create automation
        </button>
        <p className="small muted" style={{ marginTop: 12 }}>Scheduled runs use the <code>/api/cron/run</code> endpoint (Vercel Cron is pre-configured daily; see README for Hobby plan limits). “Run now” always works instantly.</p>
      </form>
      {items === null ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="card empty"><Bot size={38} /><p>No automations yet. Create your first one above.</p></div>
      ) : (
        <div className="grid">
          {items.map(a => (
            <div className="card" key={a.id}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <span className="tool-ico"><Bot size={20} /></span>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontWeight: 700 }}>{a.name} <span className={`badge ${a.active ? '' : 'grey'}`} style={{ marginLeft: 6 }}>{a.active ? 'Active' : 'Paused'}</span></div>
                  <div className="small muted">Topic: {a.topic} · {a.language} · {a.posts_per_day}/day at {a.run_time} → {accountName(a.target_account_id)}</div>
                  {a.last_run && <div className="small muted" style={{ marginTop: 4 }}>Last run {timeAgo(a.last_run)}: {a.last_result}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn accent small" onClick={() => run(a)} disabled={busy === a.id}>{busy === a.id ? <span className="spinner" /> : <Play size={15} />} Run now</button>
                  <button className="btn ghost small" onClick={() => toggle(a)}>{a.active ? <Pause size={15} /> : <Play size={15} />} {a.active ? 'Pause' : 'Resume'}</button>
                  <button className="btn danger small" onClick={() => setDeleteId(a.id)} aria-label="Delete"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
