'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import {
  useGeminiGate, GeminiWarning, StatChips, PreviewPanel, ToolFooter,
  LangSelect, downloadText, lsGet, lsSet,
} from '@/components/toolkit';
import { LANGUAGES_14 } from '@/lib/options';

export default function AlphaBlogging() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [platform, setPlatform] = useState('WordPress');
  const [rows, setRows] = useState([]);
  const [language, setLanguage] = useState('English');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState([]);
  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    setOrders(lsGet('pa-alpha-orders', []));
    api('/api/accounts').then(d => setBlogs((d.accounts || []).filter(a => ['wordpress', 'blogger'].includes(a.platform)))).catch(() => {});
  }, []);

  function addFiles(fileList) {
    const files = [...fileList].slice(0, 10 - rows.length);
    const fresh = [];
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      if (f.size > 4 * 1024 * 1024) { setError(`"${f.name}" is too large. Use images under 4 MB.`); continue; }
      const id = Date.now() + Math.random();
      const row = { id, name: f.name, preview: URL.createObjectURL(f), image: null, describe: '', result: '', status: 'waiting' };
      fresh.push(row);
      const reader = new FileReader();
      reader.onload = () => setRows(all => all.map(r => r.id === id
        ? { ...r, image: { mimeType: f.type, data: String(reader.result).split(',')[1] } } : r));
      reader.readAsDataURL(f);
    }
    if (fresh.length) { setError(''); setRows(all => [...all, ...fresh].slice(0, 10)); }
  }
  const patch = (id, p) => setRows(all => all.map(r => r.id === id ? { ...r, ...p } : r));

  async function writeRow(row) {
    patch(row.id, { status: 'writing' });
    const topic = row.image
      ? `Look at this picture carefully and write a full SEO blog article about exactly what it shows, for a ${platform} blog.${row.describe ? ' Extra details from the blogger: ' + row.describe : ''} End with sections: "Pinterest pin:" (title + description) and "Facebook post:" (hook + short post sending readers to the article).`
      : `${row.describe} Write a full SEO blog article for a ${platform} blog. End with sections: "Pinterest pin:" (title + description) and "Facebook post:" (hook + short post sending readers to the article).`;
    const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'picture', topic, language, image: row.image || undefined }) });
    patch(row.id, { result: d.text, status: 'done' });
    return d.text;
  }
  async function generateAll() {
    const ready = rows.filter(r => r.image || r.describe.trim());
    if (!ready.length) { setError('Upload pictures or add a description first.'); return; }
    setBusy(true); setError('');
    let done = 0;
    try {
      for (const row of ready) { await writeRow(row); done += 1; }
      const next = [{ platform, pictures: ready.length, language, at: new Date().toLocaleDateString('en-GB') }, ...orders].slice(0, 3);
      setOrders(next); lsSet('pa-alpha-orders', next);
      showToast(`${done} article draft(s) written. Save each one to your Article Library.`);
    } catch (e) {
      setError(e.message.replace('NO_KEY: ', ''));
      setRows(all => all.map(r => r.status === 'writing' ? { ...r, status: 'failed' } : r));
    }
    setBusy(false);
  }
  async function saveArticle(row) {
    try {
      await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: row.result }) });
      patch(row.id, { status: 'saved' });
      showToast('Saved to Article Library — publish from there.');
    } catch (e) { setError(e.message); }
  }
  const full = orders.length >= 3;
  const connectedFor = p => blogs.some(a => a.platform === p.toLowerCase());

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Alpha Blogging</h1><p>Your pictures become full SEO articles — one draft per picture, each with a pin and Facebook post. Gemini looks at the actual image.</p></div></div>
      <StatChips items={[['orders used', `${orders.length} of 3`], ['pictures added', `${rows.length} of 10`], ['blogs connected', blogs.length], ['platform', platform]]} />
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="field"><label>Blog platform</label>
          <div className="grid c2">
            {['WordPress', 'Blogger'].map(p => (
              <button key={p} type="button" className={`plan-card ${platform === p ? 'active' : ''}`} onClick={() => setPlatform(p)}>
                <Icon name={p === 'WordPress' ? 'Globe' : 'Rss'} size={20} />
                <b style={{ display: 'block', marginTop: 6 }}>{p}</b>
                <span className="muted small">{connectedFor(p) ? 'Connected — publish from Article Library' : 'Not connected yet — drafts still save to your library'}</span>
              </button>
            ))}
          </div></div>
        {!connectedFor(platform) && <p className="muted small">Connect {platform} in <Link href="/app/accounts" style={{ textDecoration: 'underline', fontWeight: 700 }}>Accounts</Link> to publish. Drafts work without it.</p>}
        <div className="grid c2">
          <div className="field"><label>Pictures (1-10, PNG/JPG/WebP, under 4 MB each)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={rows.length >= 10}
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} /></div>
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn accent" onClick={generateAll} disabled={busy || hasKey === false || full || !rows.length}>
            {busy ? <span className="spinner" /> : <Icon name="Sparkles" size={17} />}
            {busy ? 'Gemini is looking and writing…' : hasKey === false ? 'Add Gemini key to generate' : full ? '3 orders used' : `Write ${rows.length || ''} article draft${rows.length === 1 ? '' : 's'}`}
          </button>
          <button type="button" className="btn ghost small" disabled={rows.length >= 10}
            onClick={() => setRows(all => [...all, { id: Date.now() + Math.random(), name: 'Description only', preview: '', image: null, describe: '', result: '', status: 'waiting' }])}>
            <Icon name="Plus" size={15} /> Add description-only row</button>
          {full && <button type="button" className="btn ghost small" onClick={() => { setOrders([]); lsSet('pa-alpha-orders', []); }}>Clear orders</button>}
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>One order = one batch of pictures (up to 10). Each picture is one Gemini call on your key. Orders on this device: {orders.length} of 3.</p>
        {orders.length > 0 && <div style={{ marginTop: 8 }}>{orders.map((o, i) => <p key={i} className="small muted">{o.at} · {o.platform} · {o.pictures} picture(s) · {o.language}</p>)}</div>}
      </section>
      <PreviewPanel title="Article drafts" tall empty="Upload 1-10 pictures above. Each picture gets its own row and article draft here.">
        {rows.length ? rows.map((row, i) => (
          <div key={row.id} className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <b>Picture {i + 1} <span className="muted small" style={{ fontWeight: 400 }}>{row.name}</span></b>
              <span className="badge">{row.status === 'writing' ? 'Writing…' : row.status}</span>
            </div>
            {row.preview && <img src={row.preview} alt={`Upload ${i + 1}`} style={{ width: '100%', maxWidth: 320, borderRadius: 12, marginBottom: 14 }} />}
            <div className="field"><label>{row.image ? 'Extra details (optional)' : 'Describe your picture'}</label>
              <textarea value={row.describe} onChange={e => patch(row.id, { describe: e.target.value })}
                placeholder="e.g. a plate of chicken biryani with raita on a wooden table" style={{ minHeight: 64 }} /></div>
            {!row.image && !row.preview && <p className="small muted">No image in this row: the article is written from your description only (labelled fallback).</p>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn ghost small" disabled={busy || hasKey === false || (!row.image && !row.describe.trim())}
                onClick={async () => { setBusy(true); setError(''); try { await writeRow(row); } catch (e) { setError(e.message.replace('NO_KEY: ', '')); patch(row.id, { status: 'failed' }); } setBusy(false); }}>
                <Icon name="Sparkles" size={15} /> {row.result ? 'Rewrite this draft' : 'Write this draft'}</button>
              <button type="button" className="btn ghost small" onClick={() => setRows(all => all.filter(r => r.id !== row.id))}>
                <Icon name="Trash2" size={15} /> Remove</button>
            </div>
            {row.result && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                  <button className="btn ghost small" onClick={() => { navigator.clipboard.writeText(row.result); showToast('Copied.'); }}><Icon name="Copy" size={15} /> Copy</button>
                  <button className="btn ghost small" onClick={() => downloadText(`postalpha-article-${i + 1}.txt`, row.result)}><Icon name="Download" size={15} /> Download .txt</button>
                  <button className="btn ghost small" onClick={() => saveArticle(row)}><Icon name="Save" size={15} /> Save to Articles</button>
                  <Link href="/app/articles" className="btn ghost small"><Icon name="Send" size={15} /> Publish to {platform}</Link>
                  <Link href="/app/pin-maker" className="btn ghost small"><Icon name="Pin" size={15} /> Make the pin</Link>
                </div>
                <p className="small muted">Each draft ends with a Pinterest pin text and a Facebook post — publish the article, make the pin from this picture, then post on Facebook with the article link in the first comment.</p>
                <div className="result-box">{row.result}</div>
              </div>
            )}
          </div>
        )) : null}
      </PreviewPanel>
      <ToolFooter name="Alpha Blogging"
        steps={[
          ['Upload 1-10 pictures', 'Each picture becomes its own article draft in one order.'],
          ['Gemini looks and writes', 'The actual image is sent to Gemini on your key — not just the file name.'],
          ['Save, pin, post', 'Save to Article Library, publish, make the pin, share on Facebook.'],
        ]}
        faqs={[
          ['WordPress or Blogger?', 'Pick where the article will live. Drafts save to your library either way; publishing needs that account connected.'],
          ['What counts as one order?', 'One batch run of up to 10 pictures. Three orders are kept on this device and can be cleared.'],
          ['Is my picture stored?', 'It is sent to Gemini for writing and kept in your browser for preview. PostAlpha does not store the image file.'],
        ]} />
    </>
  );
}
