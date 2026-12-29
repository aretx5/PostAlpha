'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, Icon, useToast } from '@/components/ui';
import {
  useGeminiGate, GeminiWarning, StatChips, StepCard, PreviewPanel, ToolFooter,
  ChipSelect, LangSelect, downloadText, lsGet, lsSet,
} from '@/components/toolkit';
import { LANGUAGES_10, QUIZ_CATEGORIES } from '@/lib/options';

const QUIZ_LANGS = [...LANGUAGES_10, 'Chinese (Simplified)'];

export default function QuizMaker() {
  const [toast, showToast] = useToast();
  const hasKey = useGeminiGate();
  const [category, setCategory] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('English');
  const [count, setCount] = useState(10);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState([]);
  const [blogs, setBlogs] = useState(0);

  useEffect(() => {
    setOrders(lsGet('pa-quiz-orders', []));
    api('/api/accounts').then(d => setBlogs((d.accounts || []).filter(a => ['wordpress', 'blogger'].includes(a.platform)).length)).catch(() => {});
  }, []);

  async function generate() {
    setBusy(true); setError(''); setQuiz(null); setAnswers({});
    try {
      const subject = topic.trim() || category;
      const brief = `Make a ${count}-question quiz. Category: ${category || 'general'}. ${topic.trim() ? `Own prompt from user: ${topic}.` : ''} Exactly ${count} questions, 4 options each, one correct answer, short why for each. Fun for a blog audience, no repeated questions.`;
      const d = await api('/api/ai', { method: 'POST', body: JSON.stringify({ tool: 'quiz', topic: brief, language }) });
      const cleaned = d.text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned.slice(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1));
      if (!parsed.questions?.length) throw new Error('Quiz came back empty. Try again.');
      setQuiz(parsed);
      const next = [{ subject, count: parsed.questions.length, language, at: new Date().toLocaleDateString('en-GB') }, ...orders].slice(0, 3);
      setOrders(next); lsSet('pa-quiz-orders', next);
      showToast('Quiz ready. Play it here, then download the embed HTML.');
    } catch (e) {
      setError(e.message.includes('JSON') || e instanceof SyntaxError ? 'Gemini returned a quiz that could not be read. Press generate again.' : e.message.replace('NO_KEY: ', ''));
    }
    setBusy(false);
  }
  const score = quiz ? quiz.questions.filter((q, i) => answers[i] === q.answer).length : 0;
  const answered = Object.keys(answers).length;
  function downloadEmbed() {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${quiz.title}</title><style>body{font-family:Arial,sans-serif;max-width:640px;margin:20px auto;padding:16px}button{display:block;width:100%;text-align:left;margin:6px 0;padding:12px;border:1px solid #ddd;border-radius:10px;background:#fff;cursor:pointer}</style></head><body><h2>${quiz.title}</h2><div id="quiz"></div><p id="score"></p><script>const Q=${JSON.stringify(quiz.questions)};let s=0,done=0;const root=document.getElementById('quiz');Q.forEach((q,i)=>{const d=document.createElement('div');d.innerHTML='<h3>'+(i+1)+'. '+q.q+'</h3>';q.options.forEach((o,j)=>{const b=document.createElement('button');b.textContent=o;b.onclick=()=>{if(b.disabled)return;[...d.querySelectorAll('button')].forEach(x=>x.disabled=true);if(j===q.answer){s++;b.style.background='#ecfdf5'}else{b.style.background='#fef2f2'}done++;document.getElementById('score').textContent='Score: '+s+' / '+Q.length+' ('+done+' answered)'};d.appendChild(b)});root.appendChild(d)});<\/script></body></html>`;
    downloadText('postalpha-quiz.html', html, 'text/html');
    showToast('Quiz HTML downloaded — embed it in any blog post.');
  }
  const full = orders.length >= 3;

  return (
    <>
      {toast}
      <div className="page-head"><div><h1>Quiz Maker</h1><p>Gemini makes a playable quiz for your blog or page. Play it here, then download the embed HTML.</p></div></div>
      <StatChips items={[['orders used', `${orders.length} of 3`], ['blogs connected', blogs], ['categories', QUIZ_CATEGORIES.length], ['questions', count]]} />
      <GeminiWarning hasKey={hasKey} />
      {error && <div className="form-error">{error} {error.includes('Gemini') && <Link href="/app/gemini" style={{ fontWeight: 700, textDecoration: 'underline' }}>Open Gemini settings</Link>}</div>}
      <div className="two-col">
        <div>
          <StepCard n={1} title="Connect your blog">
            <p className="muted small" style={{ marginBottom: 10 }}>
              {blogs ? `${blogs} blog(s) connected. The embed HTML works in any Blogger or WordPress post.` : 'Connect Blogger or WordPress so your quiz has a home. You can still generate and download the embed HTML without one.'}
            </p>
            <Link href="/app/accounts" className="btn ghost small"><Icon name="Plug" size={15} /> Connect Blogger / WordPress</Link>
          </StepCard>
          <div style={{ marginTop: 16 }}>
            <StepCard n={2} title={`Make your quiz (${orders.length} of 3 orders)`}>
              <div className="field"><label>Category</label>
                <div className="grid c3">
                  {QUIZ_CATEGORIES.map(c => (
                    <button key={c} type="button" className={`cat-card ${category === c && !topic.trim() ? 'active' : ''}`}
                      onClick={() => { setCategory(c); setTopic(''); }}>{c}</button>
                  ))}
                </div></div>
              <div className="field"><label>Or your own prompt</label>
                <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Pakistan general knowledge for students" /></div>
              <div className="grid c2">
                <LangSelect value={language} onChange={setLanguage} options={QUIZ_LANGS} />
                <div className="field"><label>Questions</label>
                  <ChipSelect options={['5', '10', '15', '20']} value={String(count)} onChange={v => setCount(Number(v))} /></div>
              </div>
              <p className="muted small">Up to 10 quizzes a day on the official tool. Here each quiz is 1 call on your own Gemini key, so your Google quota is the real limit. Orders on this device: {orders.length} of 3.</p>
              <button className="btn accent" onClick={generate} disabled={busy || hasKey === false || full || (!category && !topic.trim())}>
                {busy ? <span className="spinner" /> : <Icon name="CircleHelp" size={17} />}
                {busy ? 'Gemini is making your quiz…' : hasKey === false ? 'Add Gemini key to generate' : full ? '3 orders used' : 'Make quiz'}
              </button>
              {full && <p className="muted small" style={{ marginTop: 10 }}>3 orders used on this device. <button type="button" className="btn ghost small" onClick={() => { setOrders([]); lsSet('pa-quiz-orders', []); }}>Clear orders</button></p>}
              {orders.length > 0 && <div style={{ marginTop: 12 }}>{orders.map((o, i) => <p key={i} className="small muted">{o.at} · {o.subject} · {o.count} questions · {o.language}</p>)}</div>}
            </StepCard>
          </div>
        </div>
        <PreviewPanel title="Play your quiz" tall empty="Pick a category or write your own prompt, then press Make quiz. The playable quiz appears here.">
          {quiz ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <h3>{quiz.title}</h3>
                <span className="badge">Score {score} / {quiz.questions.length} · {answered} answered</span>
              </div>
              {quiz.questions.map((q, i) => (
                <div key={i} style={{ marginTop: 22 }}>
                  <div style={{ fontWeight: 650, marginBottom: 10 }}>{i + 1}. {q.q}</div>
                  <div className="grid c2">
                    {q.options.map((o, j) => {
                      const picked = answers[i] === j;
                      const revealed = answers[i] !== undefined;
                      const correct = j === q.answer;
                      return (
                        <button key={j} disabled={revealed} onClick={() => setAnswers(a => ({ ...a, [i]: j }))}
                          className="btn ghost" style={{
                            justifyContent: 'flex-start', textAlign: 'left',
                            ...(revealed && correct ? { background: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-dark)' } : {}),
                            ...(revealed && picked && !correct ? { background: '#fef2f2', borderColor: '#fecaca', color: 'var(--danger)' } : {}),
                          }}>
                          {revealed && correct ? <Icon name="Check" size={16} /> : revealed && picked ? <Icon name="X" size={16} /> : null}{o}
                        </button>
                      );
                    })}
                  </div>
                  {answers[i] !== undefined && q.why && <p className="small muted" style={{ marginTop: 8 }}>{q.why}</p>}
                </div>
              ))}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 26 }}>
                <button className="btn accent" onClick={downloadEmbed}><Icon name="Download" size={16} /> Download embed HTML</button>
                <button className="btn ghost" onClick={() => setAnswers({})}><Icon name="RotateCcw" size={16} /> Play again</button>
              </div>
            </>
          ) : null}
        </PreviewPanel>
      </div>
      <ToolFooter name="Quiz Maker"
        steps={[
          ['Connect a blog', 'Blogger or WordPress gives your quiz a home. The embed HTML works in any post.'],
          ['Pick category or prompt', '26 ready categories, or write your own quiz idea in any language.'],
          ['Play and embed', 'Test the quiz here, download the HTML, paste it into your blog post.'],
        ]}
        faqs={[
          ['How many quizzes can I make?', 'Each quiz is one call on your free Gemini key, so Google quota decides. Orders saved on this device are capped at 3 and can be cleared.'],
          ['Does the embed need my key?', 'No. The downloaded HTML is self-contained and plays anywhere, no account needed.'],
          ['Can I change questions?', 'Generate again for a fresh set, or edit the downloaded HTML directly.'],
        ]} />
    </>
  );
}
