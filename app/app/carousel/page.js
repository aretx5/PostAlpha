'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import {
  useGeminiGate, GeminiWarning, PreviewPanel, ToolFooter, ChipSelect, Toggle,
  LangSelect, SubjectPicker, TextDesignPicker, designById, lsGet, lsSet,
} from '@/components/toolkit';
import { LANGUAGES_14 } from '@/lib/options';

const SAMPLE = [
  { head: 'Stop scrolling', body: 'This carousel will change how you post.' },
  { head: 'Post every day', body: 'Consistency beats perfection, every single time.' },
  { head: 'Hook in slide 1', body: 'The first slide decides if anyone swipes.' },
  { head: 'One idea per slide', body: 'Short lines get read. Long lines get skipped.' },
  { head: 'Follow for more', body: 'Save this post so you can use it later.' },
  { head: 'Your turn now', body: 'Make your first carousel today.' },
];

function CarouselInner() {
  const params = useSearchParams();
  const preset = params.get('preset') === 'fb' ? 'fb' : 'insta';
  const W = 1080;
  const H = preset === 'fb' ? 1080 : 1350;
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('English');
  const [count, setCount] = useState(5);
  const [mode, setMode] = useState('ai');
  const [design, setDesign] = useState('black-yellow');
  const [slides, setSlides] = useState(SAMPLE.slice(0, 5));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [auto, setAuto] = useState({ name: '', language: 'English', slides: 5, subject: '', ownSubject: '', perDay: 1, from: '', until: '', on: false });
  const [autoLoaded, setAutoLoaded] = useState(false);
  const canvasRefs = useRef([]);
  const d = designById(design);
  const light = design === 'white-red';

  useEffect(() => {
    const saved = lsGet('pa-carousel-auto', null);
    if (saved) setAuto(s => ({ ...s, ...saved }));
    setAutoLoaded(true);
  }, []);
  useEffect(() => { if (autoLoaded) lsSet('pa-carousel-auto', auto); }, [auto, autoLoaded]);

  function resizeSlides(n) {
    setCount(n);
    setSlides(s => {
      const next = s.slice(0, n);
      while (next.length < n) next.push(SAMPLE[next.length] || { head: `Slide ${next.length + 1}`, body: '' });
      return next;
    });
  }
  function drawSlide(canvas, slide, i, total) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = light ? '#faf7f0' : '#0b0f0e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = d.accent; ctx.fillRect(0, 0, w, 16);
    const wrap = (txt, max) => {
      const out = []; let line = '';
      for (const word of String(txt || '').split(/\s+/).filter(Boolean)) {
        if ((line + ' ' + word).trim().length > max) { out.push(line.trim()); line = word; } else line += ' ' + word;
      }
      if (line.trim()) out.push(line.trim());
      return out.length ? out : [''];
    };
    ctx.textAlign = 'center';
    ctx.fillStyle = d.accent;
    ctx.font = '700 40px Inter, Arial, sans-serif';
    ctx.fillText(`${i + 1} / ${total}`, w / 2, 110);
    const headLines = wrap(slide.head, 15).slice(0, 4);
    const bodyLines = wrap(slide.body, 26).slice(0, 6);
    const blockH = headLines.length * 100 + 50 + bodyLines.length * 62;
    const top = Math.max(200, (h - blockH) / 2);
    if (design !== 'full-top') {
      ctx.fillStyle = d.bar === 'transparent' ? 'rgba(0,0,0,.55)' : d.bar;
      const bh = headLines.length * 100 + 56;
      ctx.beginPath(); ctx.roundRect(70, top - 78, w - 140, bh, 24); ctx.fill();
    }
    ctx.fillStyle = design === 'full-top' ? d.text : (light ? '#111111' : '#ffffff');
    ctx.font = '800 84px Inter, Arial, sans-serif';
    headLines.forEach((l, j) => ctx.fillText(l, w / 2, top + j * 100));
    ctx.font = '500 46px Inter, Arial, sans-serif';
    ctx.fillStyle = light ? '#33403c' : 'rgba(255,255,255,.88)';
    bodyLines.forEach((l, j) => ctx.fillText(l, w / 2, top + headLines.length * 100 + 70 + j * 62));
    ctx.fillStyle = d.accent;
    ctx.font = '600 34px Inter, Arial, sans-serif';
    ctx.fillText(i === total - 1 ? 'Save this post' : 'Swipe →', w / 2, h - 80);
  }
  useEffect(() => {
    slides.forEach((s, i) => { if (canvasRefs.current[i]) drawSlide(canvasRefs.current[i], s, i, slides.length); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides, design, preset]);

  async function aiWrite() {
    if (!subject && !topic.trim()) { setError('Pick a subject or write your own topic first.'); return; }
    setBusy(true); setError('');
    try {
      const brief = `Make a ${count}-slide ${preset === 'fb' ? 'Facebook' : 'Instagram'} carousel. Subject: ${subject || 'creator choice'}. Own topic: ${topic || 'none'}. Language: ${language}. Format exactly: "Slide 1: headline" then one or two short body lines, blank line between slides, up to Slide ${count}. Slide 1 is a strong hook, last slide is a save/follow call.`;
      const res = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'carouselauto', topic: brief, language }) });
      const blocks = res.text.replace(/\n(Slide \d+:)/g, '\n\n$1').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
      const parsed = blocks.map(b => {
        const ls = b.split('\n').map(x => x.trim()).filter(Boolean);
        return { head: (ls[0] || '').replace(/^Slide\s*\d+:\s*/i, '').replace(/\*\*/g, ''), body: ls.slice(1).join(' ').replace(/\*\*/g, '') };
      }).filter(s => s.head).slice(0, count);
      if (!parsed.length) throw new Error('AI returned no slides. Try again.');
      while (parsed.length < count) parsed.push({ head: `Slide ${parsed.length + 1}`, body: '' });
      setSlides(parsed);
      showToast('AI wrote your slides. Edit anything in "I write myself", then download.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  function download(i) {
    const a = document.createElement('a');
    a.download = `postalpha-slide-${i + 1}.png`;
    a.href = canvasRefs.current[i].toDataURL('image/png');
    a.click();
  }
  const updAuto = (k, v) => setAuto(s => ({ ...s, [k]: v }));

  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>{preset === 'fb' ? 'FB Carousel' : 'Insta Carousel'}</h1>
          <p>{W}×{H} slides for {preset === 'fb' ? 'Facebook' : 'Instagram'}. Made in your browser, downloaded as PNG.</p></div>
        <button className="btn accent" onClick={() => slides.forEach((_, i) => setTimeout(() => download(i), i * 350))} disabled={!slides.length}>
          <Icon name="Download" size={17} /> Download all</button>
      </div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      <div className="two-col">
        <div>
          <section className="card" style={{ marginBottom: 16 }}>
            <SubjectPicker value={subject} onChange={setSubject} />
            <div className="field"><label>Or your own topic</label>
              <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. 7 habits of successful bloggers" /></div>
            <div className="grid c2">
              <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
              <div className="field"><label>Slides</label>
                <ChipSelect options={['3', '4', '5', '6']} value={String(count)} onChange={v => resizeSlides(Number(v))} /></div>
            </div>
            <div className="field"><label>Who writes?</label>
              <ChipSelect options={[{ id: 'ai', name: 'Write for me (AI)' }, { id: 'manual', name: 'I write myself' }]} value={mode} onChange={setMode} /></div>
            {mode === 'ai' ? (
              <button className="btn accent" onClick={aiWrite} disabled={busy || hasKey === false || (!subject && !topic.trim())}>
                {busy ? <span className="spinner" /> : <Icon name="Sparkles" size={17} />}
                {busy ? 'Gemini is writing…' : hasKey === false ? 'Add Gemini key for AI writing' : 'Write for me'}</button>
            ) : (
              <div>
                {slides.map((s, i) => (
                  <div key={i} style={{ marginBottom: 14 }}>
                    <div className="field"><label>Slide {i + 1} headline</label>
                      <input value={s.head} onChange={e => setSlides(all => all.map((x, j) => j === i ? { ...x, head: e.target.value } : x))} /></div>
                    <div className="field" style={{ marginBottom: 0 }}><label>Slide {i + 1} text</label>
                      <textarea value={s.body} style={{ minHeight: 60 }} onChange={e => setSlides(all => all.map((x, j) => j === i ? { ...x, body: e.target.value } : x))} /></div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <TextDesignPicker value={design} onChange={setDesign} />
              <p className="muted small">The design colours are used on the downloaded PNG slides.</p>
            </div>
          </section>
          <section className="card">
            <h2 style={{ marginBottom: 4 }}>Carousel automation</h2>
            <p className="muted small" style={{ marginBottom: 14 }}>Plan automatic carousels. This plan is saved on this device.</p>
            <div className="field"><label>Automation name</label>
              <input value={auto.name} onChange={e => updAuto('name', e.target.value)} placeholder="e.g. Daily facts carousel" /></div>
            <div className="grid c2">
              <LangSelect value={auto.language} onChange={v => updAuto('language', v)} options={LANGUAGES_14} />
              <div className="field"><label>Slides each</label>
                <ChipSelect small options={['3', '4', '5', '6']} value={String(auto.slides)} onChange={v => updAuto('slides', Number(v))} /></div>
            </div>
            <SubjectPicker value={auto.subject} onChange={v => updAuto('subject', v)} />
            <div className="field"><label>Or own subject</label>
              <input value={auto.ownSubject} onChange={e => updAuto('ownSubject', e.target.value)} placeholder="e.g. village life stories" /></div>
            <div className="grid c3">
              <div className="field"><label>Carousels per day</label>
                <ChipSelect small options={['1', '2', '3']} value={String(auto.perDay)} onChange={v => updAuto('perDay', Number(v))} /></div>
              <div className="field"><label>From</label>
                <input type="date" value={auto.from} onChange={e => updAuto('from', e.target.value)} /></div>
              <div className="field"><label>Until</label>
                <input type="date" value={auto.until} onChange={e => updAuto('until', e.target.value)} /></div>
            </div>
            <Toggle label="Turn automation on" checked={auto.on} onChange={v => updAuto('on', v)}
              hint="Honest note: the plan is saved here, but automatic posting is not live yet — it needs a connected account and the automation runner. Generate and download manually for now." />
            {auto.on && <p className="small" style={{ color: 'var(--accent-dark)', fontWeight: 600 }}>Plan saved: {auto.name || 'Untitled'} · {auto.perDay}/day · {auto.slides} slides · {auto.language}{auto.from ? ` · ${auto.from} to ${auto.until || 'open'}` : ''}</p>}
          </section>
        </div>
        <PreviewPanel title="Slides preview" tall empty="Your slides appear here.">
          <div className="grid c2">
            {slides.map((s, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <canvas ref={el => { canvasRefs.current[i] = el; }} width={W} height={H}
                  style={{ width: '100%', maxWidth: 300, aspectRatio: `${W}/${H}`, borderRadius: 14, border: '1px solid var(--line)' }} />
                <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => download(i)}>
                  <Icon name="Download" size={15} /> Slide {i + 1} PNG</button>
              </div>
            ))}
          </div>
        </PreviewPanel>
      </div>
      <ToolFooter name={preset === 'fb' ? 'FB Carousel' : 'Insta Carousel'}
        steps={[
          ['Pick subject and slides', 'Choose a subject or your own topic, language, and 3-6 slides.'],
          ['AI writes, or you do', 'AI uses your Gemini key. Manual mode works with no key at all.'],
          ['Download PNGs', 'Each slide downloads at full size, ready to upload in order.'],
        ]}
        faqs={[
          ['Does automation post for me?', 'Not yet. The plan is saved on this device; automatic posting needs a connected account and the runner. Download and upload manually for now.'],
          ['Can I edit AI slides?', 'Yes — switch to "I write myself" and edit every headline and text line. The preview updates live.'],
          ['What size are the PNGs?', preset === 'fb' ? '1080×1080, square for Facebook.' : '1080×1350, portrait for Instagram.'],
        ]} />
    </>
  );
}
export default function Carousel() {
  return <Suspense fallback={<div className="skeleton" />}><CarouselInner /></Suspense>;
}
