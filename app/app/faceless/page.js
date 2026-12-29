'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, Icon, useToast } from '@/components/ui';
import { useGeminiGate, GeminiWarning, ChipSelect, Toggle, LangSelect, SubjectPicker, TextDesignPicker, designById, VoicePicker, speak, PreviewPanel, ToolFooter, downloadText } from '@/components/toolkit';
import { LANGUAGES_10, FACELESS_STYLES, SUBJECTS } from '@/lib/options';

const PALETTES = {
  Auto: ['#0b0f0e', '#ffffff', '#34d399'], Archive: ['#292019', '#fef3c7', '#d97706'],
  Newsroom: ['#7f1d1d', '#ffffff', '#facc15'], Orbit: ['#0c1445', '#e0e7ff', '#38bdf8'],
  Noir: ['#000000', '#f5f5f5', '#a3a3a3'], Luxe: ['#1c1917', '#fef9c3', '#eab308'],
  Terra: ['#431407', '#ffedd5', '#fb923c'], Neon: ['#17052e', '#fae8ff', '#e879f9'],
  Blaze: ['#450a0a', '#ffffff', '#f97316'],
};
const LONG_CATS = ['True stories', 'History mysteries', 'Unsolved mysteries', 'Scary stories', 'Success stories', 'Ancient history', 'Lost cities', 'Business ideas', 'Islamic stories', 'Movie facts', 'Cricket', 'Travel places', 'Village life', 'Kids stories', 'Abandoned places', 'Famous personalities', 'Space missions', 'Earth facts', 'Ocean mysteries', 'World records', 'Luxury life', 'Survival tips']
  .filter(c => SUBJECTS.includes(c));

function dims(size, quality) {
  const short = { '720': 720, '1080': 1080, '2K': 1440, '4K': 2160 }[quality] || 1080;
  if (size === '16:9') return [Math.round(short * 16 / 9), short];
  if (size === '1:1') return [short, short];
  return [short, Math.round(short * 16 / 9)];
}

function FacelessInner() {
  const params = useSearchParams();
  const automation = params.get('mode') === 'automation';
  const hasKey = useGeminiGate();
  const [toast, showToast] = useToast();
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [mode, setMode] = useState('short');
  const [source, setSource] = useState('Categories');
  const [subject, setSubject] = useState('Amazing facts');
  const [custom, setCustom] = useState('');
  const [myScript, setMyScript] = useState('');
  const [ideas, setIdeas] = useState('');
  const [length, setLength] = useState('30');
  const [language, setLanguage] = useState('Urdu');
  const [voice, setVoice] = useState('Zephyr');
  const [pictures, setPictures] = useState('Flow prompts');
  const [size, setSize] = useState('9:16');
  const [style, setStyle] = useState('Auto');
  const [subStyle, setSubStyle] = useState('Pill');
  const [subLang, setSubLang] = useState('Urdu');
  const [music, setMusic] = useState('none');
  const [sfx, setSfx] = useState(true);
  const [progressBar, setProgressBar] = useState(true);
  const [quality, setQuality] = useState('1080');
  const [fps, setFps] = useState('30');
  const [sync, setSync] = useState('exact');
  const [design, setDesign] = useState('black-yellow');
  const [script, setScript] = useState('');
  const [title, setTitle] = useState('Your hook line');
  const [lines, setLines] = useState('Scene one goes here\nScene two goes here\nFollow for more');
  const [busy, setBusy] = useState('');
  const [recording, setRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [error, setError] = useState('');
  // Long documentary
  const [longCat, setLongCat] = useState(LONG_CATS[0]);
  const [longIdea, setLongIdea] = useState('');
  const [longLang, setLongLang] = useState('Urdu');
  const [longMins, setLongMins] = useState('12');
  const [longShape, setLongShape] = useState('16:9');
  const [longVoice, setLongVoice] = useState('Charon');
  const [longTopics, setLongTopics] = useState('');
  const [longTopic, setLongTopic] = useState('');
  const [outline, setOutline] = useState('');

  const [W, H] = dims(size, quality);
  const topic = custom.trim() || subject;

  function draw(progress) {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, u = w / 1080;
    const [bg, fg, accent] = PALETTES[style] || PALETTES.Auto;
    const des = designById(design);
    let brand = { name: 'PostAlpha', color: accent };
    try { brand = { ...brand, ...JSON.parse(localStorage.getItem('postalpha-branding') || '{}') }; } catch {}
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg); grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 18 * u);
    ctx.textAlign = 'center';
    const all = [title, ...lines.split('\n').filter(Boolean)];
    const per = 1 / all.length;
    const idx = Math.min(all.length - 1, Math.floor(progress / per));
    const wrap = (text, max) => {
      const out = []; let line = '';
      for (const word of text.split(' ')) {
        if ((line + ' ' + word).trim().length > max) { out.push(line.trim()); line = word; } else line += ' ' + word;
      }
      if (line.trim()) out.push(line.trim());
      return out;
    };
    const wrapped = wrap(all[idx], 16);
    const fontPx = (idx === 0 ? 92 : 76) * u;
    ctx.font = `800 ${fontPx}px Inter, Arial, sans-serif`;
    const barH = wrapped.length * fontPx * 1.25 + 60 * u;
    const barY = h / 2 - barH / 2;
    if (des.bar !== 'transparent') { ctx.fillStyle = des.bar; ctx.fillRect(40 * u, barY, w - 80 * u, barH); }
    ctx.fillStyle = idx === 0 ? des.accent : des.text;
    if (idx === 0 && des.id === 'white-red') ctx.fillStyle = des.text;
    wrapped.forEach((l, i) => ctx.fillText(l, w / 2, barY + 70 * u + i * fontPx * 1.25));
    if (subStyle !== 'Off') {
      const sub = all[idx];
      ctx.font = `${subStyle === 'Bold pop' ? '800' : '600'} ${44 * u}px Inter, Arial, sans-serif`;
      const tw = Math.min(w - 120 * u, ctx.measureText(sub).width + 56 * u);
      if (subStyle === 'Pill') { ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.beginPath(); ctx.roundRect((w - tw) / 2, h - 300 * u, tw, 84 * u, 42 * u); ctx.fill(); }
      ctx.fillStyle = subStyle === 'Bold pop' ? accent : '#ffffff';
      ctx.fillText(sub.length > 42 ? sub.slice(0, 42) + '…' : sub, w / 2, h - 244 * u);
    }
    ctx.fillStyle = brand.color || accent; ctx.fillRect(0, h - 110 * u, w, 110 * u);
    ctx.fillStyle = '#ffffff'; ctx.font = `700 ${40 * u}px Inter, Arial, sans-serif`;
    ctx.fillText(brand.name || 'PostAlpha', w / 2, h - 44 * u);
    if (progressBar) { ctx.fillStyle = accent; ctx.fillRect(60 * u, h - 150 * u, (w - 120 * u) * progress, 10 * u); }
    if (sfx) { ctx.fillStyle = fg; ctx.globalAlpha = 0.7; ctx.font = `600 ${30 * u}px Inter, Arial`; ctx.fillText(`Scene ${idx + 1} / ${all.length}`, w / 2, 80 * u); ctx.globalAlpha = 1; }
  }
  useEffect(() => { if (script) draw(0.12); }, [script, title, lines, style, design, subStyle, progressBar, sfx, size, quality]);

  async function ai(tool, topicText, lang) {
    const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool, topic: topicText, language: lang }) });
    return d.text;
  }
  async function loadIdeas(kind) {
    setBusy(kind); setError('');
    try {
      const text = kind === 'trending'
        ? await ai('trendranked', topic, language)
        : await ai('topics5', topic, language);
      setIdeas(text);
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  function applyScript(text) {
    setScript(text);
    const spoken = text.split('\n').map(x => x.trim()).filter(x => x && !/^visual:/i.test(x))
      .map(x => x.replace(/^(hook:|scene \d+:?|cta:?)/i, '').trim()).filter(x => x.length > 3 && x.length < 140).slice(0, 8);
    if (spoken.length) { setTitle(spoken[0]); setLines(spoken.slice(1).join('\n') || spoken[0]); }
  }
  async function writeScript() {
    if (source === 'My script') {
      if (!myScript.trim()) { setError('Paste your script first.'); return; }
      applyScript(myScript); showToast('Your script is on the canvas. Preview, listen, then record.'); return;
    }
    setBusy('script'); setError('');
    try {
      const brief = `${topic}. Target length about ${length} seconds. Subtitle language: ${subLang}. Pictures: ${pictures}. Music mood: ${music}.`;
      applyScript(await ai('faceless', brief, language));
      showToast('Script ready. Preview, listen, then record.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  function play() {
    cancelAnimationFrame(animRef.current);
    const start = performance.now(); const dur = Number(length) * 1000;
    const tick = t => { const p = Math.min(1, (t - start) / dur); draw(p); if (p < 1) animRef.current = requestAnimationFrame(tick); };
    animRef.current = requestAnimationFrame(tick);
  }
  function record() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setError(''); setDownloadUrl('');
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') { setError('This browser cannot record canvas video. Try Chrome.'); return; }
    const mp4 = MediaRecorder.isTypeSupported('video/mp4');
    const mime = mp4 ? 'video/mp4' : 'video/webm';
    const rec = new MediaRecorder(canvas.captureStream(Number(fps)), { mimeType: mime, videoBitsPerSecond: 12000000 });
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => { setDownloadUrl(URL.createObjectURL(new Blob(chunks, { type: mime }))); setRecording(false); showToast(`Video ready (${mp4 ? 'MP4' : 'WebM'}).`); };
    setRecording(true); rec.start(); play();
    setTimeout(() => rec.stop(), Number(length) * 1000 + 300);
  }
  async function showLongTopics() {
    setBusy('longTopics'); setError('');
    try { setLongTopics(await ai('topics5', `${longIdea.trim() || longCat} — long documentary ${longMins} minutes`, longLang)); }
    catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  async function makeOutline() {
    setBusy('outline'); setError('');
    try {
      const brief = `LONG DOCUMENTARY ${longMins} minutes, shape ${longShape}, voice ${longVoice}. Topic: ${longTopic || longIdea.trim() || longCat}. Write a chapter outline: chapters with minute ranges, each chapter's spoken summary, visual direction and hook. End with title ideas and description.`;
      setOutline(await ai('faceless', brief, longLang));
      showToast('Chapter outline ready.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy('');
  }
  const visuals = script.split('\n').filter(x => /^visual:/i.test(x.trim()));
  const ideaLines = ideas.split('\n').map(x => x.trim()).filter(x => x.length > 8).slice(0, 10);
  const longTopicLines = longTopics.split('\n').map(x => x.trim()).filter(x => /^\d/.test(x)).slice(0, 5);

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>{automation ? 'Video automation' : 'Faceless Studio'}</h1>
        <p>Faceless videos without showing your face — a short 20–60 second video, or a long documentary plan.</p></div>
        {automation && <Link href="/app/automations" className="btn ghost"><Icon name="Bot" size={17} /> Open Auto post</Link>}
      </div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error}</div>}
      <div className="tabs" style={{ marginBottom: 18 }}>
        <button type="button" className={`tab ${mode === 'short' ? 'active' : ''}`} onClick={() => setMode('short')}>Short video 20–60s</button>
        <button type="button" className={`tab ${mode === 'long' ? 'active' : ''}`} onClick={() => setMode('long')}>Long documentary 8–20 min</button>
      </div>

      {mode === 'short' ? (
        <div className="two-col">
          <div className="grid" style={{ gap: 16 }}>
            <section className="card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Where does the idea come from?</h2>
              <div className="tabs" style={{ marginBottom: 14 }}>
                {['AI ideas', 'Trending', 'Categories', 'My script'].map(s => (
                  <button key={s} type="button" className={`tab ${source === s ? 'active' : ''}`} onClick={() => setSource(s)}>{s}</button>
                ))}
              </div>
              {source === 'Categories' && <SubjectPicker value={subject} onChange={setSubject} />}
              {source === 'My script' && (
                <div className="field"><label>Your script (one scene per line)</label>
                  <textarea value={myScript} onChange={e => setMyScript(e.target.value)} style={{ minHeight: 130 }} placeholder={'Hook line\nScene one…\nScene two…\nFollow for more'} /></div>
              )}
              {(source === 'AI ideas' || source === 'Trending') && (
                <>
                  <SubjectPicker value={subject} onChange={setSubject} />
                  <button type="button" className="btn ghost" disabled={hasKey === false || !!busy}
                    onClick={() => loadIdeas(source === 'Trending' ? 'trending' : 'ideas')}>
                    {busy ? <span className="spinner" /> : <Icon name="Sparkles" size={16} />} {source === 'Trending' ? 'Show trending topics' : 'Show 5 AI ideas'}
                  </button>
                  {source === 'Trending' && <p className="muted small" style={{ marginTop: 8 }}>AI estimates from patterns, not live search data.</p>}
                  {ideaLines.length > 0 && (
                    <div className="chip-row" style={{ marginTop: 12 }}>
                      {ideaLines.map((line, i) => (
                        <button key={i} type="button" className="chip sm" onClick={() => setCustom(line.replace(/^\d+[.)]\s*/, '').slice(0, 90))}>{line.slice(0, 70)}</button>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div className="field" style={{ marginTop: 12 }}><label>Your own topic (overrides the subject)</label>
                <input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Type any idea…" /></div>
              <div className="grid c2">
                <div className="field"><label>Length</label>
                  <ChipSelect options={[{ id: '20', name: '20s' }, { id: '30', name: '30s' }, { id: '60', name: '60s' }]} value={length} onChange={setLength} small /></div>
                <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_10} />
              </div>
              <VoicePicker value={voice} onChange={setVoice} language={language} />
            </section>

            <section className="card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Look and sound</h2>
              <div className="field"><label>Pictures</label>
                <ChipSelect options={['Flow prompts', 'Real photos']} value={pictures} onChange={setPictures} small />
                <p className="muted small" style={{ marginTop: 6 }}>
                  {pictures === 'Flow prompts'
                    ? 'The script includes a visual prompt per scene to paste into Flow or any image tool. The on-device video uses gradient scenes.'
                    : 'PostAlpha cannot fetch stock photos inside the browser video, so scenes are gradients and the script lists what photo to use per scene.'}
                </p></div>
              <div className="grid c2">
                <div className="field"><label>Size</label><ChipSelect options={['9:16', '16:9', '1:1']} value={size} onChange={setSize} small /></div>
                <div className="field"><label>Style</label><ChipSelect options={FACELESS_STYLES} value={style} onChange={setStyle} small /></div>
                <div className="field"><label>Subtitles</label><ChipSelect options={['Pill', 'Bold pop', 'Clean', 'Off']} value={subStyle} onChange={setSubStyle} small /></div>
                <LangSelect value={subLang} onChange={setSubLang} options={LANGUAGES_10} label="Subtitle language" />
                <div className="field"><label>Music</label>
                  <select value={music} onChange={e => setMusic(e.target.value)}>
                    <option value="none">No music</option><option value="dramatic">Dramatic</option>
                    <option value="calm">Calm</option><option value="upbeat">Upbeat</option>
                  </select>
                  <p className="muted small" style={{ marginTop: 6 }}>Music mood goes into the script brief; add the track in your editor or the app you post to — the browser recording has no music track.</p></div>
                <div className="field"><label>Quality</label><ChipSelect options={['720', '1080', '2K', '4K']} value={quality} onChange={setQuality} small /></div>
                <div className="field"><label>Frame rate</label><ChipSelect options={[{ id: '30', name: '30 fps' }, { id: '60', name: '60 fps' }]} value={fps} onChange={setFps} small /></div>
                <div className="field"><label>Word sync</label>
                  <ChipSelect options={[{ id: 'exact', name: 'Exact word sync' }, { id: 'quick', name: 'Quick' }]} value={sync} onChange={setSync} small /></div>
              </div>
              <Toggle label="Sound effects markers" hint="Scene counter burned into the video; add whoosh sounds in your editor." checked={sfx} onChange={setSfx} />
              <Toggle label="Progress bar" checked={progressBar} onChange={setProgressBar} />
              <TextDesignPicker value={design} onChange={setDesign} />
              <p className="muted small">Export records the canvas at {W}×{H}, {fps} fps where your browser allows it. {sync === 'exact' ? 'Exact sync spreads scenes evenly across the chosen length.' : 'Quick mode uses the same even scene timing with fewer checks.'} Higher quality means a bigger file and slower phones may drop frames.</p>
              <button type="button" className="btn accent" onClick={writeScript}
                disabled={busy === 'script' || (source !== 'My script' && hasKey === false)}>
                {busy === 'script' ? <span className="spinner" /> : <Icon name="Sparkles" size={16} />}
                {busy === 'script' ? 'Writing your script…' : 'Write my script'}
              </button>
            </section>

            {script && (
              <section className="card">
                <h2 style={{ fontSize: 18, marginBottom: 12 }}>3. Scenes and record</h2>
                <div className="result-box" style={{ maxHeight: 260, marginBottom: 14 }}>{script}</div>
                {visuals.length > 0 && (
                  <div style={{ marginBottom: 14 }}>
                    <b className="small">Visual prompts ({pictures})</b>
                    {visuals.map((line, i) => <p key={i} className="muted small" style={{ margin: '4px 0' }}>{line}</p>)}
                    <button type="button" className="btn ghost small" onClick={() => downloadText('visual-prompts.txt', visuals.join('\n'))}>
                      <Icon name="Download" size={14} /> Download visual prompts
                    </button>
                  </div>
                )}
                <div className="field"><label>Hook line (first screen)</label><input value={title} onChange={e => setTitle(e.target.value)} /></div>
                <div className="field"><label>Scene lines (one screen per line)</label>
                  <textarea value={lines} onChange={e => setLines(e.target.value)} style={{ minHeight: 120 }} /></div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn ghost" onClick={play}><Icon name="Play" size={16} /> Preview</button>
                  <button type="button" className="btn ghost" onClick={() => speak([title, ...lines.split('\n')].join('. '), { voiceName: voice, language })}>
                    <Icon name="Mic" size={16} /> Voice preview
                  </button>
                  <button type="button" className="btn accent" onClick={record} disabled={recording}>
                    <Icon name="Video" size={16} /> {recording ? `Recording ${length}s…` : 'Record video'}
                  </button>
                  {downloadUrl && <a href={downloadUrl} download="postalpha-faceless" className="btn"><Icon name="Download" size={16} /> Download video</a>}
                </div>
                <p className="muted small" style={{ marginTop: 12 }}>Made in your browser with your brand bar. MP4 where Chrome supports it, otherwise WebM. Voice preview uses your device voice and is not inside the recording.</p>
              </section>
            )}
          </div>
          <PreviewPanel title="Preview" empty="Your video shows up here" tall>
            {script ? (
              <div style={{ display: 'grid', placeItems: 'center', gap: 12 }}>
                <canvas ref={canvasRef} width={W} height={H} className="preview" style={size === '16:9' ? { maxWidth: '100%', aspectRatio: '16/9' } : size === '1:1' ? { aspectRatio: '1/1' } : {}} />
                <div style={{ width: '100%' }}>
                  <b className="small">Scenes</b>
                  {[title, ...lines.split('\n').filter(Boolean)].map((line, i) => (
                    <p key={i} className="muted small" style={{ margin: '4px 0' }}>{i + 1}. {line}</p>
                  ))}
                </div>
              </div>
            ) : null}
          </PreviewPanel>
        </div>
      ) : (
        <div className="two-col">
          <div className="grid" style={{ gap: 16 }}>
            <section className="card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Pick a category</h2>
              <div className="grid c2">
                {LONG_CATS.map(c => (
                  <button key={c} type="button" className={`cat-card ${longCat === c ? 'active' : ''}`} onClick={() => setLongCat(c)}>{c}</button>
                ))}
              </div>
              <div className="field" style={{ marginTop: 14 }}><label>Or your own idea</label>
                <input value={longIdea} onChange={e => setLongIdea(e.target.value)} placeholder="e.g. The last lighthouse keeper of Karachi" /></div>
              <div className="grid c2">
                <LangSelect value={longLang} onChange={setLongLang} options={LANGUAGES_10} />
                <div className="field"><label>Length</label>
                  <ChipSelect options={[{ id: '8', name: '8 min' }, { id: '12', name: '12 min' }, { id: '15', name: '15 min' }, { id: '20', name: '20 min' }]} value={longMins} onChange={setLongMins} small /></div>
                <div className="field"><label>Shape</label><ChipSelect options={['16:9', '9:16']} value={longShape} onChange={setLongShape} small /></div>
              </div>
              <VoicePicker value={longVoice} onChange={setLongVoice} language={longLang} />
              <button type="button" className="btn accent" onClick={showLongTopics} disabled={hasKey === false || busy === 'longTopics'}>
                {busy === 'longTopics' ? <span className="spinner" /> : <Icon name="Sparkles" size={16} />} Show 5 topics
              </button>
            </section>
            {longTopics && (
              <section className="card">
                <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Pick a topic</h2>
                <div className="result-box" style={{ maxHeight: 240, marginBottom: 12 }}>{longTopics}</div>
                {longTopicLines.length > 0 && (
                  <div className="chip-row" style={{ marginBottom: 12 }}>
                    {longTopicLines.map((line, i) => (
                      <button key={i} type="button" className={`chip sm ${longTopic === line ? 'active' : ''}`} onClick={() => setLongTopic(line)}>{line.slice(0, 70)}</button>
                    ))}
                  </div>
                )}
                <div className="field"><label>Chosen topic (edit freely)</label>
                  <input value={longTopic} onChange={e => setLongTopic(e.target.value)} placeholder="Pick one above or write your own" /></div>
                <button type="button" className="btn accent" onClick={makeOutline} disabled={hasKey === false || busy === 'outline'}>
                  {busy === 'outline' ? <span className="spinner" /> : <Icon name="ListTree" size={16} />} Make chapter outline
                </button>
              </section>
            )}
          </div>
          <PreviewPanel title="Documentary plan" empty="Your 5 topics and chapter outline show up here" tall>
            {outline ? (
              <div>
                <div className="result-box" style={{ maxHeight: 520 }}>{outline}</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
                  <button type="button" className="btn ghost small" onClick={() => downloadText('documentary-outline.txt', outline)}>
                    <Icon name="Download" size={14} /> Download outline
                  </button>
                  <button type="button" className="btn ghost small" onClick={() => { navigator.clipboard.writeText(outline); showToast('Outline copied.'); }}>
                    <Icon name="Copy" size={14} /> Copy
                  </button>
                </div>
                <p className="muted small" style={{ marginTop: 10 }}>Honest limit: an 8–20 minute video cannot be rendered in the browser here. You get the full chapter plan, visuals and voice direction to produce it in your editor or Flow.</p>
              </div>
            ) : longTopics ? <div className="result-box" style={{ maxHeight: 420 }}>{longTopics}</div> : null}
          </PreviewPanel>
        </div>
      )}
      <ToolFooter name="Faceless Studio"
        steps={[['Pick an idea', 'AI ideas, trending estimates, 100+ subjects, or paste your own script.'], ['Choose the look', 'Style, text design, subtitles, size and quality — preview before you record.'], ['Record on device', 'The video is recorded in your browser with your brand bar. Nothing is uploaded.']]}
        faqs={[['Is the voice inside the video?', 'No — voice preview plays on your device so you can hear timing. Record your own voice or add TTS in your editor.'], ['Why gradient scenes?', 'Real photos and Flow clips cannot be generated inside the browser recording, so each scene comes with a visual prompt to make the real picture.'], ['Can it render a 15 minute documentary?', 'No. Long mode gives topics and a chapter outline with visuals and timing to produce it properly.']]} />
    </>
  );
}
export default function Faceless() {
  return <Suspense fallback={<div className="skeleton" />}><FacelessInner /></Suspense>;
}
