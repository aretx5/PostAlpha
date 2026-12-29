'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, User, Crown, Trash2, Database, ExternalLink } from 'lucide-react';
import { api, useToast, ConfirmModal, useMe } from '@/components/ui';

export default function Settings() {
  const me = useMe();
  const router = useRouter();
  const [toast, showToast] = useToast();
  const [name, setName] = useState('');
  const [gemini, setGemini] = useState(null);
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmKey, setConfirmKey] = useState(false);

  useEffect(() => {
    if (me?.user) setName(me.user.name);
    api('/api/settings/gemini').then(setGemini).catch(() => {});
  }, [me]);

  async function saveProfile(e) {
    e.preventDefault(); setBusy('profile'); setError('');
    try { await api('/api/auth/me', { method: 'PATCH', body: JSON.stringify({ name }) }); showToast('Profile saved.'); router.refresh(); }
    catch (err) { setError(err.message); }
    setBusy('');
  }
  async function saveKey(e) {
    e.preventDefault(); setBusy('key'); setError('');
    try {
      const d = await api('/api/settings/gemini', { method: 'POST', body: JSON.stringify({ key }) });
      setGemini({ connected: true, masked: d.masked }); setKey('');
      showToast('Gemini key saved and encrypted. AI tools are ready.');
    } catch (err) { setError(err.message); }
    setBusy('');
  }
  async function removeKey() {
    try { await api('/api/settings/gemini', { method: 'DELETE' }); setGemini({ connected: false, masked: null }); setConfirmKey(false); showToast('Gemini key removed.'); }
    catch (e) { setError(e.message); }
  }
  async function deleteAccount() {
    setBusy('delete');
    try { await api('/api/auth/me', { method: 'DELETE' }); router.push('/'); router.refresh(); }
    catch (e) { setError(e.message); setBusy(''); }
  }

  return (
    <>
      {toast}
      {confirmDelete && <ConfirmModal title="Delete your account and all data?" body="Your community posts, accounts, queue, articles and automations will be permanently deleted. This cannot be undone." confirmLabel="Delete everything" danger busy={busy === 'delete'} onConfirm={deleteAccount} onCancel={() => setConfirmDelete(false)} />}
      {confirmKey && <ConfirmModal title="Remove Gemini key?" body="AI tools will stop working until you add a key again. Your other data stays." confirmLabel="Remove key" danger onConfirm={removeKey} onCancel={() => setConfirmKey(false)} />}
      <div className="page-head"><div><h1>Settings</h1><p>Profile, Gemini key, plan and your data.</p></div></div>
      {error && <div className="form-error">{error}</div>}
      <div className="grid" style={{ gap: 18 }}>
        <form className="card" onSubmit={saveProfile}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}><User size={19} /> Profile</h3>
          <div className="grid c2">
            <div className="field"><label>Name</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
            <div className="field"><label>Email</label><input value={me?.user?.email || ''} disabled /></div>
          </div>
          <button className="btn accent" disabled={busy === 'profile'}>{busy === 'profile' ? <span className="spinner" /> : null} Save profile</button>
        </form>

        <form className="card" onSubmit={saveKey}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><KeyRound size={19} /> Gemini API key</h3>
          <p className="muted small" style={{ marginBottom: 16 }}>
            Every AI tool runs on your own free key. Get it from{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>
              Google AI Studio <ExternalLink size={13} style={{ verticalAlign: -1 }} />
            </a>{' '}— Create API key, copy, paste here. It is encrypted with AES-256 before saving and never shown again.
          </p>
          {gemini?.connected
            ? <p style={{ marginBottom: 16 }}><span className="badge">Connected</span> <span className="muted small" style={{ marginLeft: 8 }}>Saved key {gemini.masked}</span></p>
            : <p style={{ marginBottom: 16 }}><span className="badge amber">No key yet</span> <span className="muted small" style={{ marginLeft: 8 }}>AI tools need this key to work.</span></p>}
          <div className="field"><label>{gemini?.connected ? 'Replace key' : 'Paste your Gemini key'}</label>
            <input value={key} onChange={e => setKey(e.target.value)} placeholder="AIza…" autoComplete="off" /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn accent" disabled={busy === 'key' || !key.trim()}>{busy === 'key' ? <span className="spinner" /> : null} Save key securely</button>
            {gemini?.connected && <button type="button" className="btn danger" onClick={() => setConfirmKey(true)}>Remove key</button>}
          </div>
        </form>

        <div className="card">
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><Crown size={19} /> Plan</h3>
          <p><span className="badge">Free plan</span></p>
          <p className="muted small" style={{ marginTop: 10 }}>All 28 tools, community, up to 3 accounts per platform. Plus (more accounts, no ads) is coming soon — nothing to pay today.</p>
        </div>

        <div className="card">
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><Database size={19} /> Storage</h3>
          {me?.neon
            ? <p className="small"><span className="badge">Neon database connected</span> <span className="muted" style={{ marginLeft: 8 }}>Your accounts and data are permanent.</span></p>
            : <p className="small"><span className="badge amber">Demo storage</span> <span className="muted" style={{ marginLeft: 8 }}>Set <code>DATABASE_URL</code> (Neon) in Vercel env variables for permanent data. See the project README.</span></p>}
        </div>

        <div className="card" style={{ borderColor: '#fecaca' }}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8, color: 'var(--danger)' }}><Trash2 size={19} /> Danger zone</h3>
          <p className="muted small" style={{ marginBottom: 16 }}>Delete your account and everything in it — community posts, connected accounts, queue, articles and automations.</p>
          <button className="btn danger" onClick={() => setConfirmDelete(true)}>Delete my account and data</button>
        </div>
      </div>
    </>
  );
}
