'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Icon, useToast } from '@/components/ui';
import { ChipSelect, Toggle, TextDesignPicker, designById, VoicePicker, speak, PreviewPanel, ToolFooter, lsGet, lsSet } from '@/components/toolkit';

function ShortsInner() {
  const params = useSearchParams();
  const bee = params.get('mode') === 'bee';
  const [toast, showToast] = useToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [beeMode, setBeeMode] = useState('grow');
  const [src, setSrc] = useState('');
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(0);
  const [count, setCount] = useState('3');
  const [length, setLength] = useState('30');
  const [pick, setPick] = useState('smart');
  const [starts, setStarts] = useState(['0', '60', '120', '180', '240']);
  const [voiceMode, setVoiceMode] = useState('original');
  const [voice, setVoice] = useState('Kore');
  const [ttsScript, setTtsScript] = useState('');
  const [subtitles, setSubtitles] = useState(true);
  const [cutPauses, setCutPauses] = useState(false);
  const [design, setDesign] = useState('black-yellow');
  const [music, setMusic] = useState('none');
  const [fill, setFill] = useState('fill');
  const [pageName, setPageName] = useState('');
  const [website, setWebsite] = useState('');
  const [handle, setHandle] = useState('');
  const [hook, setHook] = useState('Watch till the end');
  const [busyIdx, setBusyIdx] = useState(-1);
  const [makingAll, setMakingAll] = useState(false);
  const [downloads, setDownloads] = useState({});
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => { setHistory(lsGet('pa-shorts-history', [])); }, []);
  const effCount = bee && beeMode === 'earn' ? 2 : Number(count);
  const effLength = bee && beeMode === 'earn' ? Math.max(65, Number(length)) : Number(length);

  function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setSrc(URL.createObjectURL(f)); setName(f.name); setDownloads({});
  }
  function segmentStart(i) {
    if (pick === 'mine') return Math.max(0, Number(starts[i]) || 0);
    if (!duration) return i * effLength;
    const span = Math.max(0, duration - effLength);
    return effCount === 1 ? 0 : Math.round((span / (effCount - 1)) * i);
  }

  async function recordClip(i) {
    const video = videoRef.current, canvas = canvasRef.current;
    if (!video || !canvas) return;
    const start = segmentStart(i);
    const end = Math.min(duration || start + effLength, start + effLength);
    if (end - start < 2) { setError(`Clip ${i + 1} needs at least 2 seconds — the video may be shorter than the chosen start.`); return; }
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') { setError('This browser cannot record video. Try Chrome.'); return; }
    setError(''); setBusyIdx(i);
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const des = designById(design);
    const mp4 = MediaRecorder.isTypeSupported('video/mp4');
    const mime = mp4 ? 'video/mp4' : 'video/webm';
    let stream = canvas.captureStream(30);
    if (voiceMode === 'original') {
      try {
        const vs = video.captureStream ? video.captureStream() : null;
        const audio = vs?.getAudioTracks?.()[0];
        if (audio) stream = new MediaStream([...stream.getVideoTracks(), audio]);
      } catch {}
    }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 });
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(res => { rec.onstop = res; });
    video.muted = voiceMode === 'ai';
    video.currentTime = start;
    await new Promise(res => { video.onseeked = res; setTimeout(res, 800); });
    rec.start();
    await video.play().catch(() => {});
    if (voiceMode === 'ai' && ttsScript.trim()) speak(ttsScript, { voiceName: voice, language: 'Urdu' });
    const draw = () => {
      const vw = video.videoWidth || 16, vh = video.videoHeight || 9;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      if (fill === 'blur') {
        const cover = Math.max(W / vw, H / vh);
        try { ctx.filter = 'blur(40px) brightness(.6)'; } catch {}
        ctx.drawImage(video, (W - vw * cover) / 2, (H - vh * cover) / 2, vw * cover, vh * cover);
        try { ctx.filter = 'none'; } catch {}
        const fit = Math.min(W / vw, H / vh);
        ctx.drawImage(video, (W - vw * fit) / 2, (H - vh * fit) / 2, vw * fit, vh * fit);
      } else {
        const scale = Math.max(W / vw, H / vh);
        ctx.drawImage(video, (W - vw * scale) / 2, (H - vh * scale) / 2, vw * scale, vh * scale);
      }
      ctx.textAlign = 'center';
      if (subtitles && hook) {
        const words = hook.split(' '); const lines = []; let line = '';
        for (const w of words) { if ((line + ' ' + w).trim().length > 18) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
        if (line.trim()) lines.push(line.trim());
        const barH = lines.slice(0, 2).length * 84 + 50;
        if (des.bar !== 'transparent') { ctx.fillStyle = des.bar; ctx.fillRect(40, 120, W - 80, barH); }
        ctx.fillStyle = des.id === 'white-red' ? des.text : des.accent;
        ctx.font = '800 64px Inter, Arial, sans-serif';
        lines.slice(0, 2).forEach((l, j) => ctx.fillText(l, W / 2, 200 + j * 84));
      }
      if (pageName || handle || website) {
        ctx.fillStyle = des.bar === 'transparent' ? 'rgba(0,0,0,.6)' : des.bar;
        ctx.fillRect(0, H - 130, W, 130);
        ctx.fillStyle = des.text; ctx.font = '700 44px Inter, Arial, sans-serif';
        ctx.fillText(pageName || handle, W / 2, H - 72);
        ctx.font = '500 36px Inter, Arial, sans-serif';
        ctx.fillText([handle && pageName ? handle : '', website].filter(Boolean).join('  ·  '), W / 2, H - 26);
      }
      if (video.currentTime < end && !video.ended) requestAnimationFrame(draw);
    };
    draw();
    await new Promise(res => setTimeout(res, (end - start) * 1000));
    video.pause(); rec.stop(); await done;
    if (voiceMode === 'ai') speechSynthesis?.cancel();
    const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
    setDownloads(d => ({ ...d, [i]: { url, ext: mp4 ? 'mp4' : 'webm' } }));
    setBusyIdx(-1);
    const entry = { name: `${name || 'Video'} — clip ${i + 1}`, date: new Date().toISOString(), start, length: Math.round(end - start) };
    setHistory(prev => { const list = [entry, ...prev].slice(0, 18); lsSet('pa-shorts-history', list); return list; });
    showToast(`Clip ${i + 1} ready (${mp4 ? 'MP4' : 'WebM'}).`);
  }
  async function makeAll() {
    setMakingAll(true);
    for (let i = 0; i < effCount; i++) await recordClip(i);
    setMakingAll(false);
  }

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>{bee ? 'Bee TikTok' : 'Shorts Maker'}</h1>
      <p>Cut a long video into vertical shorts on your device. The video stays on your device — nothing is uploaded.</p></div></div>
      {error && <div className="form-error">{error}</div>}

      {bee && (
        <div className="grid c2" style={{ marginBottom: 16 }}>
          <button type="button" className={`plan-card ${beeMode === 'grow' ? 'active' : ''}`} onClick={() => { setBeeMode('grow'); if (Number(length) > 30) setLength('30'); }}>
            <b>Grow</b>
            <p className="muted small" style={{ marginTop: 6 }}>Up to 5 shorts of 10, 20 or 30 seconds to grow the account fast.</p>
          </button>
          <button type="button" className={`plan-card ${beeMode === 'earn' ? 'active' : ''}`} onClick={() => { setBeeMode('earn'); if (Number(length) < 65) setLength('65'); }}>
            <b>Earn</b>
            <p className="muted small" style={{ marginTop: 6 }}>2 shorts over 1 minute each — the length TikTok Creator Rewards usually needs. Eligibility is TikTok&apos;s decision, not guaranteed here.</p>
          </button>
        </div>
      )}

      <div className="two-col">
        <div className="grid" style={{ gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Your long video</h2>
            <div className="field"><label>Video file (stays on your device)</label>
              <input type="file" accept="video/*" onChange={onFile} />
              {name && <p className="small muted" style={{ marginTop: 8 }}>{name}{duration ? ` · ${Math.round(duration)} seconds` : ''}</p>}
            </div>
            {src && <video ref={videoRef} src={src} controls playsInline onLoadedMetadata={e => setDuration(e.target.duration || 0)} style={{ width: '100%', borderRadius: 12, background: '#000' }} />}
            <div className="grid c2" style={{ marginTop: 14 }}>
              <div className="field"><label>How many shorts</label>
                <ChipSelect options={['1', '2', '3', '4', '5']} value={bee && beeMode === 'earn' ? '2' : count} onChange={setCount} small /></div>
              <div className="field"><label>Length each</label>
                {bee && beeMode === 'earn'
                  ? <ChipSelect options={[{ id: '65', name: '65s' }, { id: '75', name: '75s' }, { id: '90', name: '90s' }]} value={length} onChange={setLength} small />
                  : <ChipSelect options={[{ id: '10', name: '10s' }, { id: '20', name: '20s' }, { id: '30', name: '30s' }]} value={length} onChange={setLength} small />}
              </div>
            </div>
            <div className="field"><label>Which parts?</label>
              <ChipSelect options={[{ id: 'smart', name: 'AI best parts' }, { id: 'mine', name: 'I pick the parts' }]} value={pick} onChange={setPick} small />
              <p className="muted small" style={{ marginTop: 6 }}>
                {pick === 'smart'
                  ? 'Honest note: "AI best parts" here is smart spacing — clips are spread evenly across the video, not analysed for viral moments. Preview each start below.'
                  : 'Type the start second for each clip.'}
              </p>
            </div>
            {Array.from({ length: effCount }).map((_, i) => (
              <div key={i} className="grid c2" style={{ alignItems: 'end' }}>
                {pick === 'mine' ? (
                  <div className="field"><label>Clip {i + 1} start (sec)</label>
                    <input type="number" min="0" value={starts[i]} onChange={e => setStarts(s => s.map((x, j) => j === i ? e.target.value : x))} /></div>
                ) : (
                  <p className="small muted" style={{ marginBottom: 16 }}>Clip {i + 1}: starts at {segmentStart(i)}s, runs {effLength}s</p>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                  <button type="button" className="btn ghost small" disabled={!src || busyIdx >= 0} onClick={() => recordClip(i)}>
                    <Icon name="Scissors" size={14} /> {busyIdx === i ? 'Recording…' : `Make clip ${i + 1}`}
                  </button>
                  {downloads[i] && <a className="btn small" href={downloads[i].url} download={`postalpha-short-${i + 1}.${downloads[i].ext}`}><Icon name="Download" size={14} /> Download {i + 1}</a>}
                </div>
              </div>
            ))}
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Voice, text and frame</h2>
            <div className="field"><label>Sound</label>
              <ChipSelect options={[{ id: 'original', name: 'Original sound' }, { id: 'ai', name: 'AI voice over' }]} value={voiceMode} onChange={setVoiceMode} small /></div>
            {voiceMode === 'ai' && (
              <>
                <VoicePicker value={voice} onChange={setVoice} language="Urdu" />
                <div className="field"><label>Voice script</label>
                  <textarea value={ttsScript} onChange={e => setTtsScript(e.target.value)} style={{ minHeight: 80 }} placeholder="What the AI voice should say over the clip" />
                  <p className="muted small" style={{ marginTop: 6 }}>The voice plays on your device while recording so you can time it; it is not embedded in the file. Original sound is muted in the export.</p></div>
              </>
            )}
            <Toggle label="Subtitles / hook text on top" checked={subtitles} onChange={setSubtitles} />
            {subtitles && <div className="field"><label>Hook text</label><input value={hook} onChange={e => setHook(e.target.value)} /></div>}
            <Toggle label="Cut pauses" hint="Honest limit: pause detection is not available in the browser, so this only marks the clip in history — pauses are not removed." checked={cutPauses} onChange={setCutPauses} />
            <TextDesignPicker value={design} onChange={setDesign} />
            <div className="grid c2">
              <div className="field"><label>Music</label>
                <select value={music} onChange={e => setMusic(e.target.value)}>
                  <option value="none">No music</option><option value="dramatic">Dramatic</option>
                  <option value="calm">Calm</option><option value="upbeat">Upbeat</option>
                </select>
                <p className="muted small" style={{ marginTop: 6 }}>Add the track in TikTok/YouTube when posting — the export keeps original sound only.</p></div>
              <div className="field"><label>Frame</label>
                <ChipSelect options={[{ id: 'fill', name: 'Fill screen' }, { id: 'blur', name: 'Blurred sides' }]} value={fill} onChange={setFill} small /></div>
              <div className="field"><label>Name at bottom</label><input value={pageName} onChange={e => setPageName(e.target.value)} placeholder="My Page" /></div>
              <div className="field"><label>Handle</label><input value={handle} onChange={e => setHandle(e.target.value)} placeholder="@mypage" /></div>
              <div className="field"><label>Website</label><input value={website} onChange={e => setWebsite(e.target.value)} placeholder="mypage.com" /></div>
            </div>
            <button type="button" className="btn accent" disabled={!src || makingAll || busyIdx >= 0} onClick={makeAll}>
              <Icon name="Scissors" size={16} /> {makingAll ? 'Making your shorts…' : `Make ${effCount} short${effCount > 1 ? 's' : ''}`}
            </button>
            <p className="muted small" style={{ marginTop: 12 }}>Recording plays each clip in real time at 1080×1920, so {effCount} × {effLength}s takes about {effCount * effLength} seconds. MP4 where Chrome supports it, otherwise WebM.</p>
            {bee && <p className="muted small">Done? Post now or schedule from the <Link href="/app/composer" style={{ fontWeight: 700, textDecoration: 'underline' }}>composer</Link>.</p>}
          </section>

          {history.length > 0 && (
            <section className="card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>Recent shorts (last 18)</h2>
              {history.map((h, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
                  <span>{h.name}</span>
                  <span className="muted small">from {h.start}s · {h.length}s · {new Date(h.date).toLocaleDateString('en-GB')}</span>
                </div>
              ))}
            </section>
          )}
        </div>
        <PreviewPanel title="Preview" empty="Your short shows up here while it records" tall>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            <canvas ref={canvasRef} width={1080} height={1920} className="preview" />
          </div>
        </PreviewPanel>
      </div>
      <ToolFooter name={bee ? 'Bee TikTok' : 'Shorts Maker'}
        steps={[['Upload a long video', 'It stays on your device — nothing is uploaded anywhere.'], ['Pick the parts', 'Smart spacing across the video, or type your own start times.'], ['Make and download', 'Each short records in real time with your design bar, name and handle.']]}
        faqs={[['Does AI really find the best parts?', 'Not yet — smart spacing spreads clips evenly. Use "I pick" for exact moments.'], ['Grow or Earn on Bee?', 'Grow makes short clips to gain followers; Earn makes 2 clips over a minute, the usual Creator Rewards length.'], ['Why does making take so long?', 'The browser records while the clip plays, so export time equals clip length.']]} />
    </>
  );
}
export default function ShortsMaker() {
  return <Suspense fallback={<div className="skeleton" />}><ShortsInner /></Suspense>;
}
