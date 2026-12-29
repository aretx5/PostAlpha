'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon, useToast } from '@/components/ui';
import { ChipSelect, LangSelect, VoicePicker, speak, ToolFooter, downloadText } from '@/components/toolkit';
import { LANGUAGES_14 } from '@/lib/options';

export default function VoiceMaker() {
  const [toast, showToast] = useToast();
  const [text, setText] = useState('Assalam-o-Alaikum, welcome to my channel. Today we will learn something new.');
  const [language, setLanguage] = useState('Roman Urdu');
  const [voice, setVoice] = useState('Zephyr');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState('idle'); // idle | speaking | paused
  const [deviceCount, setDeviceCount] = useState(0);

  useEffect(() => {
    const pre = localStorage.getItem('pa-voice-prefill');
    if (pre) {
      let value = pre;
      try { const parsed = JSON.parse(pre); value = parsed.text || parsed.script || pre; } catch {}
      if (String(value).trim()) setText(String(value));
      localStorage.removeItem('pa-voice-prefill');
    }
    const load = () => setDeviceCount(window.speechSynthesis?.getVoices().length || 0);
    load();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = load;
    return () => window.speechSynthesis?.cancel();
  }, []);

  function hearIt() {
    const first = text.trim().split(/(?<=[.!?])\s/)[0] || text;
    if (speak(first, { voiceName: voice, language, rate, pitch })) setState('speaking');
    else showToast('Voice is not supported in this browser.');
  }
  function makeVoice() {
    if (!text.trim()) return;
    if (speak(text, { voiceName: voice, language, rate, pitch })) {
      setState('speaking');
      showToast('Playing the full script. Pause, resume or stop any time.');
    } else showToast('Voice is not supported in this browser.');
  }
  function pause() { window.speechSynthesis?.pause(); setState('paused'); }
  function resume() { window.speechSynthesis?.resume(); setState('speaking'); }
  function stop() { window.speechSynthesis?.cancel(); setState('idle'); }
  function onTxt(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (/\.pdf$/i.test(f.name)) {
      showToast('PDF text cannot be read here — open the PDF, copy the text and paste it in the script box.');
      return;
    }
    f.text().then(t => { setText(t); showToast(`Loaded ${f.name}.`); });
  }
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Voice Maker</h1><p>Turn a script into a voice with your device voices — free, no key needed. Quality depends on your device{deviceCount ? ` (${deviceCount} voices found)` : ''}.</p></div></div>
      <div className="two-col">
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>Your script</h2>
          <div className="field"><label>Script</label>
            <textarea value={text} onChange={e => setText(e.target.value)} style={{ minHeight: 220 }} />
            <div className="small muted" style={{ marginTop: 6 }}>{text.length} characters · {words} words · about {Math.max(1, Math.round(words / 2.5))} seconds of speech</div>
          </div>
          <div className="field"><label>Upload a TXT script</label>
            <input type="file" accept=".txt,text/plain" onChange={onTxt} />
            <p className="muted small" style={{ marginTop: 6 }}>PDF files cannot be read here — open the PDF, copy the text and paste it above.</p>
          </div>
          <p className="muted small">Need the words first? Write them in <Link href="/app/ai-studio?tool=script" style={{ fontWeight: 700, textDecoration: 'underline' }}>Scripts Maker</Link>, then bring the script back here.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            <button type="button" className="btn ghost" disabled={!text.trim()}
              onClick={() => { downloadText('postalpha-script.txt', text); showToast('Script downloaded.'); }}>
              <Icon name="Download" size={16} /> Download script TXT
            </button>
            <button type="button" className="btn ghost" disabled={!text.trim()}
              onClick={() => { navigator.clipboard.writeText(text); showToast('Script copied.'); }}>
              <Icon name="Copy" size={16} /> Copy script
            </button>
          </div>
        </section>

        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>Voice settings</h2>
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
          <VoicePicker value={voice} onChange={setVoice} language={language}
            sample={text.trim().split(/(?<=[.!?])\s/)[0]} />
          <div className="grid c2">
            <div className="field"><label>Speed: {rate.toFixed(1)}x</label>
              <input type="range" min="0.5" max="1.8" step="0.1" value={rate} onChange={e => setRate(Number(e.target.value))} /></div>
            <div className="field"><label>Pitch: {pitch.toFixed(1)}</label>
              <input type="range" min="0.5" max="1.8" step="0.1" value={pitch} onChange={e => setPitch(Number(e.target.value))} /></div>
          </div>
          <div className="field"><label>Quick speed</label>
            <ChipSelect options={[{ id: '0.8', name: 'Slow' }, { id: '1', name: 'Normal' }, { id: '1.2', name: 'Fast' }]}
              value={String(rate)} onChange={v => setRate(Number(v))} small /></div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn ghost" onClick={hearIt} disabled={!text.trim()}>
              <Icon name="Play" size={16} /> Hear it
            </button>
            <button type="button" className="btn accent" onClick={makeVoice} disabled={!text.trim()}>
              <Icon name="Mic" size={16} /> Make the voice
            </button>
            {state === 'speaking' && <button type="button" className="btn ghost" onClick={pause}><Icon name="Pause" size={16} /> Pause</button>}
            {state === 'paused' && <button type="button" className="btn ghost" onClick={resume}><Icon name="Play" size={16} /> Resume</button>}
            {state !== 'idle' && <button type="button" className="btn ghost" onClick={stop}><Icon name="Square" size={16} /> Stop</button>}
          </div>
          <div className="banner" style={{ marginTop: 16 }}>
            <Icon name="Info" size={18} />
            <div><b>About downloading the voice:</b> browser text-to-speech cannot export a WAV or MP3 file directly, so there is no honest download button for the audio. Play the full script and capture it with your phone screen recorder, or use the voice preview inside Faceless Studio and Reel Maker while you record.</div>
          </div>
        </section>
      </div>
      <ToolFooter name="Voice Maker"
        steps={[['Bring a script', 'Type it, upload a TXT, or write it in Scripts Maker first.'], ['Pick a voice', 'Gemini-named or free device voices, in 14 languages, with speed and pitch.'], ['Hear and use it', 'Hear the first line, play the full script, pause any time.']]}
        faqs={[['Can I download a WAV?', 'No — browsers do not expose text-to-speech audio as a file. Screen-record the playback instead.'], ['Why does the voice sound different on my phone?', 'Each device has its own voices. The named voice sets speed and pitch; the actual voice comes from your device.'], ['Does Roman Urdu work?', 'Yes — it uses your Urdu device voice if one is installed, otherwise the closest match.']]} />
    </>
  );
}
