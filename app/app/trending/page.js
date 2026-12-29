'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { api, useToast, Icon } from '@/components/ui';
import { useGeminiGate, GeminiWarning, StepCard, ToolFooter, LangSelect, lsSet, downloadText } from '@/components/toolkit';
import { COUNTRIES_50, LANGUAGES_37 } from '@/lib/options';

const ANGLES = [
  ['Countdown post', d => `Countdown or “coming up on ${d}” post for my audience`],
  ['Tips post', d => `Helpful tips post people need before ${d}`],
  ['Question post', d => `Engagement question post about plans for ${d}`],
  ['Offer post', d => `Offer or announcement post timed for ${d}`],
];

export default function Trending() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [country, setCountry] = useState('Pakistan');
  const [countryQuery, setCountryQuery] = useState('');
  const [niche, setNiche] = useState('');
  const [language, setLanguage] = useState('English');
  const [lines, setLines] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const countries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    return q ? COUNTRIES_50.filter(c => c.toLowerCase().includes(q)) : COUNTRIES_50;
  }, [countryQuery]);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i + 1);
    return {
      label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
      full: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      weekend: [0, 6].includes(d.getDay()),
    };
  }), []);

  async function generate() {
    setBusy(true); setError(''); setLines([]);
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'trendranked', topic: `${country}, niche ${niche.trim() || 'general creators'}`, language }) });
      setLines(d.text.split('\n').map(s => s.trim()).filter(Boolean));
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  const topicOf = line => line.replace(/^\d+[.)]\s*/, '').split('—')[0].split(' - ')[0].trim() || line;
  function writePost(line) {
    lsSet('pa-composer-prefill', topicOf(line));
    window.location.href = '/app/composer';
  }
  function makeVideo(line) {
    lsSet('pa-faceless-prefill', topicOf(line));
    window.location.href = '/app/faceless';
  }
  function anglePost(day, make) {
    lsSet('pa-composer-prefill', `${make(day.full)}${niche.trim() ? ` — niche: ${niche.trim()}` : ''} (${country})`);
    window.location.href = '/app/composer';
  }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>Trending</h1><p>What to post next in your country and niche. Rankings are AI estimates from patterns, not live search data — treat them as ideas, then check what your audience responds to.</p></div>
        <Link href="/app/gemini" className="btn ghost"><Icon name="KeyRound" size={17} /> Gemini key</Link>
      </div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}

      <StepCard n={1} title="Your country and niche">
        <div className="field"><label>Country</label>
          <input value={countryQuery} onChange={e => setCountryQuery(e.target.value)} placeholder="Search 50 countries…" style={{ marginBottom: 10 }} />
          <div className="chip-row">
            {countries.map(c => (
              <button key={c} type="button" className={`chip sm ${country === c ? 'active' : ''}`} onClick={() => setCountry(c)}>{c}</button>
            ))}
            {!countries.length && <span className="muted small">No country matches that search.</span>}
          </div>
        </div>
        <div className="grid c2">
          <div className="field"><label>Your niche</label>
            <input value={niche} onChange={e => setNiche(e.target.value)} placeholder="e.g. AI tools, recipes, cricket" /></div>
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_37} />
        </div>
        <button type="button" className="btn accent" onClick={generate} disabled={busy || hasKey === false}
          title={hasKey === false ? 'Add your free Gemini key first' : undefined}>
          {busy ? <span className="spinner" /> : <Icon name="TrendingUp" size={17} />} {busy ? 'Gemini is ranking…' : `Show trending in ${country}`}
        </button>
      </StepCard>

      {lines.length > 0 && (
        <section className="card step-card">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <h2 style={{ fontSize: 18, flex: 1, minWidth: 180 }}>Ranked trends — AI estimates</h2>
            <button type="button" className="btn ghost small" onClick={() => { navigator.clipboard.writeText(lines.join('\n')); showToast('Copied.'); }}><Icon name="Copy" size={15} /> Copy all</button>
            <button type="button" className="btn ghost small" onClick={() => downloadText('trending.txt', lines.join('\n'))}><Icon name="Download" size={15} /> Download</button>
          </div>
          <p className="small muted" style={{ marginBottom: 12 }}>Estimated from patterns by Gemini, not live search numbers. Pick one and turn it into a post, an auto post or a video.</p>
          {lines.map((line, i) => (
            <div className="list-row" key={i} style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 220, fontSize: 15 }}>{line}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn accent small" onClick={() => writePost(line)}><Icon name="PenLine" size={14} /> Write post</button>
                <Link href="/app/automations" className="btn ghost small"><Icon name="Bot" size={14} /> AI auto post</Link>
                <button type="button" className="btn ghost small" onClick={() => makeVideo(line)}><Icon name="Clapperboard" size={14} /> Make video</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="card step-card">
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Days coming up</h2>
        <p className="small muted" style={{ marginBottom: 14 }}>The next 14 days. Plan content around the dates that matter to your audience — tap an angle to start that post in the composer.</p>
        <div className="grid c2">
          {days.map(day => (
            <div key={day.full} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14 }}>
              <div style={{ fontWeight: 700 }}>{day.label} {day.weekend && <span className="badge grey" style={{ marginLeft: 6 }}>Weekend</span>}</div>
              <div className="chip-row" style={{ marginTop: 10 }}>
                {ANGLES.map(([label, make]) => (
                  <button key={label} type="button" className="chip sm" onClick={() => anglePost(day, make)}>{label}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <ToolFooter name="Trending"
        steps={[
          ['Pick country and niche', '50 countries, Pakistan first, plus your niche and language.'],
          ['See ranked ideas', 'Gemini ranks likely-trending topics with estimated searches and a headline angle.'],
          ['Act on one tap', 'Write the post, start an auto post, or make a faceless video from any trend.'],
        ]}
        faqs={[
          ['Are these real live trends?', 'No — they are AI estimates from patterns, clearly labelled. PostAlpha does not fake live search data. Use them as strong starting ideas.'],
          ['What is Days coming up for?', 'Planning ahead. Weekends and upcoming dates are when countdown, tips and offer posts perform best; each angle opens the composer prefilled.'],
          ['How often should I check?', 'A few times a week is plenty. Trends move, and fresh ideas beat repeating yesterday’s list.'],
        ]} />
    </>
  );
}
