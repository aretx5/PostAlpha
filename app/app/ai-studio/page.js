'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, Icon, useToast } from '@/components/ui';
import {
  useGeminiGate, GeminiWarning, StatChips, StepCard, PreviewPanel, ToolFooter,
  ChipSelect, Toggle, LangSelect, SubjectPicker, TextDesignPicker, VoicePicker,
  speak, downloadText, lsGet, lsSet,
} from '@/components/toolkit';
import { LANGUAGES_14, LANGUAGES_10, NAIL_IDEAS, MUSIC_STYLES, AUDIO_CATEGORIES } from '@/lib/options';

const TOOLS = [
  ['shortsgen', 'Shorts Generator', 'Ready-to-record short video scripts with hook, scenes, caption and hashtags.'],
  ['script', 'Scripts Maker', 'Pick from 5 hooks, then get a full script in your language and length.'],
  ['audio', 'Audio Maker', 'Two-part audio stories: Part 1 hooks listeners, Part 2 finishes on your blog.'],
  ['music', 'Music Scripts', 'One music track package: idea, generation prompt, cover prompt and YouTube text.'],
  ['threads', 'Threads Grow', 'A day-by-day Threads growth plan, or reply posts that send readers to your blog.'],
  ['bilibili', 'Bilibili', 'Title, description and 10 tags for a Bilibili video, Chinese first.'],
  ['traffic', 'Traffic Gainer', 'Short reel scripts that push viewers from Facebook to your blog article.'],
  ['pinaffiliate', 'Pin Affiliate', 'Pinterest pin ideas for Amazon or Daraz products with your affiliate ID.'],
  ['pinblogger', 'Pin Blogger', 'One call makes a blog article plus a matching Pinterest pin text.'],
  ['prompts', 'Prompts Content', 'Before/after image prompts for Flow, Midjourney, DALL-E or Leonardo.'],
  ['pinterest', 'Pinterest Prompts', 'English image prompts for Google Flow from nail ideas or your own words.'],
  ['news', 'News Maker', 'A news article from a headline you paste, plus a Page hook and comment link text.'],
  ['keywords', 'Keyword Research', 'Keyword ideas with search intent and difficulty estimates for your country.'],
  ['post', 'Social Post Writer', 'A ready social post on any topic, in your language and tone.'],
  ['article', 'Blog Article Writer', 'A full SEO blog article you can save and publish.'],
  ['picture', 'Pictures to Article', 'Describe a picture and get a full article about it.'],
  ['carousel', 'Carousel Text', 'Slide-by-slide carousel text. For PNG slides use the Carousel tool.'],
  ['caption', 'Caption + Hashtags', 'Caption and hashtags for a photo or post.'],
  ['pincaption', 'Pin Captions', 'Pinterest pin title, description and keywords.'],
  ['boardplan', 'Board Planner', 'A Pinterest board plan for your niche.'],
  ['trending', 'Trending Topics', 'Topic ideas worth posting about in your niche.'],
  ['shorts', 'Shorts Ideas', 'Short video ideas for your niche.'],
  ['translate', 'Translator', 'Translate any text into your chosen language.'],
  ['linkposts', 'Turn a Link into Posts', 'Paste article text and get social posts from it.'],
  ['blogger', 'Blogger Article', 'A Blogger-ready article. The dedicated Alpha Blogging page does pictures too.'],
  ['faceless', 'Faceless Script', 'A faceless video script with scenes and voiceover lines.'],
];
const LANG_DEFAULT = { script: 'Roman Urdu', audio: 'Hindi', bilibili: 'Chinese (Simplified)' };
const ARTICLE_TOOLS = ['article', 'news', 'picture', 'blogger', 'pinblogger', 'audio'];
const SCRIPT_GROUPS = {
  'POV / story': ['POV story', 'True incident', 'Horror story', 'Emotional story', 'Funny incident'],
  'Learn / grow': ['How to earn online', 'Study tips', 'English learning', 'AI tools', 'Business lesson'],
  Everyday: ['Daily life', 'Village life', 'Family moment', 'Market visit', 'School life'],
  'Own idea': ['My own idea'],
};
const COUNTRIES = ['United States', 'Pakistan', 'India', 'United Kingdom', 'Bangladesh', 'UAE', 'Canada', 'Australia', 'Saudi Arabia', 'Indonesia', 'Philippines', 'Brazil', 'Germany', 'France', 'Spain', 'Turkey', 'Egypt', 'Nigeria', 'Malaysia', 'Nepal'];
const BILI_LANGS = ['Chinese (Simplified)', 'English', 'Urdu', 'Hindi', 'Japanese', 'Korean', 'Spanish'];

const lines = text => text.split('\n').map(s => s.replace(/^#+\s*/, '').replace(/^\d+[.)]\s*/, '').replace(/\*\*/g, '').trim())
  .filter(s => s.length > 10 && !/^(here|part \d|idea \d|hook \d)[:.]?$/i.test(s)).slice(0, 5);

function Studio() {
  const params = useSearchParams();
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [tool, setTool] = useState('shortsgen');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('friendly and natural');
  const [platform, setPlatform] = useState('Facebook');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [f, setF] = useState({
    subject: '', topic: '', special: '', voice: 'Puck', gender: 'Male', subtitles: true,
    design: 'black-yellow', count: 3, scriptCat: 'POV story', minutes: 3, hook: '',
    audioTab: 'Story', audioMode: 'category', audioCat: AUDIO_CATEGORIES[0], detail: '', idea: '',
    musicTab: 'Idea', musicStyle: MUSIC_STYLES[0], threadsTab: 'Grow', planDays: 14, niche: '',
    linkKind: 'Blog article', link: '', everyArticle: false, linkInReply: true,
    biliMode: 'Video Automation', blogSel: '', pageSel: '', articleLink: '', reels: 1,
    reelKind: 'Auto', reelLen: 20, autoTraffic: false, shop: 'Amazon', amazonId: '', darazId: '',
    pinsPerDay: 5, boards: '', promptCat: 'Room makeover', aiTool: 'Google Flow',
    nailPrompt: '', nailCount: 3, headline: '', newsMode: 'Google News headline',
    keyword: '', country: 'United States',
  });
  const [hooks, setHooks] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [affSaved, setAffSaved] = useState(false);
  const [promptOrders, setPromptOrders] = useState([]);
  const [trafficHistory, setTrafficHistory] = useState([]);
  const upd = (k, v) => setF(s => ({ ...s, [k]: v }));
  const off = busy || hasKey === false;
  const def = TOOLS.find(x => x[0] === tool) || TOOLS[0];
  const blogs = accounts.filter(a => ['wordpress', 'blogger'].includes(a.platform));
  const fbPages = accounts.filter(a => a.platform === 'facebook');

  useEffect(() => {
    const t = params.get('tool');
    if (t && TOOLS.some(x => x[0] === t)) switchTool(t);
    api('/api/accounts').then(d => setAccounts(d.accounts || [])).catch(() => {});
    const aff = lsGet('pa-pin-affiliate', null);
    if (aff) { setF(s => ({ ...s, ...aff })); setAffSaved(!!(aff.amazonId || aff.darazId)); }
    setPromptOrders(lsGet('pa-prompts-orders', []));
    setTrafficHistory(lsGet('pa-traffic-history', []));
    const tc = lsGet('pa-threads-link', null);
    if (tc) setF(s => ({ ...s, ...tc }));
    const ta = lsGet('pa-traffic-auto', null);
    if (ta) upd('autoTraffic', !!ta.on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  function switchTool(t) {
    setTool(t); setResult(''); setError(''); setHooks([]); setIdeas([]);
    setLanguage(LANG_DEFAULT[t] || 'English');
  }
  async function ai(toolKey, topic, lang = language) {
    const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: toolKey, topic, language: lang, tone, platform }) });
    return d.text;
  }
  async function run(fn) {
    setBusy(true); setError('');
    try { await fn(); } catch (e) { setError(e.message.replace('NO_KEY: ', '')); }
    setBusy(false);
  }
  const gen = (toolKey, topic, lang) => run(async () => setResult(await ai(toolKey, topic, lang)));
  async function saveArticle(text = result) {
    try { await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: text }) }); showToast('Saved to Article Library.'); }
    catch (e) { setError(e.message); }
  }
  async function publishWp() {
    const wp = accounts.find(a => a.platform === 'wordpress');
    if (!wp) { setError('Connect a WordPress account in Accounts first, then publish from here.'); return; }
    await run(async () => {
      const saved = await api('/api/articles', { method: 'POST', body: JSON.stringify({ body: result }) });
      const d = await api('/api/articles/publish', { method: 'POST', body: JSON.stringify({ articleId: saved.article.id, accountId: wp.id }) });
      showToast(d.url ? `Published: ${d.url}` : 'Published on WordPress.');
    });
  }
  async function saveDraft() {
    try {
      await api('/api/queue', { method: 'POST', body: JSON.stringify({ content: result, targetIds: [], mode: 'draft' }) });
      showToast('Saved as draft in Queue — open Composer/Queue to post it.');
    } catch (e) { setError(e.message); }
  }
  const GenBtn = ({ label, onClick, disabled }) => (
    <button className="btn accent" onClick={onClick} disabled={off || disabled}>
      {busy ? <span className="spinner" /> : <Icon name="Sparkles" size={17} />}
      {busy ? 'Gemini is writing…' : hasKey === false ? 'Add Gemini key to generate' : label}
    </button>
  );
  const TopicField = ({ label, k = 'topic', placeholder, rows }) => (
    <div className="field"><label>{label}</label>
      <textarea value={f[k]} onChange={e => upd(k, e.target.value)} placeholder={placeholder} style={{ minHeight: rows || 76 }} /></div>
  );
  const LangTone = ({ langs = LANGUAGES_14 }) => (
    <div className="grid c2">
      <LangSelect value={language} onChange={setLanguage} options={langs} />
      <div className="field"><label>Tone</label>
        <select value={tone} onChange={e => setTone(e.target.value)}>
          {['friendly and natural', 'professional', 'funny', 'emotional', 'educational'].map(t => <option key={t}>{t}</option>)}
        </select></div>
    </div>
  );
  const IdeaList = ({ items, picked, onPick, label }) => items.length ? (
    <div className="field"><label>{label}</label>
      <div style={{ display: 'grid', gap: 8 }}>
        {items.map((h, i) => (
          <button key={i} type="button" className={`cat-card ${picked === h ? 'active' : ''}`} onClick={() => onPick(h)}>{h}</button>
        ))}
      </div></div>
  ) : null;

  function panel() {
    switch (tool) {
      case 'shortsgen': return (<>
        <SubjectPicker value={f.subject} onChange={v => upd('subject', v)} />
        <TopicField label="Or your own topic" placeholder="e.g. money saving tips for students" />
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <div className="field"><label>Voice type</label>
          <div className="grid c2">
            {['Male', 'Female'].map(g => (
              <button key={g} type="button" className={`plan-card ${f.gender === g ? 'active' : ''}`} onClick={() => { upd('gender', g); upd('voice', g === 'Male' ? 'Puck' : 'Kore'); }}>
                <Icon name="Mic" size={20} /><b style={{ display: 'block', marginTop: 6 }}>{g} voice</b>
                <span className="muted small">{g === 'Male' ? 'Puck, Charon, Fenrir, Zephyr' : 'Kore, Aoede, Leda'}</span>
              </button>
            ))}
          </div></div>
        <VoicePicker value={f.voice} onChange={v => upd('voice', v)} language={language} />
        <Toggle label="Subtitles on the video" hint="Word-by-word captions in the script brief" checked={f.subtitles} onChange={v => upd('subtitles', v)} />
        <TextDesignPicker value={f.design} onChange={v => upd('design', v)} />
        <div className="field"><label>How many shorts?</label>
          <ChipSelect options={['1', '2', '3', '4', '5']} value={String(f.count)} onChange={v => upd('count', Number(v))} /></div>
        <p className="muted small">On the official tool each short takes about 3 Gemini calls. Here all {f.count} come in 1 call, so scripts are a little shorter — split them if you want more depth.</p>
        <GenBtn label={`Generate ${f.count} short${f.count > 1 ? 's' : ''}`} disabled={!f.subject && !f.topic.trim()}
          onClick={() => gen('shortsgen', `Make ${f.count} complete short video scripts. Subject: ${f.subject || 'creator choice'}. Own topic: ${f.topic || 'none'}. Voice: ${f.gender} voice named ${f.voice}. Subtitles: ${f.subtitles ? 'yes, word-by-word caption lines' : 'no'}. Text design: ${f.design}. For EACH short give: title, 3-second hook, scene-by-scene visual + voiceover lines (30-45 seconds spoken), on-screen text, caption and hashtags. Number them Short 1..${f.count}.`)} />
      </>);
      case 'script': return (<>
        {Object.entries(SCRIPT_GROUPS).map(([g, list]) => (
          <div className="field" key={g}><label>{g}</label>
            <ChipSelect small options={list} value={f.scriptCat} onChange={v => upd('scriptCat', v)} /></div>
        ))}
        <TopicField label="Video topic" placeholder="e.g. how I earn from a Facebook Page" />
        <div className="field"><label>Anything special? (optional)</label>
          <input value={f.special} onChange={e => upd('special', e.target.value)} placeholder="e.g. mention my village, keep it funny" /></div>
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <div className="field"><label>Length</label>
          <ChipSelect options={['1', '3', '5', '8', '10', '15']} value={String(f.minutes)} onChange={v => upd('minutes', Number(v))} />
          <p className="muted small" style={{ marginTop: 6 }}>{f.minutes} minute{f.minutes > 1 ? 's' : ''} spoken, about {f.minutes * 130} words.</p></div>
        <GenBtn label="Give me 5 hooks" disabled={!f.topic.trim()}
          onClick={() => run(async () => { setHooks(lines(await ai('hooks', `Category: ${f.scriptCat}. Topic: ${f.topic}. Special: ${f.special || 'none'}. Video length ${f.minutes} minutes.`))); setResult(''); })} />
        <IdeaList items={hooks} picked={f.hook} onPick={h => upd('hook', h)} label="Pick one hook" />
        {f.hook && <GenBtn label="Write full script from this hook"
          onClick={() => gen('fullscript', `Write the full ${f.minutes}-minute script (about ${f.minutes * 130} words). Category: ${f.scriptCat}. Topic: ${f.topic}. Start exactly with this hook: "${f.hook}". Special: ${f.special || 'none'}. Include scene/visual notes in brackets and a strong ending with a follow call.`)} />}
        {result && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <button className="btn ghost small" onClick={() => { navigator.clipboard.writeText(result); showToast('Copied.'); }}><Icon name="Copy" size={15} /> Copy</button>
          <button className="btn ghost small" onClick={() => downloadText('postalpha-script.txt', result)}><Icon name="Download" size={15} /> Download TXT</button>
          <button className="btn ghost small" onClick={() => { lsSet('pa-voice-prefill', result); showToast('Script saved for Voice Maker.'); }}><Icon name="Mic" size={15} /> Send to Voice Maker</button>
          <Link href="/app/voice" className="btn ghost small">Open Voice Maker</Link>
        </div>}
        <p className="muted small" style={{ marginTop: 10 }}>Download is TXT here. For a PDF, open the TXT and print/save as PDF from your phone or browser.</p>
      </>);
      case 'audio': return (<>
        <div className="wizard-tabs">
          {['Story', 'Idea', 'Part 1', 'Part 2'].map((t, i) => (
            <button key={t} type="button" className={`tab ${f.audioTab === t ? 'active' : ''} ${i < ['Story', 'Idea', 'Part 1', 'Part 2'].indexOf(f.audioTab) ? 'done' : ''}`} onClick={() => upd('audioTab', t)}>{i + 1}. {t}</button>
          ))}
        </div>
        <div className="field"><label>Start from</label>
          <ChipSelect options={[{ id: 'category', name: 'Pick a category' }, { id: 'own', name: 'Paste my own story / idea' }]} value={f.audioMode} onChange={v => upd('audioMode', v)} /></div>
        {f.audioMode === 'category' ? (
          <div className="grid c2" style={{ marginBottom: 16 }}>
            {AUDIO_CATEGORIES.map(c => (
              <button key={c} type="button" className={`cat-card ${f.audioCat === c ? 'active' : ''}`} onClick={() => upd('audioCat', c)}>{c}</button>
            ))}
          </div>
        ) : <TopicField label="Your story or idea" placeholder="Paste your story idea here…" rows={110} />}
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_10} />
        <div className="field"><label>Optional detail</label>
          <input value={f.detail} onChange={e => upd('detail', e.target.value)} placeholder="e.g. main character is a young girl named Zara" /></div>
        <GenBtn label="Show 5 ideas" disabled={f.audioMode === 'own' && !f.topic.trim()}
          onClick={() => run(async () => { setIdeas(lines(await ai('audioideas', `Category: ${f.audioMode === 'category' ? f.audioCat : 'own idea: ' + f.topic}. Detail: ${f.detail || 'none'}.`))); upd('audioTab', 'Idea'); })} />
        <IdeaList items={ideas} picked={f.idea} onPick={h => { upd('idea', h); upd('audioTab', 'Part 1'); }} label="Pick one idea" />
        {(f.idea || f.audioMode === 'own') && <GenBtn label="Generate Part 1 + Part 2" disabled={f.audioMode === 'own' && !f.topic.trim()}
          onClick={() => run(async () => {
            setResult(await ai('audio', `Write a two-part audio story. Category: ${f.audioCat}. Idea: ${f.idea || f.topic}. Detail: ${f.detail || 'none'}. PART 1: spoken story for a reel, ends on a cliffhanger with "Part 2 is on my blog". PART 2: the full ending written as a blog article with a title, so listeners must visit the blog to finish.`));
            upd('audioTab', 'Part 2');
          })} />}
        {result && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <button className="btn ghost small" onClick={() => speak(result.split(/part 2/i)[0].slice(0, 2500), { language })}><Icon name="Volume2" size={15} /> Speak Part 1</button>
          <button className="btn ghost small" onClick={() => { if (window.speechSynthesis) window.speechSynthesis.cancel(); }}><Icon name="Square" size={15} /> Stop</button>
          <button className="btn ghost small" onClick={() => downloadText('postalpha-audio-story.txt', result)}><Icon name="Download" size={15} /> Download</button>
          <button className="btn ghost small" onClick={() => saveArticle()}><Icon name="Save" size={15} /> Save Part 2 as article</button>
        </div>}
        <p className="muted small" style={{ marginTop: 10 }}>Part 2 belongs on your blog: save it as an article, publish it, then say the blog name at the end of Part 1. Voice playback uses your device voice.</p>
      </>);
      case 'music': return (<>
        <div className="wizard-tabs">
          {['Idea', 'Script', 'Cover', 'YouTube'].map((t, i) => (
            <button key={t} type="button" className={`tab ${f.musicTab === t ? 'active' : ''}`} onClick={() => upd('musicTab', t)}>{i + 1}. {t}</button>
          ))}
        </div>
        <div className="grid c3" style={{ marginBottom: 16 }}>
          {MUSIC_STYLES.map(s => (
            <button key={s} type="button" className={`cat-card ${f.musicStyle === s ? 'active' : ''}`} onClick={() => upd('musicStyle', s)}>{s}</button>
          ))}
        </div>
        <TopicField label="Or your own idea" placeholder="e.g. dark phonk for gym edits, aggressive bass" />
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <GenBtn label="Give me 5 ideas"
          onClick={() => run(async () => setIdeas(lines(await ai('musicideas', `Style: ${f.musicStyle}. Own idea: ${f.topic || 'none'}.`))))} />
        <IdeaList items={ideas} picked={f.idea} onPick={h => { upd('idea', h); upd('musicTab', 'Script'); }} label="Pick one idea" />
        <GenBtn label="Make full music package"
          onClick={() => run(async () => {
            setResult(await ai('music', `Style: ${f.musicStyle}. Idea: ${f.idea || f.topic || 'creator choice'}. Give ONE complete track package with clear sections: 1) Track title. 2) Music generation prompt (style, BPM, instruments, mood, structure, no vocals unless asked). 3) Cover image prompt (square, bold, readable at small size). 4) YouTube title. 5) YouTube description with hashtags. 6) Shorts/Reels caption.`));
            upd('musicTab', 'YouTube');
          })} />
        <p className="muted small" style={{ marginTop: 10 }}>One track per package. Paste the music prompt into your music generator and the cover prompt into an image tool — PostAlpha does not generate the audio file itself.</p>
      </>);
      case 'threads': return (<>
        <div className="banner"><Icon name="AtSign" size={20} /><div>
          <b>Connect Threads to post directly.</b> Threads needs Meta OAuth app approval, so direct posting is not live yet. Generate the plan here and post manually, or check <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> for what is connected.
        </div></div>
        <div className="tabs">
          {['Grow', 'Post with link'].map(t => (
            <button key={t} type="button" className={`tab ${f.threadsTab === t ? 'active' : ''}`} onClick={() => upd('threadsTab', t)}>{t}</button>
          ))}
        </div>
        {f.threadsTab === 'Grow' ? (<>
          <div className="grid c3" style={{ marginBottom: 16 }}>
            {[[14, '2 posts a day, reply to 5 accounts daily'], [21, '2-3 posts a day, one thread series a week'], [30, '3 posts a day, daily replies + weekly recap']].map(([d, cad]) => (
              <button key={d} type="button" className={`plan-card ${f.planDays === d ? 'active' : ''}`} onClick={() => upd('planDays', d)}>
                <b style={{ fontSize: 20 }}>{d} days</b><span className="muted small" style={{ display: 'block', marginTop: 4 }}>{cad}</span>
              </button>
            ))}
          </div>
          <div className="field"><label>Your niche</label>
            <input value={f.niche} onChange={e => upd('niche', e.target.value)} placeholder="e.g. AI tools for creators" /></div>
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
          <GenBtn label={`Make my ${f.planDays}-day plan`} disabled={!f.niche.trim()}
            onClick={() => gen('threads', `Niche: ${f.niche}. Plan length: ${f.planDays} days. Give a day-by-day plan: each day the exact post text ready to copy, best posting time, and who to reply to. Keep posts short and human.`)} />
        </>) : (<>
          <div className="grid c2" style={{ marginBottom: 16 }}>
            {['Blog article', 'My own link'].map(k => (
              <button key={k} type="button" className={`plan-card ${f.linkKind === k ? 'active' : ''}`} onClick={() => upd('linkKind', k)}>
                <Icon name="Link2" size={20} /><b style={{ display: 'block', marginTop: 6 }}>{k}</b>
                <span className="muted small">{k === 'Blog article' ? 'Send readers to a blog post' : 'Any link you want to share'}</span>
              </button>
            ))}
          </div>
          <div className="field"><label>Link</label>
            <input value={f.link} onChange={e => upd('link', e.target.value)} placeholder="https://yourblog.com/article" /></div>
          <TopicField label="What is it about?" placeholder="e.g. 7 ways students save money every month" />
          <Toggle label="Post for every new article" hint="Saved as your preference on this device; automatic posting needs Threads OAuth" checked={f.everyArticle} onChange={v => upd('everyArticle', v)} />
          <Toggle label="Put the link in the first reply" hint="Keeps the main post clean, link goes in your own reply" checked={f.linkInReply} onChange={v => upd('linkInReply', v)} />
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn ghost" onClick={() => { lsSet('pa-threads-link', { linkKind: f.linkKind, link: f.link, everyArticle: f.everyArticle, linkInReply: f.linkInReply }); showToast('Saved on this device.'); }}>
              <Icon name="Save" size={16} /> Save setup</button>
            <GenBtn label="Generate reply post" disabled={!f.topic.trim()}
              onClick={() => gen('post', `Write a Threads post about: ${f.topic}. ${f.linkInReply ? `Main post must NOT contain the link; then write "First reply:" with a short line plus this link: ${f.link}` : `Include this link naturally: ${f.link}`}. Short, human, one question at the end.`)} />
          </div>
        </>)}
      </>);
      case 'bilibili': return (<>
        <div className="grid c2" style={{ marginBottom: 16 }}>
          {[['Video Automation', 'Full pack for a new Bilibili video'], ['Clipping', 'Cut a long video into Bilibili clips']].map(([m, d]) => (
            <button key={m} type="button" className={`plan-card ${f.biliMode === m ? 'active' : ''}`} onClick={() => upd('biliMode', m)}>
              <Icon name="Clapperboard" size={20} /><b style={{ display: 'block', marginTop: 6 }}>{m}</b>
              <span className="muted small">{d}</span>
            </button>
          ))}
        </div>
        <TopicField label="Video topic" placeholder="e.g. Pakistan street food tour" />
        <LangSelect value={language} onChange={setLanguage} options={BILI_LANGS} />
        <GenBtn label="Make Bilibili pack" disabled={!f.topic.trim()}
          onClick={() => gen('bilibili', `Mode: ${f.biliMode}. Topic: ${f.topic}. Give: 3 title options, one description, exactly 10 tags, a pinned comment, and ${f.biliMode === 'Clipping' ? '5 clip moments with hook lines' : 'a simple upload checklist'}.`)} />
        <p className="muted small" style={{ marginTop: 10 }}>Upload is manual: copy the title, description and tags into Bilibili yourself. PostAlpha cannot post to Bilibili directly.</p>
      </>);
      case 'traffic': return (<>
        <div className="grid c2">
          <div className="field"><label>Blog</label>
            {blogs.length ? (
              <select value={f.blogSel} onChange={e => upd('blogSel', e.target.value)}>
                <option value="">Choose blog…</option>
                {blogs.map(a => <option key={a.id} value={a.label}>{a.label} ({a.platform})</option>)}
              </select>
            ) : <input value={f.blogSel} onChange={e => upd('blogSel', e.target.value)} placeholder="Your blog name or URL" />}</div>
          <div className="field"><label>Facebook Page</label>
            {fbPages.length ? (
              <select value={f.pageSel} onChange={e => upd('pageSel', e.target.value)}>
                <option value="">Choose Page…</option>
                {fbPages.map(a => <option key={a.id} value={a.label}>{a.label}</option>)}
              </select>
            ) : <input value={f.pageSel} onChange={e => upd('pageSel', e.target.value)} placeholder="Your Facebook Page name" />}</div>
        </div>
        {!blogs.length && !fbPages.length && <p className="muted small">No blog or Page connected yet — type the names, or connect them in <Link href="/app/accounts" style={{ textDecoration: 'underline', fontWeight: 700 }}>Accounts</Link>.</p>}
        <div className="field"><label>Article link or topic</label>
          <input value={f.articleLink} onChange={e => upd('articleLink', e.target.value)} placeholder="https://yourblog.com/best-phones or the topic" /></div>
        <div className="field"><label>Reels</label>
          <ChipSelect options={[{ id: '1', name: '1 reel' }, { id: '2', name: '2 reels' }]} value={String(f.reels)} onChange={v => upd('reels', Number(v))} /></div>
        <div className="grid c3" style={{ marginBottom: 16 }}>
          {['Auto', 'Unfinished story', 'Countdown 5-2', 'Guess it', 'Three facts'].map(k => (
            <button key={k} type="button" className={`cat-card ${f.reelKind === k ? 'active' : ''}`} onClick={() => upd('reelKind', k)}>{k}</button>
          ))}
        </div>
        <VoicePicker value={f.voice} onChange={v => upd('voice', v)} language={language} />
        <div className="field"><label>Length (seconds)</label>
          <ChipSelect options={['15', '20', '30']} value={String(f.reelLen)} onChange={v => upd('reelLen', Number(v))} /></div>
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <TextDesignPicker value={f.design} onChange={v => upd('design', v)} />
        <Toggle label="Automation on" hint="Saved on this device. Automatic reel posting needs a connected Page and the runner, so for now generate and post manually." checked={f.autoTraffic}
          onChange={v => { upd('autoTraffic', v); lsSet('pa-traffic-auto', { on: v }); }} />
        <GenBtn label="Make reel script" disabled={!f.articleLink.trim()}
          onClick={() => run(async () => {
            const text = await ai('traffic', `Blog: ${f.blogSel || 'my blog'}. Facebook Page: ${f.pageSel || 'my Page'}. Article: ${f.articleLink}. Make ${f.reels} reel script(s), kind: ${f.reelKind}, each about ${f.reelLen} seconds spoken, voice ${f.voice}, text design ${f.design}. For each: hook line, voiceover lines, on-screen text, caption, and the first comment containing the article link. End by sending viewers to the blog for the full story.`);
            setResult(text);
            const entry = { topic: f.articleLink, kind: f.reelKind, at: new Date().toLocaleDateString('en-GB') };
            const next = [entry, ...trafficHistory].slice(0, 10);
            setTrafficHistory(next); lsSet('pa-traffic-history', next);
          })} />
        <p className="muted small" style={{ marginTop: 10 }}>Put the article link in the first comment, not the caption — the script includes that comment text.</p>
        {trafficHistory.length > 0 && <div className="field" style={{ marginTop: 14 }}><label>Recent reel scripts (this device)</label>
          {trafficHistory.map((h, i) => <p key={i} className="small muted">{h.at} · {h.kind} · {h.topic}</p>)}</div>}
      </>);
      case 'pinaffiliate': return (<>
        <StepCard n={1} title="Your affiliate ID">
          <div className="grid c2" style={{ marginBottom: 14 }}>
            {[['Amazon', 'Amazon Associates'], ['Daraz', 'Daraz Affiliate']].map(([s, d]) => (
              <button key={s} type="button" className={`plan-card ${f.shop === s ? 'active' : ''}`} onClick={() => upd('shop', s)}>
                <Icon name="ShoppingBag" size={20} /><b style={{ display: 'block', marginTop: 6 }}>{s}</b>
                <span className="muted small">{d}</span>
              </button>
            ))}
          </div>
          <div className="grid c2">
            <div className="field"><label>Amazon Associate ID</label>
              <input value={f.amazonId} onChange={e => upd('amazonId', e.target.value)} placeholder="e.g. yourname-20" /></div>
            <div className="field"><label>Daraz Affiliate ID</label>
              <input value={f.darazId} onChange={e => upd('darazId', e.target.value)} placeholder="Your Daraz ID" /></div>
          </div>
          <button className="btn ghost" disabled={!f.amazonId.trim() && !f.darazId.trim()}
            onClick={() => { lsSet('pa-pin-affiliate', { shop: f.shop, amazonId: f.amazonId, darazId: f.darazId }); setAffSaved(true); showToast('Affiliate ID saved on this device.'); }}>
            <Icon name="Save" size={16} /> Save ID</button>
          <p className="muted small" style={{ marginTop: 8 }}>Saved only in this browser. Pins will remind you to attach your own affiliate link — prices are never invented.</p>
        </StepCard>
        <div style={{ opacity: affSaved ? 1 : 0.55, pointerEvents: affSaved ? 'auto' : 'none', marginTop: 16 }}>
          <StepCard n={2} title={affSaved ? 'Pin ideas' : 'Pin ideas (save your ID first)'}>
            <SubjectPicker value={f.subject} onChange={v => upd('subject', v)} />
            <TopicField label="Product or niche (optional)" placeholder="e.g. LED strip lights for bedrooms" />
            <div className="grid c2">
              <div className="field"><label>Pins per day</label>
                <ChipSelect small options={['3', '5', '10']} value={String(f.pinsPerDay)} onChange={v => upd('pinsPerDay', Number(v))} /></div>
              <div className="field"><label>Boards (comma separated)</label>
                <input value={f.boards} onChange={e => upd('boards', e.target.value)} placeholder="Home decor, Gift ideas" /></div>
            </div>
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
            <GenBtn label="Generate pin ideas" disabled={!affSaved || (!f.subject && !f.topic.trim())}
              onClick={() => gen('pinaffiliate', `Shop: ${f.shop}. Affiliate ID on file: ${f.shop === 'Amazon' ? f.amazonId : f.darazId} (mention attaching the affiliate link with this ID, do not invent a full URL or any price). Category: ${f.subject || 'general'}. Product/niche: ${f.topic || 'creator choice'}. Pins per day: ${f.pinsPerDay}. Boards: ${f.boards || 'suggest boards'}. Give a 7-day pin plan: each pin title, description with keywords, image idea, and which board.`)} />
          </StepCard>
        </div>
      </>);
      case 'pinblogger': return (<>
        <StatChips items={[['blogs connected', blogs.length], ['article + pin', '1 call'], ['language', language]]} />
        <div className="banner"><Icon name="Pin" size={20} /><div>
          Connect your blog in <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> to publish the article. Pinterest posting needs Pinterest OAuth approval, so the pin text is copy-ready for manual posting for now.
        </div></div>
        <div className="field"><label>Niche</label>
          <input value={f.niche} onChange={e => upd('niche', e.target.value)} placeholder="e.g. home organisation" /></div>
        <TopicField label="Article + pin topic / prompt" placeholder="e.g. small kitchen storage ideas" />
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <GenBtn label="Generate article + pin" disabled={!f.topic.trim()}
          onClick={() => gen('pinblogger', `Niche: ${f.niche || 'general'}. Topic: ${f.topic}. Give: 1) Full SEO blog article with title and headings. 2) Pinterest pin title. 3) Pin description with keywords. 4) Image prompt for the pin (1000x1500). 5) Board suggestion.`)} />
        {result && <button className="btn ghost small" style={{ marginTop: 12 }} onClick={() => saveArticle()}><Icon name="Save" size={15} /> Save article</button>}
      </>);
      case 'prompts': return (<>
        <StatChips items={[['blogs connected', `${Math.min(blogs.length, 4)} of 4`], ['orders used', `${promptOrders.length} of 3`], ['AI tool', f.aiTool]]} />
        <StepCard n={1} title="Connect a blog">
          <p className="muted small" style={{ marginBottom: 10 }}>{blogs.length} of 4 blogs connected. Connect Blogger or WordPress so prompt articles have a home.</p>
          <Link href="/app/accounts" className="btn ghost small"><Icon name="Plug" size={15} /> Connect Blogger / WordPress</Link>
        </StepCard>
        <div style={{ marginTop: 16 }}>
          <StepCard n={2} title={`Your order (${promptOrders.length} of 3)`}>
            <div className="field"><label>Category</label>
              <ChipSelect small options={['Room makeover', 'Weight loss journey', 'Old photo restore', 'Hair transformation', 'Garden makeover', 'Car restore', 'Outfit change', 'Home exterior']} value={f.promptCat} onChange={v => upd('promptCat', v)} /></div>
            <TopicField label="Before / after topic" placeholder="e.g. small bedroom, messy to cozy minimal" />
            <div className="field"><label>AI image tool</label>
              <ChipSelect options={['Google Flow', 'Midjourney', 'DALL-E', 'Leonardo']} value={f.aiTool} onChange={v => upd('aiTool', v)} /></div>
            <p className="muted small">How it works: you get a matched before prompt and after prompt. Generate both images in {f.aiTool} with the same seed/settings where possible, then post the pair with the caption included below.</p>
            <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
            <GenBtn label="Generate prompts" disabled={!f.topic.trim() || promptOrders.length >= 3}
              onClick={() => gen('prompts', `Category: ${f.promptCat}. Topic: ${f.topic}. Image tool: ${f.aiTool} (write prompts in that tool's best style). Give: BEFORE image prompt, AFTER image prompt (same angle and subject), negative prompt if the tool supports it, blog article outline, and a social caption.`)} />
            {promptOrders.length >= 3 && <p className="muted small" style={{ marginTop: 8 }}>3 orders used on this device. <button type="button" className="btn ghost small" onClick={() => { setPromptOrders([]); lsSet('pa-prompts-orders', []); }}>Clear orders</button></p>}
            {result && <button className="btn ghost small" style={{ marginTop: 12 }} onClick={() => {
              const next = [{ cat: f.promptCat, topic: f.topic, tool: f.aiTool, at: new Date().toLocaleDateString('en-GB') }, ...promptOrders].slice(0, 3);
              setPromptOrders(next); lsSet('pa-prompts-orders', next); showToast('Order saved on this device.');
            }}><Icon name="Save" size={15} /> Save this order</button>}
            {promptOrders.length > 0 && <div style={{ marginTop: 12 }}>{promptOrders.map((o, i) => <p key={i} className="small muted">{o.at} · {o.cat} · {o.topic} · {o.tool}</p>)}</div>}
          </StepCard>
        </div>
      </>);
      case 'pinterest': return (<>
        <div className="field"><label>Nail ideas — tap Get prompts</label>
          <div className="grid c3">
            {NAIL_IDEAS.map(n => (
              <button key={n} type="button" className="cat-card" disabled={off}
                onClick={() => gen('pinterest', `Make ${f.nailCount} English image prompts for Google Flow about: ${n}. Each prompt: vertical 2:3 Pinterest pin, close-up hands, salon lighting, photorealistic. Number them.`, 'English')}>
                {n}<span className="muted small" style={{ display: 'block', marginTop: 6, fontWeight: 400 }}>Get prompts</span>
              </button>
            ))}
          </div></div>
        <TopicField label="Or write your own prompt idea (any language)" k="nailPrompt" placeholder="e.g. dulhan ke liye lal nail design, ya apni language mein likhein" />
        <div className="field"><label>How many prompts?</label>
          <ChipSelect options={['1', '2', '3', '4', '5']} value={String(f.nailCount)} onChange={v => upd('nailCount', Number(v))} /></div>
        <GenBtn label={`Make ${f.nailCount} prompts for Google Flow`} disabled={!f.nailPrompt.trim()}
          onClick={() => gen('pinterest', `The user wrote this idea (may be in any language): "${f.nailPrompt}". Make ${f.nailCount} polished ENGLISH image prompts for Google Flow from it. Each: vertical 2:3, photorealistic, lighting and background details. Number them.`, 'English')} />
        <p className="muted small" style={{ marginTop: 10 }}>Prompts always come out in English because image tools understand English best.</p>
      </>);
      case 'news': return (<>
        <StatChips items={[['blogs connected', blogs.length], ['mode', f.newsMode], ['language', language]]} />
        <div className="banner"><Icon name="Newspaper" size={20} /><div>
          Connect your blog in <Link href="/app/accounts" style={{ fontWeight: 700, textDecoration: 'underline' }}>Accounts</Link> to publish. PostAlpha does not fetch live Google News — paste the headline and known facts, and the article is written from those only.
        </div></div>
        <div className="field"><label>News subject</label>
          <ChipSelect small options={['Pakistan', 'Cricket', 'World', 'Technology', 'Business', 'Weather', 'Entertainment', 'Health']} value={f.subject} onChange={v => upd('subject', v)} /></div>
        <div className="field"><label>Source</label>
          <ChipSelect options={['Google News headline', 'Everyday topic']} value={f.newsMode} onChange={v => upd('newsMode', v)} /></div>
        <TopicField label={f.newsMode === 'Google News headline' ? 'Paste the headline + known details' : 'Your everyday topic'} k="headline"
          placeholder="e.g. Pakistan cricket team wins series — add scores and names you know" rows={110} />
        <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        <GenBtn label="Write news article" disabled={!f.headline.trim()}
          onClick={() => gen('news', `Subject: ${f.subject || 'general'}. Source mode: ${f.newsMode}. Headline/details given by user: ${f.headline}. Write the news article using ONLY these facts (mark anything unknown as developing, never invent quotes or numbers). Then add sections: "Facebook Page hook:" (one scroll-stopping line) and "First comment:" (short line where the article link goes).`)} />
        {result && <button className="btn ghost small" style={{ marginTop: 12 }} onClick={() => saveArticle()}><Icon name="Save" size={15} /> Save article</button>}
      </>);
      case 'keywords': return (<>
        <div className="field"><label>Keyword or niche</label>
          <input value={f.keyword} onChange={e => upd('keyword', e.target.value)} placeholder="e.g. nail art designs" /></div>
        <div className="grid c2">
          <div className="field"><label>Country</label>
            <select value={f.country} onChange={e => upd('country', e.target.value)}>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <LangSelect value={language} onChange={setLanguage} options={LANGUAGES_14} />
        </div>
        <GenBtn label="Research keywords" disabled={!f.keyword.trim()}
          onClick={() => gen('keywords', `Keyword/niche: ${f.keyword}. Country: ${f.country}. Give a table-like list of 20 keyword ideas: keyword, search intent, estimated difficulty (Low/Medium/High), content angle. Group by: main, long-tail, questions, trending angles. Label all numbers as estimates.`)} />
        <p className="muted small" style={{ marginTop: 10 }}>On the official tool this needs no Gemini key. Here Gemini estimates the data, so treat difficulty as a guide, not real search volume — that is why the Gemini key warning still applies.</p>
      </>);
      case 'blogger': return (<>
        <TopicField label="Article topic" placeholder="e.g. how to start a blog in Pakistan" />
        <LangTone />
        <GenBtn label="Write Blogger article" disabled={!f.topic.trim()}
          onClick={() => gen('blogger', `Topic: ${f.topic}. Blogger-ready: title, intro, headings, short paragraphs, labels/tags at the end.`)} />
        <p className="muted small" style={{ marginTop: 10 }}>For picture-to-article with uploads, use the dedicated <Link href="/app/alpha-blogging" style={{ textDecoration: 'underline', fontWeight: 700 }}>Alpha Blogging</Link> page.</p>
      </>);
      default: {
        const placeholders = {
          post: 'e.g. benefits of morning walk for busy people', article: 'e.g. best budget phones in Pakistan 2026',
          picture: 'e.g. a plate of chicken biryani with raita on a wooden table', carousel: 'e.g. 7 habits of successful bloggers',
          caption: 'e.g. sunset at Hunza valley with friends', pincaption: 'e.g. mehndi designs for Eid',
          boardplan: 'e.g. healthy recipes', trending: 'e.g. AI tools for students', shorts: 'e.g. horror stories',
          translate: 'Paste the text here…', linkposts: 'Paste the article text here…', faceless: 'e.g. 5 facts about the human brain',
        };
        return (<>
          <TopicField label={tool === 'translate' ? 'Text to translate' : 'Topic'} placeholder={placeholders[tool] || 'Write your topic…'} rows={tool === 'translate' || tool === 'linkposts' ? 150 : 90} />
          {['post', 'caption', 'linkposts'].includes(tool) && (
            <div className="field"><label>Platform</label>
              <ChipSelect options={['Facebook', 'Instagram', 'Threads', 'X', 'TikTok', 'WhatsApp']} value={platform} onChange={setPlatform} /></div>
          )}
          <LangTone />
          <GenBtn label="Generate with Gemini" disabled={!f.topic.trim()} onClick={() => gen(tool, f.topic)} />
        </>);
      }
    }
  }

  const isArticle = ARTICLE_TOOLS.includes(tool);
  return (
    <>
      {toast}
      <div className="page-head">
        <div><h1>AI Studio</h1><p>Every tool runs on your own free Gemini key. No key, no fake output.</p></div>
        <Link href="/app/gemini" className="btn ghost"><Icon name="KeyRound" size={17} /> Gemini key</Link>
      </div>
      <GeminiWarning hasKey={hasKey} />
      <div className="tabs">
        {TOOLS.map(([key, label]) => (
          <button key={key} className={`tab ${tool === key ? 'active' : ''}`} onClick={() => switchTool(key)}>{label}</button>
        ))}
      </div>
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      <div className="two-col">
        <section className="card">
          <h2 style={{ marginBottom: 4 }}>{def[1]}</h2>
          <p className="muted small" style={{ marginBottom: 16 }}>{def[2]}</p>
          {panel()}
        </section>
        <PreviewPanel title={`${def[1]} result`} tall
          empty={tool === 'shortsgen' ? 'Your shorts scripts appear here — hook, scenes, voiceover, caption and hashtags for each short.' : 'Fill the fields and press generate. Your result shows up here, ready to copy or download.'}>
          {result ? (
            <>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                <button className="btn ghost small" onClick={() => { navigator.clipboard.writeText(result); showToast('Copied.'); }}><Icon name="Copy" size={15} /> Copy</button>
                <button className="btn ghost small" onClick={() => downloadText(`postalpha-${tool}.txt`, result)}><Icon name="Download" size={15} /> Download .txt</button>
                {isArticle && <button className="btn ghost small" onClick={() => saveArticle()}><Icon name="Save" size={15} /> Save to Articles</button>}
                {isArticle && <button className="btn ghost small" onClick={publishWp} disabled={busy}><Icon name="Send" size={15} /> Publish to WordPress</button>}
                {!isArticle && <button className="btn ghost small" onClick={saveDraft}><Icon name="Send" size={15} /> Save as post draft</button>}
                {['audio', 'script', 'faceless', 'shortsgen', 'traffic'].includes(tool) && (
                  <button className="btn ghost small" onClick={() => speak(result.replace(/Part \d|Hook:|Script:|Caption:|Scene \d|Visual:.*/g, '').slice(0, 3000), { voiceName: f.voice, language })}>
                    <Icon name="Volume2" size={15} /> Listen</button>
                )}
                {['shortsgen', 'faceless', 'script', 'traffic'].includes(tool) && (
                  <button className="btn ghost small" onClick={() => {
                    localStorage.setItem('postalpha-reel-prefill', result.slice(0, 1200));
                    showToast('Saved. Opening Reel Maker…');
                    setTimeout(() => { window.location.href = '/app/reel-maker'; }, 600);
                  }}><Icon name="Clapperboard" size={15} /> Send to Reel Maker</button>
                )}
              </div>
              <div className="result-box">{result}</div>
            </>
          ) : null}
        </PreviewPanel>
      </div>
      <ToolFooter name={def[1]}
        steps={[
          ['Fill the fields', 'Pick the subject, language and options. The more specific you are, the better Gemini writes.'],
          ['Generate on your key', 'One Gemini call on your own free key. Nothing is faked if the key is missing.'],
          ['Copy, save or publish', 'Copy the text, download it, save articles to your library, or send scripts to Voice/Reel Maker.'],
        ]}
        faqs={[
          ['Does this cost money?', 'No. It uses your free Google Gemini key. Free quota limits apply per day, set by Google.'],
          ['Why is Generate off?', 'Your Gemini key is not saved yet. Add it in Gemini settings — it stays encrypted and is never shown again.'],
          ['Can I edit the result?', 'Yes. Copy it anywhere and edit freely. Saved articles can be published from the Article Library.'],
        ]} />
    </>
  );
}
export default function AiStudio() {
  return <Suspense fallback={<div className="skeleton" />}><Studio /></Suspense>;
}
