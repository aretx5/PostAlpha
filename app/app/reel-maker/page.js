'use client';
import { useEffect, useRef, useState } from 'react';
import { Video, Play, Download, Mic, Square } from 'lucide-react';
import { useToast } from '@/components/ui';

const STYLES = [
  ['Midnight', '#0b0f0e', '#ffffff', '#34d399'],
  ['Emerald', '#064e3b', '#ffffff', '#a7f3d0'],
  ['Paper', '#faf7f0', '#141414', '#059669'],
  ['Royal', '#1e1b4b', '#ffffff', '#fbbf24'],
  ['Maroon', '#450a0a', '#ffffff', '#fca5a5'],
];

export default function ReelMaker() {
  const [toast, showToast] = useToast();
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const [title, setTitle] = useState('Your hook line');
  const [lines, setLines] = useState('First point goes here\nSecond point goes here\nFollow for more');
  const [styleIdx, setStyleIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [error, setError] = useState('');

  function draw(progress) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const [, bg, fg, accent] = STYLES[styleIdx];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
    ctx.textAlign = 'center';
    const all = [title, ...lines.split('\n').filter(Boolean)];
    const per = 1 / all.length;
    const idx = Math.min(all.length - 1, Math.floor(progress / per));
    const local = (progress - idx * per) / per;
    const alpha = Math.min(1, local * 4);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = idx === 0 ? accent : fg;
    ctx.font = `800 ${idx === 0 ? 92 : 76}px Inter, Arial, sans-serif`;
    const words = all[idx].split(' ');
    const wrapped = [];
    let line = '';
    for (const w of words) {
      if ((line + ' ' + w).trim().length > 16) { wrapped.push(line.trim()); line = w; } else line += ' ' + w;
    }
    if (line.trim()) wrapped.push(line.trim());
    const startY = H / 2 - (wrapped.length - 1) * 52;
    wrapped.forEach((l, i) => ctx.fillText(l, W / 2, startY + i * 104));
    ctx.globalAlpha = 1;
    ctx.fillStyle = accent;
    ctx.fillRect(60, H - 120, (W - 120) * progress, 10);
    ctx.fillStyle = fg;
    ctx.font = '600 34px Inter, Arial, sans-serif';
    ctx.globalAlpha = 0.75;
    ctx.fillText('Made with PostAlpha', W / 2, H - 60);
    ctx.globalAlpha = 1;
  }
  useEffect(() => { draw(0.12); }, [title, lines, styleIdx]);

  function play() {
    cancelAnimationFrame(animRef.current);
    setPlaying(true);
    const start = performance.now();
    const dur = 6000;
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
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      setDownloadUrl(URL.createObjectURL(blob));
      setRecording(false);
      showToast(`Video ready (${mp4 ? 'MP4' : 'WebM'}). Download it below.`);
    };
    setRecording(true);
    rec.start();
    play();
    setTimeout(() => rec.stop(), 6300);
  }
  function speak() {
    if (!('speechSynthesis' in window)) { setError('Voice preview is not supported in this browser.'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance([title, ...lines.split('\n')].join('. '));
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>Reel Maker</h1><p>Vertical 1080×1920 video, made entirely in your browser. Nothing is uploaded.</p></div>
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="grid c2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="field"><label>Hook line (first screen)</label>
            <input value={title} onChange={e => setTitle(e.target.value)} /></div>
          <div className="field"><label>Lines (one screen per line)</label>
            <textarea value={lines} onChange={e => setLines(e.target.value)} /></div>
          <label>Style</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {STYLES.map(([name, bg], i) => (
              <button key={name} onClick={() => setStyleIdx(i)} className="btn ghost small" style={i === styleIdx ? { borderColor: 'var(--accent)', color: 'var(--accent-dark)' } : {}}>
                <span style={{ width: 14, height: 14, borderRadius: 4, background: bg, border: '1px solid var(--line)', display: 'inline-block' }} />{name}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn ghost" onClick={play} disabled={playing || recording}><Play size={17} /> Preview</button>
            <button className="btn ghost" onClick={speak}><Mic size={17} /> Voice preview</button>
            <button className="btn accent" onClick={record} disabled={recording}>
              {recording ? <><Square size={16} /> Recording 6s…</> : <><Video size={17} /> Record video</>}
            </button>
          </div>
          {downloadUrl && (
            <a href={downloadUrl} download="postalpha-reel" className="btn" style={{ marginTop: 16 }}>
              <Download size={17} /> Download video
            </a>
          )}
          <p className="small muted" style={{ marginTop: 16 }}>Format note: Chrome records MP4 where supported, otherwise WebM (both upload fine to Facebook/YouTube; some apps prefer MP4). Voice preview uses your device voice so you can hear the script before recording your own.</p>
        </div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <canvas ref={canvasRef} width={1080} height={1920} className="preview" />
        </div>
      </div>
    </>
  );
}
