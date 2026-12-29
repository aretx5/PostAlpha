'use client';
import { useEffect, useState } from 'react';
import { useToast, Icon } from '@/components/ui';
import { StatChips, ToolFooter, lsGet, lsSet } from '@/components/toolkit';

const EMULATORS = [
  { name: 'BlueStacks', desc: 'Most popular. Good for games and apps, heavier on RAM.', url: 'https://www.bluestacks.com/download.html', req: 'Windows / Mac · 4 GB RAM minimum, 8 GB better', android: 'Android 11 / 13 (versions vary)', ram: '4 GB min, 8 GB better', cores: '2+', screen: 'Up to 1080p+', proxy: 'Via Windows / app settings' },
  { name: 'LDPlayer', desc: 'Light and fast, popular for games and multiple accounts.', url: 'https://www.ldplayer.net/', req: 'Windows · 4 GB RAM minimum', android: 'Android 9', ram: '2–4 GB min', cores: '2+', screen: 'Up to 1080p+', proxy: 'Built-in proxy settings' },
  { name: 'MEmu Play', desc: 'Good performance, multiple instances, friendly to older PCs.', url: 'https://www.memuplay.com/download.html', req: 'Windows · 2–4 GB RAM minimum', android: 'Android 7.1 / 9', ram: '2 GB min', cores: '2+', screen: 'Up to 1080p', proxy: 'Via Android network settings' },
  { name: 'Gameloop', desc: 'Tencent official emulator, best known for PUBG Mobile.', url: 'https://www.gameloop.com/en', req: 'Windows · 4 GB RAM minimum', android: 'Android 7.1', ram: '4 GB min', cores: '2+', screen: 'Up to 1080p', proxy: 'Limited — check in app' },
];

const PC_ROWS = [
  ['Operating system', 'Windows 10 (64-bit)', 'Windows 11 (64-bit)'],
  ['RAM', '4 GB', '8 GB or more'],
  ['CPU', 'Dual-core with virtualization (VT-x / AMD-V)', 'Quad-core or better'],
  ['Free disk space', '10 GB', '20 GB+ (games are large)'],
  ['Graphics', 'Integrated GPU with updated drivers', 'Dedicated GPU for heavy games'],
  ['Virtualization', 'Enabled in BIOS — needed for smooth speed', 'Enabled in BIOS'],
];

const cell = { padding: '10px 12px', borderBottom: '1px solid var(--line)', fontSize: 14, textAlign: 'left', verticalAlign: 'top' };
const head = { ...cell, fontWeight: 700, whiteSpace: 'nowrap' };

export default function Emulator() {
  const [toast, showToast] = useToast();
  const [code, setCode] = useState('');
  const [savedCode, setSavedCode] = useState('');
  const [info, setInfo] = useState(null);

  useEffect(() => {
    const saved = lsGet('pa-emulator-code', '');
    setSavedCode(saved); setCode(saved);
    setInfo({
      platform: navigator.platform || 'unknown',
      cores: navigator.hardwareConcurrency || 'unknown',
      memory: navigator.deviceMemory ? `${navigator.deviceMemory} GB (approx)` : 'not reported by browser',
      touch: navigator.maxTouchPoints > 0 ? 'yes' : 'no',
    });
  }, []);

  function saveCode() {
    lsSet('pa-emulator-code', code.trim());
    setSavedCode(code.trim());
    showToast(code.trim() ? 'Code saved in this browser.' : 'Code cleared.');
  }

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Emulator Free</h1><p>Android emulators run on your own PC — they cannot run inside a browser. Here is the honest comparison with official download links.</p></div></div>
      <StatChips items={[['free emulators compared', EMULATORS.length], ['official links only', 'Yes'], ['runs in browser', 'No — PC app'], ['price here', 'Free']]} />

      <div className="grid c2" style={{ marginBottom: 16 }}>
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Activation code</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>
            The official paid emulator this page is compared with uses a 1-year activation code. PostAlpha does not sell or fake that code,
            and there is no download of the official app here — the emulators below are genuinely free. If you already own a code, you can keep it saved in this browser for reference; any code you type is stored locally only and unlocks nothing here.
          </p>
          <div className="field"><label>Your activation code (saved locally)</label>
            <input value={code} onChange={e => setCode(e.target.value)} placeholder="Paste your code to keep it handy" autoComplete="off" /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn accent small" onClick={saveCode}><Icon name="Save" size={15} /> Save code</button>
            {savedCode && <span className="badge">Saved in this browser</span>}
          </div>
        </section>

        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Official-style package info</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>For comparison only — this describes the official paid package style, it is not a PostAlpha download.</p>
          <div className="grid c3">
            <div className="stat"><b style={{ fontSize: 20 }}>v1.0.2</b><span>version</span></div>
            <div className="stat"><b style={{ fontSize: 20 }}>55 MB</b><span>installer size</span></div>
            <div className="stat"><b style={{ fontSize: 20 }}>Win 10–11</b><span>64-bit only</span></div>
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            <Icon name="ShieldAlert" size={15} /> Windows SmartScreen may warn on any new installer. Only continue if you downloaded from the official site and the publisher name matches — then use “More info → Run anyway”. Never run an emulator installer from a random file-sharing link.
          </p>
        </section>
      </div>

      <h2 style={{ fontSize: 20, margin: '6px 0 14px' }}>Free Windows downloads (official sites)</h2>
      <div className="grid c2" style={{ alignItems: 'start', marginBottom: 18 }}>
        {EMULATORS.map(e => (
          <div className="card" key={e.name}>
            <span className="tool-ico"><Icon name="MonitorSmartphone" size={20} /></span>
            <h3 style={{ margin: '12px 0 6px' }}>{e.name}</h3>
            <p className="muted small">{e.desc}</p>
            <p className="small" style={{ margin: '10px 0 16px' }}><strong>Needs:</strong> {e.req} · free</p>
            <a href={e.url} target="_blank" rel="noreferrer" className="btn accent small"><Icon name="Download" size={15} /> Official download <Icon name="ExternalLink" size={13} /></a>
          </div>
        ))}
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, marginBottom: 6 }}>Features compared</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>General known specs — versions change often, so confirm on the official site before installing.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 620 }}>
            <thead><tr>{['Emulator', 'Android version', 'RAM', 'CPU cores', 'Screen', 'Proxy'].map(h => <th key={h} style={head}>{h}</th>)}</tr></thead>
            <tbody>
              {EMULATORS.map(e => (
                <tr key={e.name}>
                  <td style={{ ...cell, fontWeight: 650 }}>{e.name}</td>
                  <td style={cell}>{e.android}</td><td style={cell}>{e.ram}</td>
                  <td style={cell}>{e.cores}</td><td style={cell}>{e.screen}</td><td style={cell}>{e.proxy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>PC requirements</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 520 }}>
            <thead><tr>{['', 'Minimum', 'Recommended'].map(h => <th key={h} style={head}>{h}</th>)}</tr></thead>
            <tbody>
              {PC_ROWS.map(([k, min, rec]) => (
                <tr key={k}><td style={{ ...cell, fontWeight: 650 }}>{k}</td><td style={cell}>{min}</td><td style={cell}>{rec}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3 style={{ marginBottom: 10 }}>This device (from your browser)</h3>
        {info ? (
          <div className="grid c4">
            <div className="stat"><b style={{ fontSize: 18 }}>{info.platform}</b><span>platform</span></div>
            <div className="stat"><b style={{ fontSize: 18 }}>{info.cores}</b><span>CPU cores</span></div>
            <div className="stat"><b style={{ fontSize: 18 }}>{info.memory}</b><span>memory</span></div>
            <div className="stat"><b style={{ fontSize: 18 }}>{info.touch}</b><span>touch screen</span></div>
          </div>
        ) : <div className="skeleton" />}
        <p className="small muted" style={{ marginTop: 12 }}>Browsers report limited hardware info, so treat this as a rough guide. Only download emulators from their official sites above, and enable virtualization (VT-x/AMD-V) in BIOS for smooth speed.</p>
      </section>

      <ToolFooter name="Emulator Free"
        steps={[
          ['Compare honestly', 'Android version, RAM, cores, screen and proxy support side by side.'],
          ['Download officially', 'Every button goes to the maker’s own site — no repacked installers.'],
          ['Install on your PC', 'Enable virtualization, install, sign in with a Google account, add your apps.'],
        ]}
        faqs={[
          ['Can an emulator run inside this website?', 'No. Emulators are full PC programs that need your CPU virtualization. Any site claiming to run one in a tab is misleading you.'],
          ['Do I need the 1-year activation code?', 'Only for the official paid package it belongs to. The four emulators compared here are free without any code.'],
          ['Which one for a weak PC?', 'MEmu or LDPlayer usually feel lighter. BlueStacks is the most polished but wants more RAM.'],
        ]} />
    </>
  );
}
