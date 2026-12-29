'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, useToast, ConfirmModal, useMe, Icon } from '@/components/ui';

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

  const keyCount = gemini?.count ?? (gemini?.connected ? 1 : 0);
  const keyMax = gemini?.max ?? 10;
  const maskedKeys = gemini?.keys?.length ? gemini.keys : (gemini?.masked ? [gemini.masked] : []);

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
      setGemini({ connected: true, count: d.count, max: d.max ?? 10, masked: d.masked, keys: d.keys || [] });
      setKey('');
      showToast('Gemini key saved and encrypted. AI tools are ready.');
    } catch (err) { setError(err.message); }
    setBusy('');
  }
  async function removeKeys() {
    try {
      await api('/api/settings/gemini', { method: 'DELETE' });
      setGemini({ connected: false, count: 0, max: 10, masked: null, keys: [] });
      setConfirmKey(false); showToast('All Gemini keys removed.');
    } catch (e) { setError(e.message); }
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
      {confirmKey && <ConfirmModal title="Remove all Gemini keys?" body="AI tools will stop working until you add a key again. Your other data stays. To remove just one key, use the Gemini manager." confirmLabel="Remove all keys" danger onConfirm={removeKeys} onCancel={() => setConfirmKey(false)} />}
      <div className="page-head"><div><h1>Settings</h1><p>Profile, Gemini keys, plan and your data.</p></div></div>
      {error && <div className="form-error">{error}</div>}
      <div className="grid" style={{ gap: 18 }}>
        <form className="card" onSubmit={saveProfile}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}><Icon name="User" size={19} /> Profile</h3>
          <div className="grid c2">
            <div className="field"><label>Name</label><input value={name} onChange={e => setName(e.target.value)} required /></div>
            <div className="field"><label>Email</label><input value={me?.user?.email || ''} disabled /></div>
          </div>
          <button className="btn accent" disabled={busy === 'profile'}>{busy === 'profile' ? <span className="spinner" /> : null} Save profile</button>
        </form>

        <form className="card" onSubmit={saveKey}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><Icon name="KeyRound" size={19} /> Gemini API keys</h3>
          <p className="muted small" style={{ marginBottom: 16 }}>
            Every AI tool runs on your own free keys. Get one from{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>
              Google AI Studio <Icon name="ExternalLink" size={13} />
            </a>{' '}— Create API key, copy, paste here. Keys are encrypted with AES-256 before saving and never shown again.
            Adding more keys spreads your free daily quota across them.
          </p>
          {gemini === null ? <div className="skeleton" style={{ marginBottom: 16 }} /> : (
            <div style={{ marginBottom: 16 }}>
              <p style={{ marginBottom: 10 }}>
                {keyCount > 0 ? <span className="badge">Connected</span> : <span className="badge amber">No key yet</span>}
                <span className="muted small" style={{ marginLeft: 8 }}><strong>{keyCount} of {keyMax}</strong> keys saved{keyCount === 0 ? ' — AI tools need at least one key to work.' : ''}</span>
              </p>
              {maskedKeys.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  {maskedKeys.map((m, i) => (
                    <div className="list-row" key={`${m}-${i}`}>
                      <span className="tool-ico"><Icon name="KeyRound" size={17} /></span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="small" style={{ fontWeight: 650 }}>Key {i + 1}</div>
                        <div className="small muted">{m}</div>
                      </div>
                      <span className="badge grey">Encrypted</span>
                    </div>
                  ))}
                </div>
              )}
              <Link href="/app/gemini" className="btn ghost small"><Icon name="Settings2" size={15} /> Open full Gemini manager</Link>
            </div>
          )}
          <div className="field"><label>{keyCount > 0 ? 'Add another key' : 'Paste your Gemini key'}</label>
            <input value={key} onChange={e => setKey(e.target.value)} placeholder="AIza…" autoComplete="off" /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn accent" disabled={busy === 'key' || !key.trim() || keyCount >= keyMax}>
              {busy === 'key' ? <span className="spinner" /> : null} Save key securely</button>
            {keyCount > 0 && <button type="button" className="btn danger" onClick={() => setConfirmKey(true)}>Remove all keys</button>}
          </div>
          {keyCount >= keyMax && <p className="muted small" style={{ marginTop: 10 }}>Key limit reached ({keyMax}). Remove one in the <Link href="/app/gemini" style={{ fontWeight: 650, textDecoration: 'underline' }}>Gemini manager</Link> to add another.</p>}
        </form>

        <div className="card">
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><Icon name="Crown" size={19} /> Plan</h3>
          <p><span className="badge">Free plan</span></p>
          <p className="muted small" style={{ marginTop: 10 }}>All tools, community, up to 3 accounts per platform and 4 blogs. Plus (more accounts, no ads) is coming soon — nothing to pay today.</p>
        </div>

        <div className="card">
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}><Icon name="Database" size={19} /> Storage</h3>
          {me?.neon
            ? <p className="small"><span className="badge">Neon database connected</span> <span className="muted" style={{ marginLeft: 8 }}>Your accounts and data are permanent.</span></p>
            : <p className="small"><span className="badge amber">Demo storage</span> <span className="muted" style={{ marginLeft: 8 }}>Set <code>DATABASE_URL</code> (Neon) in Vercel env variables for permanent data. See the project README.</span></p>}
        </div>

        <div className="card" style={{ borderColor: '#fecaca' }}>
          <h3 style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8, color: 'var(--danger)' }}><Icon name="Trash2" size={19} /> Danger zone</h3>
          <p className="muted small" style={{ marginBottom: 16 }}>Delete your account and everything in it — community posts, connected accounts, queue, articles and automations.</p>
          <button className="btn danger" onClick={() => setConfirmDelete(true)}>Delete my account and data</button>
        </div>
      </div>
    </>
  );
}
