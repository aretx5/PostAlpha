'use client';
import { useEffect, useState } from 'react';
import { Icon, useToast } from '@/components/ui';
import { ChipSelect, Toggle, ToolFooter, lsGet, lsSet } from '@/components/toolkit';
import { BRAND_STYLES } from '@/lib/options';

const SCENES = [
  'linear-gradient(160deg,#0f766e,#134e4a 55%,#052e2b)',
  'linear-gradient(160deg,#f59e0b,#b45309 55%,#451a03)',
  'linear-gradient(160deg,#334155,#0f172a 60%,#020617)',
  'linear-gradient(160deg,#be185d,#831843 55%,#2a0a18)',
];
const FILTERS = { Natural: 'none', Punchy: 'saturate(1.5) contrast(1.15)', Warm: 'sepia(.35) saturate(1.2)', Cool: 'hue-rotate(18deg) saturate(1.1)', 'Black and white': 'grayscale(1) contrast(1.1)', Moody: 'brightness(.72) contrast(1.25) saturate(.8)' };
const FONTS = {
  Anton: "'Anton','Arial Black',Impact,sans-serif",
  Inter: 'Inter,system-ui,Arial,sans-serif',
  Georgia: "Georgia,'Times New Roman',serif",
  Impact: "Impact,'Arial Black',sans-serif",
  Monospace: "'Courier New',monospace",
};
const SWATCHES = ['#ffffff', '#111111', '#facc15', '#dc2626', '#059669', '#2563eb', '#db2777', '#f97316', '#7c3aed', '#0ea5e9', '#fef3c7', '#134e4a'];
const VARIANTS = {
  'Breaking news': { bar: 'bottom', label: 'BREAKING' },
  'Headline bar': { bar: 'middle' },
  'Post card': { card: true },
  'Caption boxes': { boxes: true },
  'Story time': { bar: 'bottom', serif: true },
  'Did you know': { bar: 'top', label: 'DID YOU KNOW?' },
  Quote: { quote: true },
  'Half and half': { half: true },
  Magazine: { bar: 'top', magazine: true },
  'Top text': { bar: 'top' },
  'Colour frame': { frame: 14 },
  Classic: { bar: 'bottom' },
  'TV news': { bar: 'bottom', ticker: true },
  'Vote post': { vote: true },
  'Movie scene': { letterbox: true },
  'Photo print': { print: true },
  'Phone note': { note: true },
  'Neon glow': { glow: true },
  'Colour wash': { wash: true },
  'Big text': { big: true },
};
const DEFAULT = {
  style: 'Headline bar', font: 'Anton', size: 'M', caps: true, colourKeys: true, outline: false,
  align: 'center', keywordStyle: 'Coloured', textColour: '#ffffff', accentColour: '#facc15',
  barColour: '#111111', borderColour: '#facc15', shape: '4:5', position: 'middle', filter: 'Natural',
  showPage: true, blueTick: true, handle: '@mypage', website: '', bottomLine: 'Follow for daily tips',
  border: 'none', headline: 'This *one trick* changes everything', pageName: 'My Page',
  designName: 'My main design', label: '', shade: 35, scene: 0,
};

export default function Branding() {
  const [toast, showToast] = useToast();
  const [d, setD] = useState(DEFAULT);
  const [saved, setSaved] = useState([]);
  const [defaultId, setDefaultId] = useState('');
  useEffect(() => {
    const list = lsGet('pa-brand-designs', []);
    const def = lsGet('pa-brand-default', '');
    setSaved(list); setDefaultId(def);
    const found = list.find(x => x.id === def);
    if (found) setD({ ...DEFAULT, ...found.design });
  }, []);
  const set = (k, val) => setD(x => ({ ...x, [k]: val }));
  const v = VARIANTS[d.style] || {};
  const aspect = d.shape === '1:1' ? '1/1' : d.shape === '4:5' ? '4/5' : '4/3';
  const fontSize = v.big ? 44 : d.size === 'S' ? 22 : d.size === 'L' ? 38 : 30;

  function renderHeadline() {
    const text = d.caps ? d.headline.toUpperCase() : d.headline;
    if (!d.colourKeys) return text.replace(/\*/g, '');
    return text.split(/(\*[^*]+\*)/g).map((part, i) => {
      if (!part.startsWith('*')) return <span key={i}>{part}</span>;
      const word = part.slice(1, -1);
      const style = d.keywordStyle === 'Box'
        ? { background: d.accentColour, color: '#111', padding: '0 6px', borderRadius: 4 }
        : d.keywordStyle === 'Underlined'
          ? { color: d.accentColour, textDecoration: `underline ${d.accentColour} 4px`, textUnderlineOffset: 4 }
          : { color: d.accentColour };
      return <span key={i} style={style}>{word}</span>;
    });
  }
  const headlineStyle = {
    fontFamily: v.serif || v.magazine ? FONTS.Georgia : FONTS[d.font],
    fontSize, lineHeight: 1.15, fontWeight: 800, color: d.textColour, textAlign: d.align,
    textShadow: d.outline ? '2px 2px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000'
      : v.glow ? `0 0 18px ${d.accentColour},0 0 42px ${d.accentColour}` : '0 2px 14px rgba(0,0,0,.45)',
  };
  const justify = d.position === 'top' || v.bar === 'top' ? 'flex-start'
    : d.position === 'bottom' || v.bar === 'bottom' ? 'flex-end' : 'center';

  function applyLegacy(design) {
    lsSet('postalpha-branding', { name: design.pageName, hook: design.bottomLine, color: design.barColour, textColor: design.textColour });
  }
  function saveDesign() {
    const id = Date.now().toString(36);
    const entry = { id, name: d.designName || 'Untitled design', design: d, savedAt: new Date().toISOString() };
    const list = [entry, ...saved];
    setSaved(list); lsSet('pa-brand-designs', list);
    lsSet('pa-brand-default', id); setDefaultId(id); applyLegacy(d);
    showToast('Design saved and set as your default.');
  }
  function deleteDesign(id) {
    const list = saved.filter(x => x.id !== id);
    setSaved(list); lsSet('pa-brand-designs', list);
    if (defaultId === id) { setDefaultId(''); lsSet('pa-brand-default', ''); }
  }
  const colourRow = (label, key) => (
    <div className="field"><label>{label}</label>
      <div className="swatch-row">
        {SWATCHES.map(c => (
          <button key={c} type="button" aria-label={`${label} ${c}`} className={`swatch ${d[key] === c ? 'active' : ''}`}
            style={{ background: c }} onClick={() => set(key, c)} />
        ))}
        <input type="color" value={d[key]} onChange={e => set(key, e.target.value)} style={{ width: 42, height: 30, padding: 2 }} aria-label={`${label} custom colour`} />
      </div>
    </div>
  );

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Branding</h1><p>Design how your posts look — headline style, colours, page name and tick. The preview updates live.</p></div></div>
      <div className="two-col">
        <div className="grid" style={{ gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Style</h2>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              {BRAND_STYLES.map(s => <button key={s} type="button" className={`chip sm ${d.style === s ? 'active' : ''}`} onClick={() => set('style', s)}>{s}</button>)}
            </div>
            <div className="field"><label>Headline (wrap key words in *stars*)</label>
              <textarea value={d.headline} onChange={e => set('headline', e.target.value)} style={{ minHeight: 70 }} /></div>
            <div className="grid c2">
              <div className="field"><label>Page name</label><input value={d.pageName} onChange={e => set('pageName', e.target.value)} /></div>
              <div className="field"><label>Label (small tag, optional)</label><input value={d.label} onChange={e => set('label', e.target.value)} placeholder="e.g. PART 1" /></div>
              <div className="field"><label>Handle</label><input value={d.handle} onChange={e => set('handle', e.target.value)} placeholder="@mypage" /></div>
              <div className="field"><label>Website</label><input value={d.website} onChange={e => set('website', e.target.value)} placeholder="mypage.com" /></div>
              <div className="field"><label>Bottom line</label><input value={d.bottomLine} onChange={e => set('bottomLine', e.target.value)} /></div>
              <div className="field"><label>Design name</label><input value={d.designName} onChange={e => set('designName', e.target.value)} /></div>
            </div>
          </section>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Text</h2>
            <div className="field"><label>Font</label><ChipSelect options={Object.keys(FONTS)} value={d.font} onChange={x => set('font', x)} small /></div>
            <div className="grid c2">
              <div className="field"><label>Size</label><ChipSelect options={['S', 'M', 'L']} value={d.size} onChange={x => set('size', x)} small /></div>
              <div className="field"><label>Alignment</label><ChipSelect options={['left', 'center', 'right']} value={d.align} onChange={x => set('align', x)} small /></div>
            </div>
            <div className="field"><label>Key word style</label><ChipSelect options={['Coloured', 'Box', 'Underlined']} value={d.keywordStyle} onChange={x => set('keywordStyle', x)} small /></div>
            <Toggle label="CAPITAL letters" checked={d.caps} onChange={x => set('caps', x)} />
            <Toggle label="Colour key words (*stars*)" checked={d.colourKeys} onChange={x => set('colourKeys', x)} />
            <Toggle label="Black outline" checked={d.outline} onChange={x => set('outline', x)} />
            <Toggle label="Show page name" checked={d.showPage} onChange={x => set('showPage', x)} />
            <Toggle label="Blue tick" checked={d.blueTick} onChange={x => set('blueTick', x)} />
          </section>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Colours and layout</h2>
            {colourRow('Text colour', 'textColour')}
            {colourRow('Accent colour', 'accentColour')}
            {colourRow('Bar colour', 'barColour')}
            {colourRow('Border colour', 'borderColour')}
            <div className="grid c2">
              <div className="field"><label>Shape</label><ChipSelect options={[{ id: 'fit', name: 'Fit' }, { id: '4:5', name: '4:5' }, { id: '1:1', name: '1:1' }]} value={d.shape} onChange={x => set('shape', x)} small /></div>
              <div className="field"><label>Position</label><ChipSelect options={['top', 'middle', 'bottom']} value={d.position} onChange={x => set('position', x)} small /></div>
              <div className="field"><label>Border</label><ChipSelect options={['none', 'white', 'accent', 'black']} value={d.border} onChange={x => set('border', x)} small /></div>
              <div className="field"><label>Photo filter</label><ChipSelect options={Object.keys(FILTERS)} value={d.filter} onChange={x => set('filter', x)} small /></div>
            </div>
            <div className="field"><label>Dark shade: {d.shade}%</label>
              <input type="range" min="0" max="85" value={d.shade} onChange={e => set('shade', Number(e.target.value))} /></div>
            <button type="button" className="btn accent" onClick={saveDesign}><Icon name="Save" size={16} /> Save design</button>
            <p className="muted small" style={{ marginTop: 10 }}>Saved in this browser. Your default design also feeds the brand bar in Video Editor and other tools.</p>
          </section>
          {saved.length > 0 && (
            <section className="card">
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>Saved designs</h2>
              {saved.map(entry => (
                <div key={entry.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                  <b style={{ flex: 1, minWidth: 120 }}>{entry.name}</b>
                  {defaultId === entry.id && <span className="badge">Default</span>}
                  <span className="muted small">{entry.design.style}</span>
                  <button type="button" className="btn ghost small" onClick={() => { setD({ ...DEFAULT, ...entry.design }); showToast(`Loaded "${entry.name}".`); }}>Load</button>
                  {defaultId !== entry.id && <button type="button" className="btn ghost small" onClick={() => { setDefaultId(entry.id); lsSet('pa-brand-default', entry.id); applyLegacy(entry.design); showToast(`"${entry.name}" is now your default.`); }}>Set default</button>}
                  <button type="button" className="btn ghost small" onClick={() => deleteDesign(entry.id)}><Icon name="Trash2" size={14} /> Delete</button>
                </div>
              ))}
            </section>
          )}
        </div>

        <section className="card preview-panel">
          <h2>Live preview</h2>
          <div className="chip-row" style={{ marginBottom: 12 }}>
            {SCENES.map((_, i) => <button key={i} type="button" className={`chip sm ${d.scene === i ? 'active' : ''}`} onClick={() => set('scene', i)}>Sample {i + 1}</button>)}
          </div>
          <div style={{
            position: 'relative', aspectRatio: aspect, maxWidth: 420, margin: '0 auto', borderRadius: v.print ? 4 : 16,
            overflow: 'hidden', background: v.note ? '#fff8d6' : v.print ? '#ffffff' : '#111',
            border: d.border === 'none' ? '1px solid var(--line)' : `6px solid ${d.border === 'white' ? '#fff' : d.border === 'black' ? '#111' : d.borderColour}`,
            boxShadow: v.print ? '0 10px 30px rgba(0,0,0,.25)' : 'none',
          }}>
            <div style={{ position: 'absolute', inset: v.print ? '14px 14px 54px' : 0, background: SCENES[d.scene], filter: FILTERS[d.filter] }} />
            {v.wash && <div style={{ position: 'absolute', inset: 0, background: d.accentColour, opacity: 0.45, mixBlendMode: 'multiply' }} />}
            {v.half && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%', background: d.barColour }} />}
            <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${d.shade / 100})` }} />
            {v.frame > 0 && <div style={{ position: 'absolute', inset: 10, border: `${v.frame}px solid ${d.borderColour}`, borderRadius: 10, pointerEvents: 'none' }} />}
            {v.letterbox && <><div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '11%', background: '#000' }} /><div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '11%', background: '#000' }} /></>}
            <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: justify, alignItems: d.align === 'left' ? 'flex-start' : d.align === 'right' ? 'flex-end' : 'center', padding: 20, gap: 12 }}>
              {(v.label || d.label) && <span style={{ background: d.accentColour, color: '#111', fontWeight: 800, fontSize: 13, padding: '4px 10px', borderRadius: 4, letterSpacing: '.06em' }}>{(d.label || v.label).toUpperCase()}</span>}
              <div style={{ background: v.card ? '#ffffff' : v.boxes || v.note ? 'transparent' : d.barColour, padding: v.boxes || v.note ? 0 : v.card ? 20 : '14px 16px', borderRadius: 10, maxWidth: '92%' }}>
                {v.quote && <div style={{ fontSize: 54, lineHeight: 0.6, color: d.accentColour, fontFamily: FONTS.Georgia }}>&ldquo;</div>}
                <div style={{ ...headlineStyle, ...(v.card ? { color: '#111' } : {}), ...(v.note ? { color: '#333', fontFamily: FONTS.Monospace, textShadow: 'none' } : {}),
                  ...(v.boxes ? { background: d.barColour, padding: '10px 14px', borderRadius: 8 } : {}) }}>
                  {renderHeadline()}
                </div>
                {v.vote && (
                  <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                    <span style={{ flex: 1, textAlign: 'center', background: d.accentColour, color: '#111', fontWeight: 800, padding: '10px 0', borderRadius: 8 }}>YES</span>
                    <span style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,.9)', color: '#111', fontWeight: 800, padding: '10px 0', borderRadius: 8 }}>NO</span>
                  </div>
                )}
              </div>
              {d.showPage && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: v.print || v.note ? '#111' : '#fff', fontWeight: 700, textShadow: '0 1px 8px rgba(0,0,0,.5)', flexWrap: 'wrap' }}>
                  <span style={{ width: 30, height: 30, borderRadius: '50%', background: d.accentColour, display: 'grid', placeItems: 'center', color: '#111', fontWeight: 800 }}>{(d.pageName || 'P').slice(0, 1).toUpperCase()}</span>
                  {d.pageName || 'My Page'}
                  {d.blueTick && <span style={{ color: '#1d9bf0', display: 'inline-flex' }}><Icon name="BadgeCheck" size={18} /></span>}
                  {d.handle && <span style={{ opacity: 0.85, fontWeight: 500 }}>{d.handle}</span>}
                </div>
              )}
            </div>
            {(d.bottomLine || d.website) && !v.print && (
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, background: v.ticker ? d.accentColour : 'rgba(0,0,0,.55)', color: v.ticker ? '#111' : '#fff', padding: '9px 16px', fontSize: 14, fontWeight: 700, display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <span>{d.bottomLine}</span>{d.website && <span>{d.website}</span>}
              </div>
            )}
          </div>
          <p className="muted small" style={{ marginTop: 12, textAlign: 'center' }}>Sample scenes are colour gradients drawn here — your real photo or video sits behind the same headline, bar and page name.</p>
        </section>
      </div>
      <ToolFooter name="Branding"
        steps={[['Pick a style', 'Twenty layouts — breaking news, neon glow, magazine and more — each changes the preview for real.'], ['Make it yours', 'Fonts, key-word colour, swatches, shape, filter and shade all update live.'], ['Save and reuse', 'Save designs in this browser and set a default for your other tools.']]}
        faqs={[['Where are designs saved?', 'In this browser only (local storage). Clearing browser data removes them.'], ['How do key words work?', 'Wrap words in *stars* in the headline and they take the accent colour, box or underline you picked.'], ['Is the preview my real photo?', 'No — samples are gradient scenes so you can judge layout and colours without uploading anything.']]} />
    </>
  );
}
