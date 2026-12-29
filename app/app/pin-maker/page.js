'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import {
  useGeminiGate, GeminiWarning, PreviewPanel, ToolFooter, lsGet, lsSet,
} from '@/components/toolkit';

const DESIGNS = [
  { id: 'brand', name: 'Brand default' },
  { id: 'midnight', name: 'Midnight', bg: '#0b0f0e', head: '#ffffff', sub: '#a7f3d0', bar: '#059669', barText: '#ffffff' },
  { id: 'paper', name: 'Paper', bg: '#faf7f0', head: '#141414', sub: '#5b6663', bar: '#141414', barText: '#ffffff' },
  { id: 'emerald', name: 'Emerald', bg: '#ecfdf5', head: '#064e3b', sub: '#047857', bar: '#059669', barText: '#ffffff' },
  { id: 'royal', name: 'Royal', bg: '#1e1b4b', head: '#ffffff', sub: '#fbbf24', bar: '#fbbf24', barText: '#1e1b4b' },
];

function brandDefault() {
  const saved = lsGet('pa-brand-default', null) || lsGet('postalpha-branding', null) || {};
  return {
    name: saved.name || 'My Page',
    bg: saved.bg || '#ffffff',
    head: saved.head || saved.textColor || '#0b0f0e',
    sub: saved.sub || '#5b6663',
    bar: saved.bar || saved.color || '#059669',
    barText: saved.barText || saved.textColor || '#ffffff',
  };
}
function wrapLines(ctx, text, maxChars) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) { lines.push(line.trim()); line = w; } else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}
function drawPin(canvas, row, design, brand, board) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const c = design.id === 'brand' ? brand : design;
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
  const img = row.img;
  if (img && img.naturalWidth) {
    const scale = Math.max(W / img.naturalWidth, (H - 420) / img.naturalHeight);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 420, W, H - 420); ctx.clip();
    ctx.drawImage(img, (W - dw) / 2, 420 + ((H - 420) - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#e3e8e6'; ctx.fillRect(0, 420, W, H - 420);
    ctx.fillStyle = '#5b6663'; ctx.textAlign = 'center'; ctx.font = '600 40px Inter, Arial, sans-serif';
    ctx.fillText('Upload a product photo', W / 2, 900);
  }
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = c.head; ctx.font = '800 84px Inter, Arial, sans-serif';
  const lines = wrapLines(ctx, row.hook, 16).slice(0, 3);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 140 + i * 96));
  ctx.fillStyle = c.sub; ctx.font = '500 40px Inter, Arial, sans-serif';
  wrapLines(ctx, row.sub, 34).slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, 140 + Math.min(3, lines.length) * 96 + 10 + i * 52));
  ctx.fillStyle = c.bar; ctx.fillRect(0, H - 110, W, 110);
  ctx.fillStyle = c.barText; ctx.font = '700 42px Inter, Arial, sans-serif';
  ctx.fillText(board ? `${brand.name} · ${board}` : brand.name, W / 2, H - 44);
}

function PinRow({ row, index, design, brand, board, hasKey, onChange, onRemove, showToast, setError }) {
  const canvasRef = useRef(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (canvasRef.current) drawPin(canvasRef.current, row, design, brand, board); }, [row, design, brand, board]);

  async function aiTitle() {
    setBusy(true); setError('');
    try {
      const brief = `For a Pinterest pin about: ${row.hook || 'this product photo'}. ${row.sub ? `Current line: ${row.sub}.` : ''} Reply with exactly two lines: "Title: ..." (max 7 words, curiosity hook) and "Line: ..." (max 10 words, save-worthy reason). No hashtags.`;
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'caption', topic: brief, language: 'English', platform: 'Pinterest' }) });
      const title = (d.text.match(/Title:\s*(.+)/i) || [])[1];
      const line = (d.text.match(/Line:\s*(.+)/i) || [])[1];
      const ls = d.text.split('\n').map(s => s.trim()).filter(Boolean);
      onChange({ hook: (title || ls[0] || row.hook).replace(/\*\*/g, ''), sub: (line || ls[1] || row.sub).replace(/\*\*/g, '') });
      showToast('AI title added. Edit it if you like.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <b>Pin {index + 1}</b>
        <button type="button" className="btn ghost small" onClick={onRemove}><Icon name="Trash2" size={15} /> Remove</button>
      </div>
      <div className="two-col">
        <div>
          {row.src
            ? <img src={row.src} alt={`Pin ${index + 1} photo`} style={{ width: '100%', maxWidth: 260, borderRadius: 12, marginBottom: 14 }} />
            : <div className="preview-empty" style={{ marginBottom: 14 }}><Icon name="Image" size={30} /><p>No photo yet for this pin.</p></div>}
          <div className="field"><label>Hook text</label>
            <input value={row.hook} onChange={e => onChange({ hook: e.target.value })} /></div>
          <div className="field"><label>Sub line</label>
            <input value={row.sub} onChange={e => onChange({ sub: e.target.value })} /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn ghost small" onClick={aiTitle} disabled={busy || hasKey === false}>
              {busy ? <span className="spinner dark" /> : <Icon name="Sparkles" size={15} />}
              {hasKey === false ? 'AI title needs Gemini key' : 'AI title + line'}</button>
            <button type="button" className="btn accent small" onClick={() => {
              const a = document.createElement('a');
              a.download = `postalpha-pin-${index + 1}.png`;
              a.href = canvasRef.current.toDataURL('image/png');
              a.click(); showToast(`Pin ${index + 1} downloaded (1000×1500 PNG).`);
            }}><Icon name="Download" size={15} /> Download pin PNG</button>
          </div>
        </div>
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <canvas ref={canvasRef} width={1000} height={1500}
            style={{ width: '100%', maxWidth: 280, aspectRatio: '2/3', borderRadius: 14, border: '1px solid var(--line)' }} />
        </div>
      </div>
    </div>
  );
}

export default function PinMaker() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [rows, setRows] = useState([{ id: 1, src: '', img: null, hook: '10 ideas you will love', sub: 'Save this pin for later' }]);
  const [designId, setDesignId] = useState('brand');
  const [board, setBoard] = useState('');
  const [brand, setBrand] = useState({ name: 'My Page', bg: '#ffffff', head: '#0b0f0e', sub: '#5b6663', bar: '#059669', barText: '#ffffff' });
  const [error, setError] = useState('');
  const design = DESIGNS.find(x => x.id === designId) || DESIGNS[0];

  useEffect(() => {
    setBrand(brandDefault());
    setBoard(lsGet('pa-pin-board', ''));
  }, []);

  function addFiles(fileList) {
    const files = [...fileList].filter(f => f.type.startsWith('image/')).slice(0, 10);
    if (!files.length) return;
    const newRows = files.map((file, i) => {
      const src = URL.createObjectURL(file);
      const img = new Image();
      const id = Date.now() + i;
      img.onload = () => setRows(all => all.map(r => r.id === id ? { ...r, img } : r));
      img.src = src;
      return { id, src, img: null, hook: '10 ideas you will love', sub: 'Save this pin for later' };
    });
    setRows(all => {
      const base = all.length === 1 && !all[0].src ? [] : all;
      return [...base, ...newRows].slice(0, 10);
    });
    showToast(`${files.length} photo(s) added as pin rows.`);
  }
  const patch = (id, p) => setRows(all => all.map(r => r.id === id ? { ...r, ...p } : r));

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Pin Maker</h1><p>Tall 1000×1500 Pinterest pins from your photos, with hook text and your brand bar. Add many photos, one pin per row.</p></div></div>
      <div className="banner"><Icon name="Pin" size={20} /><div>
        <b>Add Pinterest to post directly.</b> Pinterest posting needs Pinterest OAuth app approval, so direct posting is not live yet — the maker is fully usable and pins download as PNG for manual upload. Check <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> for connections.
      </div></div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="grid c3">
          <div className="field"><label>Photos (add many at once, up to 10 pins)</label>
            <input type="file" accept="image/*" multiple onChange={e => { addFiles(e.target.files); e.target.value = ''; }} /></div>
          <div className="field"><label>Design</label>
            <select value={designId} onChange={e => setDesignId(e.target.value)}>
              {DESIGNS.map(x => <option key={x.id} value={x.id}>{x.name}{x.id === 'brand' ? ` (${brand.name})` : ''}</option>)}
            </select></div>
          <div className="field"><label>Board name</label>
            <input value={board} onChange={e => { setBoard(e.target.value); lsSet('pa-pin-board', e.target.value); }} placeholder="e.g. Home decor ideas" /></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost small" disabled={rows.length >= 10}
            onClick={() => setRows(all => [...all, { id: Date.now(), src: '', img: null, hook: '10 ideas you will love', sub: 'Save this pin for later' }])}>
            <Icon name="Plus" size={15} /> Add empty pin row</button>
          <span className="badge">{rows.length} pin{rows.length > 1 ? 's' : ''}</span>
          {board && <span className="badge">Board: {board}</span>}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>Brand default uses your saved branding colours when present. Photos stay on your device — nothing is uploaded.</p>
      </section>
      <PreviewPanel title="Your pins" tall empty="Upload photos above and pin rows appear here.">
        {rows.length ? rows.map((row, i) => (
          <PinRow key={row.id} row={row} index={i} design={design} brand={brand} board={board} hasKey={hasKey}
            onChange={p => patch(row.id, p)}
            onRemove={() => setRows(all => all.filter(r => r.id !== row.id))}
            showToast={showToast} setError={setError} />
        )) : null}
      </PreviewPanel>
      <ToolFooter name="Pin Maker"
        steps={[
          ['Add photos', 'Upload up to 10 photos at once. Each becomes its own pin row.'],
          ['Hook text per pin', 'Write it yourself or let AI suggest a title and line on your Gemini key.'],
          ['Download 1000×1500', 'Full-size PNG per pin with your brand bar, ready for Pinterest.'],
        ]}
        faqs={[
          ['Can PostAlpha post the pin for me?', 'Not yet — Pinterest needs OAuth app approval. Download the PNG and upload it to your board manually.'],
          ['Where do brand colours come from?', 'Your saved branding on this device. Pick another design above to override colours for these pins.'],
          ['Are my photos uploaded?', 'No. Pins are drawn in your browser and photos never leave your device.'],
        ]} />
    </>
  );
}
