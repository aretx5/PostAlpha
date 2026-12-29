'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Layers, Download, Sparkles } from 'lucide-react';
import { api, useToast } from '@/components/ui';

const STYLES = [
  ['Midnight', '#0b0f0e', '#ffffff', '#34d399'],
  ['Emerald', '#064e3b', '#ffffff', '#a7f3d0'],
  ['Paper', '#faf7f0', '#141414', '#059669'],
  ['Royal', '#1e1b4b', '#ffffff', '#fbbf24'],
];

export default function Carousel() {
  const [toast, showToast] = useToast();
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('Slide 1: Stop scrolling\nThis carousel will change how you post.\n\nSlide 2: Post every day\nConsistency beats perfection.\n\nSlide 3: Follow for more\nSave this post for later.');
  const [styleIdx, setStyleIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canvasRefs = useRef([]);

  const slides = text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).slice(0, 10);

  function drawSlide(canvas, slide, i, total) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const [, bg, fg, accent] = STYLES[styleIdx];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 16);
    const lines = slide.split('\n').filter(Boolean);
    const head = lines[0].replace(/^Slide\s*\d+:\s*/i, '');
    const body = lines.slice(1).join(' ');
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 40px Inter, Arial, sans-serif';
    ctx.fillText(`${i + 1} / ${total}`, W / 2, 110);
    ctx.fillStyle = fg;
    ctx.font = '800 84px Inter, Arial, sans-serif';
    const wrap = (txt, max) => {
      const out = []; let line = '';
      for (const w of txt.split(' ')) {
        if ((line + ' ' + w).trim().length > max) { out.push(line.trim()); line = w; } else line += ' ' + w;
      }
      if (line.trim()) out.push(line.trim());
      return out;
    };
    const headLines = wrap(head, 15);
    headLines.forEach((l, j) => ctx.fillText(l, W / 2, 340 + j * 100));
    ctx.font = '500 46px Inter, Arial, sans-serif';
    ctx.globalAlpha = 0.88;
    wrap(body, 26).forEach((l, j) => ctx.fillText(l, W / 2, 340 + headLines.length * 100 + 60 + j * 62));
    ctx.globalAlpha = 1;
    ctx.fillStyle = accent;
    ctx.font = '600 34px Inter, Arial, sans-serif';
    ctx.fillText(i === total - 1 ? 'Save this post' : 'Swipe →', W / 2, H - 80);
  }
  useEffect(() => {
    slides.forEach((s, i) => { if (canvasRefs.current[i]) drawSlide(canvasRefs.current[i], s, i, slides.length); });
  }, [text, styleIdx]);

  async function aiText() {
    if (!topic.trim()) { setError('Write your carousel topic first.'); return; }
    setBusy(true); setError('');
    try {
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'carousel', topic }) });
      setText(d.text.replace(/\n(Slide \d+:)/g, '\n\n$1'));
      showToast('AI wrote your slides. Edit anything, then download.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  function download(i) {
    const a = document.createElement('a');
    a.download = `postalpha-slide-${i + 1}.png`;
    a.href = canvasRefs.current[i].toDataURL('image/png');
    a.click();
  }
  function downloadAll() { slides.forEach((_, i) => setTimeout(() => download(i), i * 350)); }

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>Carousel Maker</h1><p>1080×1350 slides for Instagram and Facebook. Made in your browser, downloaded as PNG.</p></div>
        <button className="btn accent" onClick={downloadAll} disabled={!slides.length}><Download size={17} /> Download all</button>
      </div>
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/settings" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Settings</Link>}</div>}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="field"><label>Topic (for AI)</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. 7 habits of successful bloggers" style={{ flex: 1, minWidth: 220 }} />
            <button className="btn ghost" onClick={aiText} disabled={busy}>{busy ? <span className="spinner dark" /> : <Sparkles size={17} />} AI write slides</button>
          </div>
        </div>
        <div className="field"><label>Slides (blank line between slides, first line is the headline)</label>
          <textarea value={text} onChange={e => setText(e.target.value)} style={{ minHeight: 180 }} /></div>
        <label>Style</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {STYLES.map(([name, bg], i) => (
            <button key={name} onClick={() => setStyleIdx(i)} className="btn ghost small" style={i === styleIdx ? { borderColor: 'var(--accent)', color: 'var(--accent-dark)' } : {}}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: bg, border: '1px solid var(--line)', display: 'inline-block' }} />{name}
            </button>
          ))}
        </div>
      </div>
      {slides.length === 0 ? (
        <div className="card empty"><Layers size={38} /><p>Write slide text above and previews appear here.</p></div>
      ) : (
        <div className="grid c3">
          {slides.map((s, i) => (
            <div key={i} style={{ textAlign: 'center' }}>
              <canvas ref={el => { canvasRefs.current[i] = el; }} width={1080} height={1350}
                style={{ width: '100%', maxWidth: 320, aspectRatio: '4/5', borderRadius: 14, border: '1px solid var(--line)' }} />
              <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => download(i)}><Download size={15} /> Slide {i + 1} PNG</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
