'use client';
import { useEffect, useState } from 'react';
import { api, useToast, ConfirmModal, Icon } from '@/components/ui';
import { StatChips, StepCard, ToolFooter } from '@/components/toolkit';

export default function GeminiPage() {
  const [toast, showToast] = useToast();
  const [gemini, setGemini] = useState(null);
  const [paste, setPaste] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [removeIdx, setRemoveIdx] = useState(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const load = () => api('/api/settings/gemini').then(setGemini).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  const count = gemini?.count ?? gemini?.keys?.length ?? 0;
  const max = gemini?.max ?? 10;

  async function testAndSave() {
    const keys = [...new Set(paste.split(/[\n,]+/).map(k => k.trim()).filter(k => k.length >= 20))];
    if (!keys.length) { setError('Paste at least one full Gemini key (one per line).'); return; }
    setBusy('test'); setError(''); setResults(keys.map(() => ({ state: 'testing' })));
    const working = [];
    const out = [];
    for (let i = 0; i < keys.length; i++) {
      try {
        const d = await api('/api/settings/gemini/test', { method: 'POST', body: JSON.stringify({ key: keys[i] }) });
        out[i] = { state: 'ok', message: `Working — ${d.model || 'Gemini'} replied.` };
        working.push(keys[i]);
      } catch (e) {
        out[i] = { state: 'bad', message: e.message.replace('NO_KEY: ', '') };
      }
      setResults([...out]);
    }
    if (!working.length) {
      setError('None of those keys worked, so nothing was saved. Check the keys in Google AI Studio and paste again.');
      setBusy(''); return;
    }
    setBusy('save');
    try {
      const d = await api('/api/settings/gemini', { method: 'POST', body: JSON.stringify({ keys: working }) });
      setGemini({ connected: true, count: d.count, max: d.max ?? 10, keys: d.keys, masked: d.masked });
      setPaste('');
      showToast(`${working.length} working key${working.length > 1 ? 's' : ''} saved and encrypted. AI tools are ready.`);
    } catch (e) { setError(e.message); }
    setBusy('');
  }

  async function removeOne() {
    setBusy('remove');
    try {
      const d = await api('/api/settings/gemini', { method: 'DELETE', body: JSON.stringify({ index: removeIdx }) });
      setGemini(g => ({ ...g, connected: d.count > 0, count: d.count, keys: d.keys, masked: d.keys?.[0] || null }));
      setRemoveIdx(null);
      showToast('Key removed.');
    } catch (e) { setError(e.message); }
    setBusy('');
  }
  async function removeAll() {
    setBusy('remove');
    try {
      await api('/api/settings/gemini', { method: 'DELETE' });
      setGemini({ connected: false, count: 0, max: 10, keys: [], masked: null });
      setConfirmAll(false);
      showToast('All Gemini keys removed.');
    } catch (e) { setError(e.message); }
    setBusy('');
  }

  return (
    <>
      {toast}
      {removeIdx !== null && <ConfirmModal title="Remove this key?" body="PostAlpha will stop using it. Your other saved keys keep working." confirmLabel="Remove key" danger busy={busy === 'remove'} onConfirm={removeOne} onCancel={() => setRemoveIdx(null)} />}
      {confirmAll && <ConfirmModal title="Remove all Gemini keys?" body="Every AI tool will stop working until you add a key again." confirmLabel="Remove all keys" danger busy={busy === 'remove'} onConfirm={removeAll} onCancel={() => setConfirmAll(false)} />}
      <div className="page-head"><div><h1>Gemini</h1><p>Every AI tool runs on your own free Gemini keys, so PostAlpha stays free. Add up to 10 — if one hits its daily limit, the next one takes over.</p></div></div>
      <StatChips items={[['keys saved', `${count} of ${max}`], ['AI tools', count > 0 ? 'ready' : 'waiting for a key'], ['storage', 'AES-256 encrypted']]} />
      {error && <div className="form-error">{error}</div>}

      <StepCard n={1} title="Get your free key">
        <ol style={{ margin: '0 0 6px 18px', lineHeight: 1.9, fontSize: 15 }}>
          <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-dark)', fontWeight: 650 }}>Google AI Studio <Icon name="ExternalLink" size={13} /></a> and sign in with your Google account.</li>
          <li>Click <b>Create API key</b> and copy the key it shows you.</li>
          <li>Paste it below. Repeat with more Google accounts if you want backup keys.</li>
        </ol>
        <p className="small muted">Free keys have a daily limit. Saving several keys means AI tools keep working when one runs out for the day.</p>
      </StepCard>

      <StepCard n={2} title="Paste keys — tested before saving">
        <div className="field"><label>Gemini keys (one per line)</label>
          <textarea value={paste} onChange={e => setPaste(e.target.value)} placeholder={'AIza…\nAIza…'} autoComplete="off" style={{ minHeight: 96, fontFamily: 'monospace', fontSize: 13.5 }} /></div>
        <button type="button" className="btn accent" onClick={testAndSave} disabled={!!busy || !paste.trim()}>
          {busy ? <span className="spinner" /> : <Icon name="KeyRound" size={17} />}
          {busy === 'test' ? 'Testing each key…' : busy === 'save' ? 'Saving working keys…' : 'Test and save keys'}
        </button>
        <p className="small muted" style={{ marginTop: 10 }}>Each key is tested live first. Only working keys are saved, encrypted with AES-256, and a full key is never shown again — only its last 4 characters.</p>
        {results.length > 0 && (
          <div style={{ marginTop: 14 }}>
            {results.map((r, i) => (
              <div className="list-row" key={i}>
                <span className="tool-ico" style={r.state === 'bad' ? { background: '#fef2f2', color: 'var(--danger)' } : undefined}>
                  <Icon name={r.state === 'ok' ? 'CheckCircle2' : r.state === 'bad' ? 'XCircle' : 'LoaderCircle'} size={19} />
                </span>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 650 }}>Key {i + 1}</div>
                  <div className="small muted">{r.state === 'testing' ? 'Testing…' : r.message}</div>
                </div>
                {r.state === 'ok' && <span className="badge">Saved</span>}
                {r.state === 'bad' && <span className="badge red">Not saved</span>}
              </div>
            ))}
          </div>
        )}
      </StepCard>

      <StepCard n={3} title={`Saved keys — ${count} of ${max}`}>
        {gemini === null ? <div className="skeleton" style={{ minHeight: 60 }} />
          : !gemini.keys?.length ? (
            <p className="muted"><span className="badge amber">No key yet</span> <span className="small" style={{ marginLeft: 6 }}>AI tools need a key — without one they show a clear message, never fake output.</span></p>
          ) : (
            <>
              {gemini.keys.map((masked, i) => (
                <div className="list-row" key={i}>
                  <span className="tool-ico"><Icon name="KeyRound" size={19} /></span>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontWeight: 650, fontFamily: 'monospace', fontSize: 14 }}>{masked}</div>
                    <div className="small muted">{i === 0 ? 'Main key — used first' : `Backup key ${i}`}</div>
                  </div>
                  <span className="badge">Connected</span>
                  <button type="button" className="btn danger small" onClick={() => setRemoveIdx(i)}><Icon name="Trash2" size={15} /> Remove</button>
                </div>
              ))}
              <button type="button" className="btn ghost small" style={{ marginTop: 12 }} onClick={() => setConfirmAll(true)}>
                <Icon name="Trash2" size={15} /> Remove all keys
              </button>
            </>
          )}
        <p className="small muted" style={{ marginTop: 12 }}>Keys are encrypted with AES-256 before saving and only used on the server to run your AI tools. Model: gemini-2.5-flash (server setting).</p>
      </StepCard>

      <ToolFooter name="Gemini keys"
        steps={[
          ['Get a free key', 'Two minutes in Google AI Studio with any Google account.'],
          ['Paste and test', 'Paste several keys at once — each is tested live, only working ones save.'],
          ['AI tools unlock', 'Every generator runs on your keys, rotating automatically at daily limits.'],
        ]}
        faqs={[
          ['Why do I need my own key?', 'So PostAlpha can stay free with no usage bill passed to you. Your key, your free quota, your control.'],
          ['Is my key safe?', 'It is encrypted with AES-256, never shown again after saving, and only used server-side for your own AI requests. Remove it any time above.'],
          ['What happens at the daily limit?', 'PostAlpha moves to your next saved key automatically. With no keys left for the day, tools show a clear message instead of fake output.'],
        ]} />
    </>
  );
}
