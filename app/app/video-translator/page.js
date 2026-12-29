'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import { useGeminiGate, GeminiWarning, ChipSelect, Toggle, LangSelect, VoicePicker, speak, PreviewPanel, ToolFooter, downloadText } from '@/components/toolkit';
import { LANGUAGES_40 } from '@/lib/options';

export default function VideoTranslator() {
  const hasKey = useGeminiGate();
  const [toast, showToast] = useToast();
  const videoRef = useRef(null);
  const [videoSrc, setVideoSrc] = useState('');
  const [videoName, setVideoName] = useState('');
  const [duration, setDuration] = useState(0);
  const [mode, setMode] = useState('voice');
  const [language, setLanguage] = useState('Urdu');
  const [voice, setVoice] = useState('Aoede');
  const [subtitles, setSubtitles] = useState(true);
  const [oldSound, setOldSound] = useState('low');
  const [input, setInput] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isSrt = /-->\s*\d/.test(input);
  const tooLong = duration > 45 * 60;

  async function translate() {
    setBusy(true); setError(''); setResult('');
    try {
      const topic = isSrt
        ? `Translate this SRT subtitle file to ${language}. Keep every number and timestamp exactly the same, translate only the subtitle text lines. Return only the SRT.\n\n${input}`
        : input;
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'translate', topic, language }) });
      setResult(d.text);
      showToast('Translation ready.');
    } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  function onVideo(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setVideoSrc(URL.createObjectURL(f)); setVideoName(f.name);
  }
  function onSrtFile(e) {
    const f = e.target.files?.[0];
    if (f) f.text().then(t => { setInput(t); showToast(`Loaded ${f.name}.`); });
  }
  function spokenResult() {
    return result.split('\n').map(x => x.trim())
      .filter(x => x && !/^\d+$/.test(x) && !/-->/.test(x)).join(' ');
  }
  function playWithVoice() {
    const video = videoRef.current;
    if (video) {
      video.volume = oldSound === 'low' ? 0.15 : 0;
      video.currentTime = 0;
      video.play().catch(() => {});
    }
    speak(spokenResult(), { voiceName: voice, language });
  }

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Video Translator</h1><p>Translate a video&apos;s subtitles or script into 40 languages, hear the new voice, and download the .srt.</p></div></div>
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error}</div>}
      <div className="two-col">
        <div className="grid" style={{ gap: 16 }}>
          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>1. Your video</h2>
            <div className="field"><label>Video file, up to 45 minutes (stays on your device)</label>
              <input type="file" accept="video/*" onChange={onVideo} />
              {videoName && <p className="small muted" style={{ marginTop: 8 }}>{videoName}{duration ? ` · ${Math.round(duration / 60)} min` : ''}</p>}
              {tooLong && <p className="small" style={{ marginTop: 6, color: 'var(--danger)' }}>This video is over 45 minutes. You can still translate its subtitles here, but split the video before dubbing.</p>}
            </div>
            {videoSrc && (
              <video ref={videoRef} src={videoSrc} controls playsInline
                onLoadedMetadata={e => setDuration(e.target.duration || 0)}
                style={{ width: '100%', borderRadius: 12, background: '#000' }} />
            )}
            <div className="field" style={{ marginTop: 14 }}><label>How should it come out?</label>
              <ChipSelect options={[{ id: 'voice', name: 'New voice' }, { id: 'subs', name: 'Subtitles only' }]} value={mode} onChange={setMode} small /></div>
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_40} label="Translate to" />
            {mode === 'voice' && (
              <>
                <VoicePicker value={voice} onChange={setVoice} language={language} />
                <div className="field"><label>Old sound</label>
                  <ChipSelect options={[{ id: 'low', name: 'Keep a little' }, { id: 'remove', name: 'Remove it' }]} value={oldSound} onChange={setOldSound} small />
                  <p className="muted small" style={{ marginTop: 6 }}>Applies to the preview playback here — the original drops to 15% under the new voice, or mutes.</p></div>
              </>
            )}
            <Toggle label="Also make subtitles" hint="Download the translated .srt to upload with the video." checked={subtitles} onChange={setSubtitles} />
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>2. Subtitles or script</h2>
            <div className="field"><label>Subtitle file (.srt)</label><input type="file" accept=".srt,text/plain" onChange={onSrtFile} /></div>
            <div className="field"><label>Or paste subtitles / script</label>
              <textarea value={input} onChange={e => setInput(e.target.value)}
                placeholder={'1\n00:00:01,000 --> 00:00:04,000\nHello and welcome…'}
                style={{ minHeight: 180, fontFamily: 'monospace', fontSize: 13.5 }} />
              {input && <p className="small muted" style={{ marginTop: 6 }}>{isSrt ? 'SRT detected — timestamps will be kept exactly.' : 'Plain script detected — it will be translated as text.'}</p>}
              <p className="muted small" style={{ marginTop: 6 }}>No subtitles yet? The browser cannot transcribe the video&apos;s speech here — paste a script or an .srt from YouTube Studio.</p>
            </div>
            <button type="button" className="btn accent" onClick={translate} disabled={busy || !input.trim() || hasKey === false}>
              {busy ? <span className="spinner" /> : <Icon name="Languages" size={16} />} {busy ? 'Translating…' : 'Translate'}
            </button>
          </section>
        </div>

        <PreviewPanel title={`Translated ${isSrt ? 'subtitles' : 'script'}`} empty="Your translation shows up here" tall>
          {result ? (
            <div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <button type="button" className="btn ghost small" onClick={() => { navigator.clipboard.writeText(result); showToast('Copied.'); }}>
                  <Icon name="Copy" size={14} /> Copy
                </button>
                {(subtitles || mode === 'subs') && (
                  <button type="button" className="btn accent small"
                    onClick={() => downloadText(isSrt ? `subtitles-${language.toLowerCase().replace(/\s+/g, '-')}.srt` : 'translated-script.txt', result)}>
                    <Icon name="Download" size={14} /> Download {isSrt ? '.srt' : '.txt'}
                  </button>
                )}
                {mode === 'voice' && (
                  <>
                    <button type="button" className="btn ghost small" onClick={() => speak(spokenResult(), { voiceName: voice, language })}>
                      <Icon name="Mic" size={14} /> Hear translated voice
                    </button>
                    <button type="button" className="btn ghost small" onClick={playWithVoice} disabled={!videoSrc}>
                      <Icon name="Play" size={14} /> Play video with new voice
                    </button>
                    <button type="button" className="btn ghost small" onClick={() => { window.speechSynthesis?.cancel(); videoRef.current?.pause(); }}>
                      <Icon name="Square" size={14} /> Stop
                    </button>
                  </>
                )}
              </div>
              <div className="result-box" style={{ fontFamily: isSrt ? 'monospace' : 'inherit', fontSize: isSrt ? 13.5 : 15, maxHeight: 460 }}>{result}</div>
              <div className="banner" style={{ marginTop: 14 }}>
                <Icon name="Info" size={18} />
                <div><b>Honest limit:</b> putting the new voice and subtitles inside a final MP4 (muxing) cannot be done in the browser here. Download the .srt for YouTube, and record the translated voice from <Link href="/app/voice" style={{ fontWeight: 700, textDecoration: 'underline' }}>Voice Maker</Link> playback to mix in your editor.</div>
              </div>
            </div>
          ) : null}
        </PreviewPanel>
      </div>
      <ToolFooter name="Video Translator"
        steps={[['Add the video', 'Up to 45 minutes, previewed on your device — never uploaded.'], ['Translate the words', 'SRT timestamps stay exact; scripts translate as clean text in 40 languages.'], ['Hear and download', 'Preview the new voice over the video and download the .srt.']]}
        faqs={[['Can it transcribe my video?', 'Not in the browser. Bring an .srt or paste the script — YouTube Studio can export subtitles for your own videos.'], ['Do I get a dubbed MP4?', 'No. You get the translated subtitles and voice preview; final muxing needs an editor.'], ['Which languages?', '40, including Urdu, Roman Urdu, Hindi, Bangla, Arabic and Spanish.']]} />
    </>
  );
}
