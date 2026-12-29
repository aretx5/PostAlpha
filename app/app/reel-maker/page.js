'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import { useGeminiGate, GeminiWarning, ChipSelect, Toggle, LangSelect, SubjectPicker, TextDesignPicker, designById, VoicePicker, speak, PreviewPanel, ToolFooter, lsGet, lsSet } from '@/components/toolkit';
import { LANGUAGES_14, TRANSITIONS } from '@/lib/options';

const QUICK = ['Amazing facts', 'Scary stories', 'Money tips', 'Health tips', 'History mysteries', 'Motivational stories', 'AI tools', 'Cricket', 'Life hacks', 'Islamic stories'];

export default function ReelMaker() {
  const hasKey = useGeminiGate();
  const [toast, showToast] = useToast();
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [source, setSource] = useState('category');
  const [subject, setSubject] = useState('Amazing facts');
  const [prompt, setPrompt] = useState('');
  const [voice, setVoice] = useState('Puck');
  const [language, setLanguage] = useState('Urdu');
  const [length, setLength] = useState('20');
  const [design, setDesign] = useState('black-yellow');
  const [transitions, setTransitions] = useState(['Mix all']);
  const [swoosh, setSwoosh] = useState(true);
  const [hashtags, setHashtags] = useState(true);
  const [music, setMusic] = useState('none');
  const [title, setTitle] = useState('Your hook line');
  const [lines, setLines] = useState('First point goes here\nSecond point goes here\nFollow for more');
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [autoSaved, setAutoSaved] = useState(false);

  useEffect(() => {
    setHistory(lsGet('pa-reel-history', []));
    const cfg = lsGet('pa-reel-automation', null);
    if (cfg) {
      setSubject(cfg.subject || 'Amazing facts'); setLanguage(cfg.language || 'Urdu');
      setLength(cfg.length || '20'); setDesign(cfg.design || 'black-yellow');
      setVoice(cfg.voice || 'Puck'); setAutoSaved(true);
    }
    for (const key of ['pa-faceless-prefill', 'pa-reel-prefill', 'postalpha-reel-prefill']) {
      const pre = localStorage.getItem(key);
      if (pre) {
        let text = pre;
        try { const parsed = JSON.parse(pre); text = parsed.topic || parsed.text || pre; } catch {}
        const clean = String(text).split('\n').map(x => x.replace(/^(Hook|Script|Caption|Visual):\s*/i, '').trim()).filter(x => x && x.length < 90).slice(0, 6);
        if (clean.length === 1) { setPrompt(clean[0]); setSource('prompt'); }
        else if (clean.length) { setTitle(clean[0]); setLines(clean.slice(1).join('\n') || clean[0]); }
        localStorage.removeItem(key);
        break;
      }
    }
  }, []);

  function toggleTransition(t) {
    setTransitions(prev => {
      if (t === 'Mix all') return ['Mix all'];
      const without = prev.filter(x => x !== 'Mix all');
      return without.includes(t) ? (without.filter(x => x !== t).length ? without.filter(x => x !== t) : ['Mix all']) : [...without, t];
    });
  }

  function draw(progress) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const des = designById(design);
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#134e4a'); grad.addColorStop(1, '#0b0f0e');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    const all = [title, ...lines.split('\n').filter(Boolean)];
    const per = 1 / all.length;
    const idx = Math.min(all.length - 1, Math.floor(progress / per));
    const local = (progress - idx * per) / per;
    const active = transitions.includes('Mix all') ? TRANSITIONS[1 + (idx % 12)] : transitions[idx % transitions.length];
    let alpha = 1, dx = 0, scale = 1;
    if (local < 0.25) {
      const p = local / 0.25;
      if (/fade|dissolve|blur/i.test(active)) alpha = p;
      else if (/zoom|ken/i.test(active)) scale = 0.85 + 0.15 * p;
      else if (/slide|whip|wipe/i.test(active)) dx = (1 - p) * W * 0.6;
      else if (/flash|strobe/i.test(active)) { ctx.fillStyle = `rgba(255,255,255,${1 - p})`; ctx.fillRect(0, 0, W, H); }
      else alpha = Math.min(1, p * 1.6);
      if (swoosh) { ctx.fillStyle = des.accent; ctx.globalAlpha = 1 - p; ctx.fillRect(0, H * p, W, 26); ctx.globalAlpha = 1; }
    }
    const wrapped = [];
    let line = '';
    for (const w of all[idx].split(' ')) {
      if ((line + ' ' + w).trim().length > 16) { wrapped.push(line.trim()); line = w; } else line += ' ' + w;
    }
    if (line.trim()) wrapped.push(line.trim());
    const fontPx = (idx === 0 ? 92 : 76) * scale;
    ctx.font = `800 ${fontPx}px Inter, Arial, sans-serif`;
    const barH = wrapped.length * fontPx * 1.25 + 60;
    const barY = H / 2 - barH / 2;
    ctx.globalAlpha = alpha;
    if (des.bar !== 'transparent') { ctx.fillStyle = des.bar; ctx.fillRect(40 + dx, barY, W - 80, barH); }
    ctx.fillStyle = idx === 0 && des.id !== 'white-red' ? des.accent : des.text;
    wrapped.forEach((l, i) => ctx.fillText(l, W / 2 + dx, barY + 70 + i * fontPx * 1.25));
    ctx.globalAlpha = 1;
    ctx.fillStyle = des.accent;
    ctx.fillRect(60, H - 120, (W - 120) * progress, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 34px Inter, Arial, sans-serif';
    ctx.globalAlpha = 0.85;
    ctx.fillText(hashtags ? `#${subject.replace(/\s+/g, '')} #shorts` : 'Made with PostAlpha', W / 2, H - 60);
    ctx.globalAlpha = 1;
  }
  useEffect(() => { draw(0.12); }, [title, lines, design, transitions, swoosh, hashtags, subject]);

  async function writeScript() {
    setBusy(true); setError('');
    try {
      const topic = source === 'prompt' ? (prompt.trim() || subject) : subject;
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'faceless', topic: `${topic}. About ${length} seconds.`, language }) });
      const spoken = d.text.split('\n').map(x => x.trim()).filter(x => x && !/^visual:/i.test(x))
        .map(x => x.replace(/^(hook:|scene \d+:?)/i, '').trim()).filter(x => x.length > 3 && x.length < 120).slice(0, 7);
      if (spoken.length) { setTitle(spoken[0]); setLines(spoken.slice(1).join('\n') || spoken[0]); }
      showToast('Script on the canvas. Preview, then make the video.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  function play() {
    cancelAnimationFrame(animRef.current);
    setPlaying(true);
    const start = performance.now();
    const dur = Number(length) * 1000;
    const tick = t => {
      const p = Math.min(1, (t - start) / dur);
      draw(p);
      if (p < 1) animRef.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    animRef.current = requestAnimationFrame(tick);
  }
  function record() {
    const canvas = canvasRef.current;
    setError(''); setDownloadUrl('');
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      setError('This browser cannot record canvas video. Try Chrome on desktop or Android.');
      return;
    }
    const mp4 = MediaRecorder.isTypeSupported('video/mp4');
    const mime = mp4 ? 'video/mp4' : 'video/webm';
    const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: mime, videoBitsPerSecond: 8000000 });
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      setDownloadUrl(URL.createObjectURL(new Blob(chunks, { type: mime })));
      setRecording(false);
      const entry = { name: title.slice(0, 60), date: new Date().toISOString(), length, subject };
      const list = [entry, ...history].slice(0, 30);
      setHistory(list); lsSet('pa-reel-history', list);
      showToast(`Video ready (${mp4 ? 'MP4' : 'WebM'}). Download it below.`);
    };
    setRecording(true);
    rec.start();
    play();
    setTimeout(() => rec.stop(), Number(length) * 1000 + 300);
  }
  function saveAutomation() {
    lsSet('pa-reel-automation', { subject, prompt, language, length, design, voice, transitions, music, hashtags, savedAt: new Date().toISOString() });
    setAutoSaved(true);
    showToast('Automation settings saved on this device.');
  }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>Video automation</h1><p>Pick a category or write a prompt, let AI script it, and make the vertical video on your device. Nothing is uploaded.</p></div>
        <Link href="/app/automations" className="btn ghost"><Icon name="Bot" size={17} /> Auto post</Link>
      </div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error}</div>}
      <div className="two-col">
        <div className="grid" style={{ gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Topic</h2>
            <div className="tabs" style={{ marginBottom: 14 }}>
              <button type="button" className={`tab ${source === 'category' ? 'active' : ''}`} onClick={() => setSource('category')}>Category</button>
              <button type="button" className={`tab ${source === 'prompt' ? 'active' : ''}`} onClick={() => setSource('prompt')}>My own prompt</button>
            </div>
            {source === 'category' ? (
              <>
                <div className="chip-row" style={{ marginBottom: 12 }}>
                  {QUICK.map(q => <button key={q} type="button" className={`chip sm ${subject === q ? 'active' : ''}`} onClick={() => setSubject(q)}>{q}</button>)}
                </div>
                <SubjectPicker value={subject} onChange={setSubject} />
              </>
            ) : (
              <div className="field"><label>Your prompt</label>
                <textarea value={prompt} onChange={e => setPrompt(e.target.value)} style={{ minHeight: 90 }} placeholder="e.g. Three facts about the deep ocean that sound fake" /></div>
            )}
            <div className="grid c2">
              <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
              <div className="field"><label>Length</label>
                <ChipSelect options={[{ id: '15', name: '15s' }, { id: '20', name: '20s' }, { id: '30', name: '30s' }]} value={length} onChange={setLength} small /></div>
            </div>
            <VoicePicker value={voice} onChange={setVoice} language={language} />
            <button type="button" className="btn accent" onClick={writeScript} disabled={busy || hasKey === false}>
              {busy ? <span className="spinner" /> : <Icon name="Sparkles" size={16} />} {busy ? 'Writing script…' : 'Write my script with AI'}
            </button>
            <p className="muted small" style={{ marginTop: 8 }}>No key? Type the hook and lines yourself below — making the video never needs a key.</p>
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Look, transitions and sound</h2>
            <TextDesignPicker value={design} onChange={setDesign} />
            <div className="field"><label>Transitions (tap to pick more than one)</label>
              <div className="chip-row">
                {TRANSITIONS.map(t => (
                  <button key={t} type="button" className={`chip sm ${transitions.includes(t) ? 'active' : ''}`} onClick={() => toggleTransition(t)}>{t}</button>
                ))}
              </div>
              <p className="muted small" style={{ marginTop: 6 }}>Fade, zoom, slide and flash animate on the canvas; the rest use a clean fade. Mix all rotates through them scene by scene.</p>
            </div>
            <Toggle label="Swoosh bar between scenes" hint="A coloured sweep marks each scene change. Add the whoosh sound in your editor." checked={swoosh} onChange={setSwoosh} />
            <Toggle label="Hashtags on the video" checked={hashtags} onChange={setHashtags} />
            <div className="field"><label>Music</label>
              <select value={music} onChange={e => setMusic(e.target.value)}>
                <option value="none">No music</option><option value="dramatic">Dramatic</option>
                <option value="calm">Calm</option><option value="upbeat">Upbeat</option><option value="phonk">Phonk</option>
              </select>
              <p className="muted small" style={{ marginTop: 6 }}>Saved with your automation settings. The browser recording has no music track — add it in the app you post to.</p></div>
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>3. Make the video</h2>
            <div className="field"><label>Hook line (first screen)</label><input value={title} onChange={e => setTitle(e.target.value)} /></div>
            <div className="field"><label>Lines (one screen per line)</label>
              <textarea value={lines} onChange={e => setLines(e.target.value)} style={{ minHeight: 110 }} /></div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn ghost" onClick={play} disabled={playing || recording}><Icon name="Play" size={16} /> Preview</button>
              <button type="button" className="btn ghost" onClick={() => speak([title, ...lines.split('\n')].join('. '), { voiceName: voice, language })}>
                <Icon name="Mic" size={16} /> Voice preview
              </button>
              <button type="button" className="btn accent" onClick={record} disabled={recording}>
                <Icon name="Video" size={16} /> {recording ? `Making ${length}s video…` : 'Make my video on device'}
              </button>
              {downloadUrl && <a href={downloadUrl} download="postalpha-reel" className="btn"><Icon name="Download" size={16} /> Download video</a>}
            </div>
            <p className="muted small" style={{ marginTop: 12 }}>1080×1920. Chrome records MP4 where supported, otherwise WebM. Voice preview plays on your device and is not inside the recording.</p>
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Automation</h2>
            <p className="muted small" style={{ marginBottom: 12 }}>
              Save this setup and reuse it every time. Posting on a schedule happens in Auto post — the video itself is still made here on your device, then queued there.
              {autoSaved ? ' A saved setup is loaded.' : ''}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn ghost" onClick={saveAutomation}><Icon name="Save" size={16} /> Save automation settings</button>
              <Link href="/app/automations" className="btn ghost"><Icon name="CalendarClock" size={16} /> Open automations</Link>
            </div>
            {history.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <b className="small">Videos made on this device</b>
                {history.map((h, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
                    <span>{h.name}</span>
                    <span className="muted small">{h.subject} · {h.length}s · {new Date(h.date).toLocaleDateString('en-GB')}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        <PreviewPanel title="Preview" tall>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <canvas ref={canvasRef} width={1080} height={1920} className="preview" />
          </div>
        </PreviewPanel>
      </div>
      <ToolFooter name="Video automation"
        steps={[['Pick a topic', 'A category, a quick chip, or your own prompt — in 14 languages.'], ['Style it', 'Text design, transitions, swoosh and hashtags show on the live canvas.'], ['Make and queue', 'Record on your device, download, then schedule it in Auto post.']]}
        faqs={[['Does it post by itself?', 'No. The video is made on your device; Auto post schedules the posting of finished videos.'], ['Is music or voice inside the file?', 'No — both preview on your device. Add them in your editor or the posting app.'], ['MP4 or WebM?', 'MP4 where Chrome supports it, otherwise WebM. Both upload fine to Facebook and YouTube.']]} />
    </>
  );
}
