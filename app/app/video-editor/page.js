'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon, useToast } from '@/components/ui';
import { ChipSelect, Toggle, PreviewPanel, ToolFooter } from '@/components/toolkit';
import { TRANSITIONS } from '@/lib/options';

const STICKERS = [
  { label: 'NEW', icon: 'Sparkles' }, { label: 'WOW', icon: 'Star' },
  { label: 'PART 1', icon: 'Hash' }, { label: 'FOLLOW', icon: 'UserPlus' },
  { label: 'SALE', icon: 'Tag' }, { label: 'WATCH TILL END', icon: 'Eye' },
];
const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };

export default function VideoEditor() {
  const [toast, showToast] = useToast();
  const canvasRef = useRef(null);
  const mediaRef = useRef(null);
  const voiceRef = useRef(null);
  const startRef = useRef(0);
  const [project, setProject] = useState('My video');
  const [aspect, setAspect] = useState('9:16');
  const [tab, setTab] = useState('Media');
  const [clips, setClips] = useState([]);
  const [active, setActive] = useState(0);
  const [text, setText] = useState('Your text here');
  const [textPos, setTextPos] = useState('top');
  const [textSize, setTextSize] = useState(72);
  const [sticker, setSticker] = useState('');
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceName, setVoiceName] = useState('');
  const [music, setMusic] = useState('none');
  const [autoDuck, setAutoDuck] = useState(true);
  const [subMode, setSubMode] = useState('word');
  const [subText, setSubText] = useState('');
  const [subPos, setSubPos] = useState(78);
  const [subSize, setSubSize] = useState(52);
  const [highlight, setHighlight] = useState(70);
  const [busy, setBusy] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [error, setError] = useState('');

  const clip = clips[active];
  const [W, H] = SIZES[aspect];

  function brand() {
    try { return { name: 'PostAlpha', color: '#059669', textColor: '#ffffff', ...JSON.parse(localStorage.getItem('postalpha-branding') || '{}') }; }
    catch { return { name: 'PostAlpha', color: '#059669', textColor: '#ffffff' }; }
  }
  function wrapLines(ctx, value, maxChars) {
    const out = []; let line = '';
    for (const w of value.split(' ')) {
      if ((line + ' ' + w).trim().length > maxChars) { out.push(line.trim()); line = w; } else line += ' ' + w;
    }
    if (line.trim()) out.push(line.trim());
    return out;
  }
  function draw(elapsed = 0) {
    const canvas = canvasRef.current, media = mediaRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height, u = w / 1080;
    ctx.fillStyle = '#0b0f0e'; ctx.fillRect(0, 0, w, h);
    if (media && (media.videoWidth || media.naturalWidth)) {
      const mw = media.videoWidth || media.naturalWidth, mh = media.videoHeight || media.naturalHeight;
      const zoom = clip && /zoom|ken/i.test(clip.transition || '') ? 1 + Math.min(0.12, elapsed * 0.02) : 1;
      const scale = Math.max(w / mw, h / mh) * zoom;
      ctx.drawImage(media, (w - mw * scale) / 2, (h - mh * scale) / 2, mw * scale, mh * scale);
    } else {
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.font = `600 ${44 * u}px Inter, Arial, sans-serif`;
      ctx.fillText('Add a picture or clip in Media', w / 2, h / 2);
    }
    ctx.textAlign = 'center';
    if (text) {
      const fontPx = textSize * u;
      ctx.font = `800 ${fontPx}px Inter, Arial, sans-serif`;
      const lines = wrapLines(ctx, text, 17).slice(0, 3);
      const barH = lines.length * fontPx * 1.2 + 44 * u;
      const barY = textPos === 'top' ? 120 * u : textPos === 'bottom' ? h - 260 * u - barH : h / 2 - barH / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, barY, w, barH);
      ctx.fillStyle = '#fff';
      lines.forEach((l, i) => ctx.fillText(l, w / 2, barY + fontPx + 16 * u + i * fontPx * 1.2));
    }
    if (sticker) {
      ctx.font = `800 ${46 * u}px Inter, Arial, sans-serif`;
      const tw = ctx.measureText(sticker).width + 70 * u;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.roundRect(w - tw - 36 * u, 40 * u, tw, 84 * u, 42 * u); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(sticker, w - tw / 2 - 36 * u, 98 * u);
    }
    if (subText.trim()) {
      const words = subText.trim().split(/\s+/);
      const total = clip?.type === 'video' ? Math.max(2, (Number(trimEnd) || 15) - (Number(trimStart) || 0)) : 6;
      const frac = Math.min(1, Math.max(0, elapsed / total));
      const current = Math.min(words.length - 1, Math.floor(frac * words.length));
      const fontPx = subSize * u;
      const y = (h * subPos) / 100;
      ctx.font = `800 ${fontPx}px Inter, Arial, sans-serif`;
      if (subMode === 'line') {
        const lines = wrapLines(ctx, subText, 24).slice(0, 2);
        ctx.fillStyle = 'rgba(0,0,0,.65)';
        ctx.fillRect(40 * u, y - fontPx, w - 80 * u, lines.length * fontPx * 1.25 + 30 * u);
        ctx.fillStyle = '#fff';
        lines.forEach((l, i) => ctx.fillText(l, w / 2, y + i * fontPx * 1.25));
      } else {
        const from = Math.max(0, current - 2);
        const shown = words.slice(from, current + 3);
        const widths = shown.map(word => ctx.measureText(word).width + 18 * u);
        let x = w / 2 - widths.reduce((a, b) => a + b, 0) / 2;
        shown.forEach((word, i) => {
          const isCurrent = from + i === current;
          if (isCurrent) {
            ctx.fillStyle = `rgba(250,204,21,${highlight / 100})`;
            ctx.beginPath(); ctx.roundRect(x - 8 * u, y - fontPx, widths[i] - 4 * u, fontPx * 1.35, 12 * u); ctx.fill();
          }
          ctx.fillStyle = isCurrent ? '#111' : '#fff';
          ctx.textAlign = 'left';
          ctx.fillText(word, x, y);
          x += widths[i];
        });
        ctx.textAlign = 'center';
      }
    }
    const b = brand();
    ctx.fillStyle = b.color; ctx.fillRect(0, h - 110 * u, w, 110 * u);
    ctx.fillStyle = b.textColor || '#fff'; ctx.font = `700 ${42 * u}px Inter, Arial, sans-serif`;
    ctx.fillText(b.name || 'PostAlpha', w / 2, h - 44 * u);
  }
  useEffect(() => { draw(0); }, [text, textPos, textSize, sticker, subText, subMode, subPos, subSize, highlight, active, clips, aspect]);

  function onFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const added = files.map(f => ({
      id: Math.random().toString(36).slice(2), name: f.name,
      type: f.type.startsWith('video') ? 'video' : 'image',
      url: URL.createObjectURL(f), transition: 'Fade',
    }));
    setClips(prev => [...prev, ...added]);
    setActive(clips.length);
    setDownloadUrl('');
    showToast(`${added.length} item${added.length > 1 ? 's' : ''} added to the timeline.`);
  }
  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= clips.length) return;
    const next = [...clips];
    [next[i], next[j]] = [next[j], next[i]];
    setClips(next); setActive(j);
  }
  function removeClip(i) {
    setClips(prev => prev.filter((_, j) => j !== i));
    setActive(0);
  }
  async function togglePlay() {
    const media = mediaRef.current;
    if (playing) { media?.pause?.(); setPlaying(false); return; }
    setPlaying(true);
    startRef.current = performance.now();
    if (clip?.type === 'video' && media) {
      media.currentTime = Number(trimStart) || 0;
      await media.play().catch(() => {});
    }
    const total = clip?.type === 'video' ? Math.max(2, (Number(trimEnd) || 15) - (Number(trimStart) || 0)) : 6;
    const loop = () => {
      const elapsed = (performance.now() - startRef.current) / 1000;
      setTime(Math.min(total, elapsed));
      draw(elapsed);
      if (elapsed < total) requestAnimationFrame(loop);
      else { setPlaying(false); media?.pause?.(); }
    };
    loop();
  }
  function seek(value) {
    setTime(Number(value));
    const media = mediaRef.current;
    if (clip?.type === 'video' && media) media.currentTime = (Number(trimStart) || 0) + Number(value);
    draw(Number(value));
  }

  async function record() {
    const canvas = canvasRef.current;
    setError(''); setDownloadUrl('');
    if (!clips.length) { setError('Add at least one picture or clip first.'); return; }
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') { setError('This browser cannot record video. Try Chrome.'); return; }
    const mp4 = MediaRecorder.isTypeSupported('video/mp4');
    const mime = mp4 ? 'video/mp4' : 'video/webm';
    let stream = canvas.captureStream(30);
    const firstVideo = clips.find(c => c.type === 'video');
    if (firstVideo && mediaRef.current?.captureStream) {
      try {
        const audio = mediaRef.current.captureStream()?.getAudioTracks?.()[0];
        if (audio) stream = new MediaStream([...stream.getVideoTracks(), audio]);
      } catch {}
    }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 });
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(res => { rec.onstop = res; });
    setBusy(true);
    rec.start();
    if (voiceRef.current) { voiceRef.current.currentTime = 0; voiceRef.current.play().catch(() => {}); }
    for (let i = 0; i < clips.length; i++) {
      setActive(i);
      await new Promise(res => setTimeout(res, 350));
      const media = mediaRef.current;
      const isVideo = clips[i].type === 'video';
      const dur = isVideo ? Math.max(2, Math.min(duration || 15, Number(trimEnd) || 15) - (Number(trimStart) || 0)) : 4;
      if (isVideo && media) {
        media.currentTime = Number(trimStart) || 0;
        await new Promise(res => { media.onseeked = res; setTimeout(res, 800); });
        await media.play().catch(() => {});
      }
      const t0 = performance.now();
      await new Promise(res => {
        const loop = () => {
          const elapsed = (performance.now() - t0) / 1000;
          draw(elapsed);
          if (elapsed < dur) requestAnimationFrame(loop); else res();
        };
        loop();
      });
      media?.pause?.();
    }
    voiceRef.current?.pause();
    rec.stop(); await done;
    setDownloadUrl(URL.createObjectURL(new Blob(chunks, { type: mime })));
    setBusy(false);
    showToast(`"${project}" is ready (${mp4 ? 'MP4' : 'WebM'}).`);
  }

  const totalDur = clip?.type === 'video' ? Math.max(2, (Number(trimEnd) || 15) - (Number(trimStart) || 0)) : 6;

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Video Editor</h1><p>Clips, text, stickers, voice and subtitles — exported on your device. Nothing is uploaded.</p></div></div>
      {error && <div className="form-error">{error}</div>}
      <div className="grid c2" style={{ marginBottom: 16 }}>
        <div className="field" style={{ margin: 0 }}><label>Project name</label><input value={project} onChange={e => setProject(e.target.value)} /></div>
        <div className="field" style={{ margin: 0 }}><label>Aspect</label><ChipSelect options={['9:16', '16:9', '1:1']} value={aspect} onChange={setAspect} small /></div>
      </div>

      <div className="two-col">
        <div className="grid" style={{ gap: 16 }}>
          <PreviewPanel title="Preview" tall>
            <div style={{ display: 'grid', placeItems: 'center', gap: 12 }}>
              <canvas ref={canvasRef} width={W} height={H} className="preview"
                style={aspect === '16:9' ? { maxWidth: '100%', aspectRatio: '16/9' } : aspect === '1:1' ? { aspectRatio: '1/1' } : {}} />
              <div style={{ width: '100%', display: 'flex', gap: 10, alignItems: 'center' }}>
                <button type="button" className="btn ghost small" onClick={togglePlay} disabled={!clips.length}>
                  <Icon name={playing ? 'Pause' : 'Play'} size={15} /> {playing ? 'Pause' : 'Play'}
                </button>
                <span className="small muted">{time.toFixed(1)}s / {totalDur}s</span>
                <input type="range" min="0" max={totalDur} step="0.1" value={time} onChange={e => seek(e.target.value)} style={{ flex: 1 }} aria-label="Seek" />
              </div>
              {clips.length > 0 ? (
                <div className="timeline-strip" style={{ width: '100%' }}>
                  {clips.map((c, i) => (
                    <button key={c.id} type="button" className={`timeline-clip ${i === active ? 'active' : ''}`} onClick={() => setActive(i)}>
                      {c.type === 'video' ? 'Clip' : 'Photo'} {i + 1}
                    </button>
                  ))}
                </div>
              ) : <p className="muted small">Your timeline is empty — add media below.</p>}
              {clip && (clip.type === 'video'
                ? <video key={clip.id} ref={mediaRef} src={clip.url} playsInline
                    onLoadedMetadata={e => { setDuration(e.target.duration || 0); draw(0); }}
                    style={{ width: '100%', maxHeight: 180, borderRadius: 12, background: '#000' }} />
                : <img key={clip.id} ref={mediaRef} src={clip.url} alt="Timeline item" onLoad={() => draw(0)}
                    style={{ width: '100%', maxHeight: 180, objectFit: 'contain', borderRadius: 12 }} />)}
            </div>
          </PreviewPanel>
        </div>

        <section className="card">
          <div className="tabs" style={{ marginBottom: 16 }}>
            {['Media', 'Text', 'Audio', 'Subtitles', 'Export'].map(t => (
              <button key={t} type="button" className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <audio ref={voiceRef} controls style={{ width: '100%', marginBottom: 14, display: tab === 'Audio' ? 'block' : 'none' }} />

          {tab === 'Media' && (
            <>
              <div className="field"><label>Add pictures or clips</label>
                <input type="file" accept="video/*,image/*" multiple onChange={onFiles} /></div>
              {clips.map((c, i) => (
                <div key={c.id} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 12, marginBottom: 10 }}>
                  <b className="small">{i + 1}. {c.name}</b>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    <button type="button" className="btn ghost small" onClick={() => setActive(i)}>Preview</button>
                    <button type="button" className="btn ghost small" onClick={() => move(i, -1)} disabled={i === 0}><Icon name="ArrowUp" size={14} /> Up</button>
                    <button type="button" className="btn ghost small" onClick={() => move(i, 1)} disabled={i === clips.length - 1}><Icon name="ArrowDown" size={14} /> Down</button>
                    <button type="button" className="btn ghost small" onClick={() => removeClip(i)}><Icon name="Trash2" size={14} /> Remove</button>
                  </div>
                  <div className="field" style={{ marginTop: 10, marginBottom: 0 }}><label>Transition into this item</label>
                    <select value={c.transition} onChange={e => setClips(prev => prev.map((x, j) => j === i ? { ...x, transition: e.target.value } : x))}>
                      {TRANSITIONS.map(t => <option key={t}>{t}</option>)}
                    </select>
                    <p className="muted small" style={{ marginTop: 6 }}>Zoom and Ken Burns animate on the canvas; other transitions export as a clean cut.</p></div>
                </div>
              ))}
              {clip?.type === 'video' && (
                <div className="grid c2">
                  <div className="field"><label>Trim start (sec)</label><input type="number" min="0" value={trimStart} onChange={e => setTrimStart(e.target.value)} /></div>
                  <div className="field"><label>Trim end (sec){duration ? ` · clip is ${Math.round(duration)}s` : ''}</label><input type="number" min="1" value={trimEnd} onChange={e => setTrimEnd(e.target.value)} /></div>
                </div>
              )}
              {!clips.length && <p className="muted small">Photos show for 4 seconds each in the export. Videos use the trim times.</p>}
            </>
          )}

          {tab === 'Text' && (
            <>
              <div className="field"><label>Text overlay</label><input value={text} onChange={e => setText(e.target.value)} /></div>
              <div className="grid c2">
                <div className="field"><label>Position</label><ChipSelect options={['top', 'middle', 'bottom']} value={textPos} onChange={setTextPos} small /></div>
                <div className="field"><label>Size: {textSize}</label>
                  <input type="range" min="40" max="110" value={textSize} onChange={e => setTextSize(Number(e.target.value))} /></div>
              </div>
              <div className="field"><label>Sticker</label>
                <div className="chip-row">
                  <button type="button" className={`chip sm ${!sticker ? 'active' : ''}`} onClick={() => setSticker('')}>None</button>
                  {STICKERS.map(s => (
                    <button key={s.label} type="button" className={`chip sm ${sticker === s.label ? 'active' : ''}`} onClick={() => setSticker(s.label)}>
                      <Icon name={s.icon} size={14} /> {s.label}
                    </button>
                  ))}
                </div>
                <p className="muted small" style={{ marginTop: 6 }}>Stickers draw as a red pill with your label on the exported video.</p>
              </div>
            </>
          )}

          {tab === 'Audio' && (
            <>
              <div className="field"><label>Voice file</label>
                <input type="file" accept="audio/*" onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) { setVoiceName(f.name); if (voiceRef.current) voiceRef.current.src = URL.createObjectURL(f); }
                }} />
                {voiceName && <p className="small muted" style={{ marginTop: 6 }}>{voiceName}</p>}
              </div>

              <p className="muted small">No voice file yet? Make one in <Link href="/app/voice" style={{ fontWeight: 700, textDecoration: 'underline' }}>Voice Maker</Link>, then record it with your screen recorder and add it here.</p>
              <div className="field"><label>Music</label>
                <select value={music} onChange={e => setMusic(e.target.value)}>
                  <option value="none">No music</option><option value="dramatic">Dramatic</option>
                  <option value="calm">Calm</option><option value="upbeat">Upbeat</option>
                </select></div>
              <Toggle label="Auto-duck music under voice" checked={autoDuck} onChange={setAutoDuck} />
              <p className="muted small">Honest limit: the browser export keeps the clip&apos;s own sound. Your voice file plays during export for timing but is not mixed into the file, and music/auto-duck apply when you add the track in your posting app.</p>
            </>
          )}

          {tab === 'Subtitles' && (
            <>
              <p className="muted small" style={{ marginBottom: 12 }}>Subtitles come from text you type — automatic transcription of the voice is not available in the browser. Paste the same words as your voice script for a close match.</p>
              <div className="field"><label>Subtitle text</label>
                <textarea value={subText} onChange={e => setSubText(e.target.value)} style={{ minHeight: 90 }} placeholder="Words that should appear on the video" /></div>
              <div className="field"><label>Style</label>
                <ChipSelect options={[{ id: 'word', name: 'Word by word' }, { id: 'line', name: 'Full line' }]} value={subMode} onChange={setSubMode} small /></div>
              <div className="field"><label>Position: {subPos}% down</label>
                <input type="range" min="30" max="92" value={subPos} onChange={e => setSubPos(Number(e.target.value))} /></div>
              <div className="field"><label>Size: {subSize}</label>
                <input type="range" min="32" max="84" value={subSize} onChange={e => setSubSize(Number(e.target.value))} /></div>
              <div className="field"><label>Highlight strength: {highlight}%</label>
                <input type="range" min="0" max="100" value={highlight} onChange={e => setHighlight(Number(e.target.value))} /></div>
              <button type="button" className="btn ghost small" onClick={() => draw(totalDur / 2)}><Icon name="Eye" size={14} /> Preview subtitles mid-way</button>
            </>
          )}

          {tab === 'Export' && (
            <>
              <p className="small" style={{ marginBottom: 12 }}>
                <b>{project}</b> exports at <b>{W}×{H}</b> ({aspect}), {clips.length} timeline item{clips.length === 1 ? '' : 's'}, with your brand bar.
                Recording plays in real time. MP4 where Chrome supports it, otherwise WebM.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn accent" onClick={record} disabled={busy || !clips.length}>
                  <Icon name="Video" size={16} /> {busy ? 'Making your video…' : 'Make video'}
                </button>
                {downloadUrl && <a href={downloadUrl} download={project.replace(/\s+/g, '-').toLowerCase() || 'postalpha-edited'} className="btn"><Icon name="Download" size={16} /> Download video</a>}
                <Link href="/app/composer" className="btn ghost"><Icon name="Send" size={16} /> Post it</Link>
              </div>
              {!clips.length && <p className="muted small" style={{ marginTop: 12 }}>Add media in the Media tab first.</p>}
            </>
          )}
        </section>
      </div>
      <ToolFooter name="Video Editor"
        steps={[['Build the timeline', 'Add pictures and clips, reorder them, pick transitions and trim.'], ['Add text and voice', 'Overlay, sticker pill, subtitles and your voice file for timing.'], ['Export on device', '1080×1920, 1920×1080 or square — recorded in your browser.']]}
        faqs={[['Is my voice mixed into the export?', 'Not yet — the export keeps clip sound; the voice file plays during export so you can check timing.'], ['Do subtitles transcribe automatically?', 'No. Type or paste the words; word-by-word highlighting follows the clip timing.'], ['Which transitions really animate?', 'Zoom and Ken Burns. Others export as clean cuts rather than fake effects.']]} />
    </>
  );
}
