'use client';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { api, Icon } from './ui';
import { TEXT_DESIGNS, VOICE_NAMES, SUBJECT_GROUPS, langCode } from '@/lib/options';

// --- Gemini key gate -------------------------------------------------------
let gateCache = null;
export function useGeminiGate() {
  const [state, setState] = useState(gateCache); // null=loading, true/false
  useEffect(() => {
    if (gateCache !== null) { setState(gateCache); return; }
    api('/api/settings/gemini').then(d => { gateCache = !!d.connected; setState(gateCache); }).catch(() => setState(false));
  }, []);
  return state;
}
export function GeminiWarning({ hasKey }) {
  if (hasKey !== false) return null;
  return (
    <div className="banner warn-banner">
      <Icon name="TriangleAlert" size={20} />
      <div>
        <b>Add your free Gemini key first.</b> Every AI tool here runs on your own free Google Gemini key, so Generate stays off until a key is saved.{' '}
        <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Add it in Gemini settings</Link> — it takes two minutes and stays encrypted.
      </div>
    </div>
  );
}

// --- Layout helpers --------------------------------------------------------
export function StatChips({ items }) {
  return <div className="stat-chips">{items.map(([label, value]) => (
    <span key={label} className="stat-chip"><b>{value}</b> {label}</span>
  ))}</div>;
}
export function StepCard({ n, title, children }) {
  return (
    <section className="card step-card">
      <div className="step-head"><span className="step-num sm">{n}</span><h2>{title}</h2></div>
      {children}
    </section>
  );
}
export function PreviewPanel({ title = 'Preview', empty = 'Your result shows up here.', children, tall }) {
  return (
    <section className="card preview-panel">
      <h2>{title}</h2>
      {children || <div className={`preview-empty ${tall ? 'tall' : ''}`}><Icon name="MonitorPlay" size={34} /><p>{empty}</p></div>}
    </section>
  );
}
export function ToolFooter({ name, steps, faqs }) {
  return (
    <>
      <section className="card" style={{ marginTop: 20 }}>
        <h2 style={{ fontSize: 20, marginBottom: 14 }}>What {name} does</h2>
        <div className="grid c3">
          {steps.map((s, i) => (
            <div key={i}><div className="step-num">{i + 1}</div><h3 style={{ fontSize: 15.5, marginBottom: 4 }}>{s[0]}</h3><p className="muted small">{s[1]}</p></div>
          ))}
        </div>
      </section>
      <section className="faq" style={{ marginTop: 16 }}>
        {faqs.map(([q, a], i) => (
          <details key={i}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>
    </>
  );
}
export function ChipSelect({ options, value, onChange, small }) {
  return (
    <div className="chip-row">
      {options.map(o => {
        const v = typeof o === 'string' ? o : o.id, label = typeof o === 'string' ? o : o.name;
        return <button key={v} type="button" className={`chip ${small ? 'sm' : ''} ${value === v ? 'active' : ''}`} onClick={() => onChange(v)}>{label}</button>;
      })}
    </div>
  );
}
export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="toggle-row">
      <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} />
      <span>{label}{hint ? <span className="muted small" style={{ display: 'block', fontWeight: 400 }}>{hint}</span> : null}</span>
    </label>
  );
}
export function LangSelect({ value, onChange, options, label = 'Language' }) {
  return (
    <div className="field"><label>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(l => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
  );
}

// --- Subject picker (search + grouped chips) -------------------------------
export function SubjectPicker({ value, onChange, groups = SUBJECT_GROUPS, placeholder = 'Search subjects…' }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return Object.entries(groups).map(([g, list]) => [g, needle ? list.filter(s => s.toLowerCase().includes(needle)) : list]).filter(([, l]) => l.length);
  }, [q, groups]);
  const total = Object.values(groups).flat().length;
  return (
    <div className="field">
      <label>Subject <span className="muted" style={{ fontWeight: 400 }}>({total} subjects)</span></label>
      <div className="subject-box">
        <input value={open ? q : (value || '')} placeholder={placeholder}
          onFocus={() => { setOpen(true); setQ(''); }}
          onChange={e => setQ(e.target.value)} />
        {value && !open ? <span className="badge" style={{ position: 'absolute', right: 10, top: 9 }}>{value}</span> : null}
      </div>
      {open && (
        <div className="subject-list">
          {filtered.map(([g, list]) => (
            <div key={g}>
              <div className="side-label" style={{ margin: '10px 2px 6px' }}>{g}</div>
              <div className="chip-row">
                {list.map(s => <button key={s} type="button" className={`chip sm ${value === s ? 'active' : ''}`} onClick={() => { onChange(s); setOpen(false); }}>{s}</button>)}
              </div>
            </div>
          ))}
          {!filtered.length && <p className="muted small">No subject matches. Write your own topic below instead.</p>}
          <button type="button" className="btn ghost small" style={{ marginTop: 10 }} onClick={() => setOpen(false)}>Close list</button>
        </div>
      )}
    </div>
  );
}

// --- Text designs ----------------------------------------------------------
export function TextDesignPicker({ value, onChange }) {
  const [lang, setLang] = useState('English');
  const sample = { English: 'This fact will', Urdu: 'Yeh baat aap ko', Hindi: 'Yeh baat aapko', Bangla: 'Ei kotha apnake' }[lang];
  const sampleAccent = { English: 'surprise you', Urdu: 'hairan kar degi', Hindi: 'hairaan kar degi', Bangla: 'obak kore debe' }[lang];
  return (
    <div className="field">
      <label>Text design</label>
      <div className="design-grid">
        {TEXT_DESIGNS.map(d => (
          <button key={d.id} type="button" className={`design-card ${value === d.id ? 'active' : ''}`} onClick={() => onChange(d.id)}>
            <span className="design-preview" style={{ background: d.id === 'full-top' ? 'linear-gradient(160deg,#134e4a,#0b0f0e)' : 'linear-gradient(160deg,#365f57,#16211e)' }}>
              <span className="design-bar" style={{ background: d.bar, color: d.text, backdropFilter: d.id === 'blurred' ? 'blur(3px)' : 'none', alignSelf: d.id === 'full-top' ? 'flex-start' : 'center', marginTop: d.id === 'full-top' ? 8 : 0 }}>
                {sample} <b style={{ color: d.accent, background: d.id === 'white-red' ? '#dc2626' : 'transparent', padding: d.id === 'white-red' ? '0 4px' : 0, borderRadius: 3 }}>{sampleAccent}</b>
              </span>
            </span>
            <span className="design-name">{d.name}</span>
          </button>
        ))}
      </div>
      <div className="chip-row" style={{ marginTop: 8 }}>
        <span className="muted small" style={{ alignSelf: 'center' }}>Preview in</span>
        {['English', 'Urdu', 'Hindi', 'Bangla'].map(l => <button key={l} type="button" className={`chip sm ${lang === l ? 'active' : ''}`} onClick={() => setLang(l)}>{l}</button>)}
      </div>
    </div>
  );
}
export const designById = id => TEXT_DESIGNS.find(d => d.id === id) || TEXT_DESIGNS[0];

// --- Voice picker ----------------------------------------------------------
export function deviceVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices();
}
export function speak(text, { voiceName, language, rate, pitch } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const named = VOICE_NAMES.find(v => v.name === voiceName);
  const code = langCode(language || 'English');
  const voices = deviceVoices();
  const match = voices.find(v => v.lang?.toLowerCase().startsWith(code)) || voices.find(v => v.lang?.toLowerCase().startsWith('en')) || voices[0];
  if (match) u.voice = match;
  u.lang = match?.lang || code;
  u.rate = rate ?? named?.rate ?? 1;
  u.pitch = pitch ?? named?.pitch ?? 1;
  window.speechSynthesis.speak(u);
  return true;
}
export function VoicePicker({ value, onChange, language, sample }) {
  const [mode, setMode] = useState('free');
  return (
    <div className="field">
      <label>Voice</label>
      <div className="chip-row" style={{ marginBottom: 10 }}>
        <button type="button" className={`chip ${mode === 'gemini' ? 'active' : ''}`} onClick={() => setMode('gemini')}>Gemini voice (about 15 a day)</button>
        <button type="button" className={`chip ${mode === 'free' ? 'active' : ''}`} onClick={() => setMode('free')}>Free voices (unlimited)</button>
      </div>
      {mode === 'gemini' && <p className="muted small" style={{ marginBottom: 10 }}>Gemini voices use your key quota. PostAlpha plays the same named voice with your device voice engine, so nothing extra is charged.</p>}
      <div className="voice-grid">
        {VOICE_NAMES.map(v => (
          <div key={v.name} className={`voice-card ${value === v.name ? 'active' : ''}`} onClick={() => onChange(v.name)} role="button" tabIndex={0}>
            <b>{v.name}</b>
            <span className="muted small">{v.gender} · {v.desc}</span>
            <button type="button" className="btn ghost small" onClick={e => { e.stopPropagation(); onChange(v.name); speak(sample || `Assalam-o-Alaikum, main ${v.name} hoon. Yeh meri awaz ka sample hai.`, { voiceName: v.name, language }); }}>
              <Icon name="Play" size={14} /> Hear
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Downloads / storage ---------------------------------------------------
export function downloadText(filename, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function lsSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
