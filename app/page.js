'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ArrowRight, Facebook, Instagram, Youtube, Send, Pin, Twitter, MessageCircle, Globe, Video, Music2, AtSign, Cloud } from 'lucide-react';
import { Header, Footer } from '@/components/chrome';
import { Icon, api } from '@/components/ui';
import { TOOLS, CATEGORIES, TOOL_COUNT } from '@/lib/tools';
import { ToolCard, PlanComparison } from '@/components/tool-cards';

const PLATFORM_CHIPS = [
  ['Facebook', Facebook], ['Instagram', Instagram], ['TikTok', Music2], ['YouTube', Youtube],
  ['Pinterest', Pin], ['X', Twitter], ['Threads', AtSign], ['Telegram', Send],
  ['Bluesky', Cloud], ['Dailymotion', Video], ['WordPress', Globe], ['Blogger', MessageCircle],
];

function HeroArt() {
  return (
    <svg viewBox="0 0 560 440" role="img" aria-label="PostAlpha dashboard illustration" style={{ width: '100%', height: 'auto' }}>
      <rect x="30" y="30" width="500" height="380" rx="22" fill="#ffffff" stroke="#e3e8e6" strokeWidth="2" />
      <rect x="30" y="30" width="500" height="52" rx="22" fill="#0b0f0e" />
      <circle cx="62" cy="56" r="7" fill="#34d399" /><circle cx="88" cy="56" r="7" fill="#fbbf24" /><circle cx="114" cy="56" r="7" fill="#f87171" />
      <rect x="160" y="44" width="220" height="24" rx="12" fill="#1d2624" />
      <text x="176" y="61" fill="#9fb3ad" fontSize="13" fontFamily="Inter,sans-serif">postalpha — composer</text>
      <rect x="58" y="108" width="130" height="274" rx="14" fill="#f6f8f7" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <g key={i}>
          <rect x="74" y={128 + i * 42} width="98" height="28" rx="8" fill={i === 1 ? '#ecfdf5' : '#ffffff'} stroke="#e3e8e6" />
          <circle cx="90" cy={142 + i * 42} r="6" fill={i === 1 ? '#059669' : '#c7d2ce'} />
          <rect x="104" y={137 + i * 42} width={i % 2 ? 44 : 56} height="9" rx="4.5" fill={i === 1 ? '#047857' : '#aebbb6'} />
        </g>
      ))}
      <rect x="212" y="108" width="290" height="118" rx="14" fill="#ffffff" stroke="#e3e8e6" strokeWidth="2" />
      <rect x="232" y="128" width="150" height="14" rx="7" fill="#0b0f0e" />
      <rect x="232" y="154" width="250" height="10" rx="5" fill="#d7dfdc" />
      <rect x="232" y="172" width="218" height="10" rx="5" fill="#d7dfdc" />
      <rect x="232" y="190" width="120" height="10" rx="5" fill="#d7dfdc" />
      {[0, 1, 2, 3].map(i => (
        <g key={i}>
          <circle cx={246 + i * 44} cy="206" r="0" fill="none" />
        </g>
      ))}
      <rect x="212" y="242" width="290" height="66" rx="14" fill="#ecfdf5" />
      <circle cx="246" cy="275" r="17" fill="#059669" />
      <path d="M238 275 l6 6 l11 -12" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="276" y="258" width="170" height="13" rx="6.5" fill="#047857" />
      <rect x="276" y="280" width="200" height="10" rx="5" fill="#8fd8bd" />
      <rect x="212" y="324" width="138" height="58" rx="14" fill="#0b0f0e" />
      <text x="232" y="350" fill="#34d399" fontSize="15" fontWeight="700" fontFamily="Inter,sans-serif">Post now</text>
      <text x="232" y="369" fill="#9fb3ad" fontSize="11.5" fontFamily="Inter,sans-serif">to every account</text>
      <rect x="364" y="324" width="138" height="58" rx="14" fill="#ffffff" stroke="#e3e8e6" strokeWidth="2" />
      <text x="384" y="350" fill="#0b0f0e" fontSize="15" fontWeight="700" fontFamily="Inter,sans-serif">Schedule</text>
      <text x="384" y="369" fill="#5b6663" fontSize="11.5" fontFamily="Inter,sans-serif">AI posts daily</text>
      <circle cx="492" cy="86" r="26" fill="#059669" />
      <path d="M482 86 l7 7 l14 -15" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api('/api/stats').then(setStats).catch(() => {}); }, []);
  const t = stats?.total || {};
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="hero-grid">
              <div>
                <span className="badge">Free to use, no card needed</span>
                <h1 style={{ marginTop: 18 }}>Free tools and a <em>community</em> for people who publish online</h1>
                <p className="lead">Post one post to all your connected accounts in one click, turn topics and news into articles on your own blog, make AI reels and carousels, and ask other creators what is actually working. One free account for all of it.</p>
                <div className="hero-cta">
                  <Link href="/signup" className="btn accent">Start free <ArrowRight size={17} /></Link>
                  <Link href="/tools" className="btn ghost">Explore {TOOL_COUNT} tools</Link>
                </div>
                <div className="hero-points">
                  <span><Check size={16} /> {TOOL_COUNT} free tools</span>
                  <span><Check size={16} /> No monthly plan</span>
                  <span><Check size={16} /> One account for everything</span>
                </div>
              </div>
              <HeroArt />
            </div>
            <div className="stats-row">
              <div className="stat"><b>{t.members ?? '—'}</b><span>members on PostAlpha</span></div>
              <div className="stat"><b>{t.postsSent ?? '—'}</b><span>posts sent from PostAlpha</span></div>
              <div className="stat"><b>{t.articles ?? '—'}</b><span>articles created</span></div>
              <div className="stat"><b>{t.communityPosts ?? '—'}</b><span>community posts</span></div>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>Live numbers from this platform, counted from the real database.</p>
          </div>
        </section>

        <section className="section soft">
          <div className="wrap">
            <span className="badge grey">One click, every account</span>
            <h2 style={{ marginTop: 14 }}>Post one post to all your accounts at the same time</h2>
            <p className="sub">Write your post one time, tick your connected accounts, press Post — PostAlpha sends it everywhere together, now or at a time you pick. Telegram, WordPress, Facebook Pages and webhooks connect today with your own tokens; the rest open as each platform approves OAuth apps.</p>
            <div className="platform-row">
              {PLATFORM_CHIPS.map(([name, C]) => (
                <span className="platform-chip" key={name}><C size={17} />{name}</span>
              ))}
            </div>
            <div className="grid c3" style={{ marginTop: 34 }}>
              <div className="card"><h3>Up to 3 accounts per platform, free</h3><p className="muted small" style={{ marginTop: 8 }}>Connect multiple channels, pages and blogs on the free plan. No card, no trial.</p></div>
              <div className="card"><h3>Post now, or schedule it</h3><p className="muted small" style={{ marginTop: 8 }}>Queue posts for later, or set an automation and let AI write and post every day.</p></div>
              <div className="card"><h3>Your own free Gemini key</h3><p className="muted small" style={{ marginTop: 8 }}>AI runs on a free key from Google AI Studio. It stays yours, encrypted, never shared.</p></div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>Everything PostAlpha does</h2>
            <p className="sub">All {TOOL_COUNT} free tools on one account, grouped by the job they do. Every card below opens a real, working tool — nothing hidden.</p>
            {CATEGORIES.map(cat => (
              <div key={cat} style={{ marginBottom: 36 }}>
                <h3 style={{ fontSize: 19, marginBottom: 14 }}>{cat} <span className="muted small">· {TOOLS.filter(x => x.cat === cat).length} tool{TOOLS.filter(x => x.cat === cat).length > 1 ? 's' : ''}</span></h3>
                <div className="grid c4">
                  {TOOLS.filter(x => x.cat === cat).map(tool => <ToolCard key={tool.name} tool={tool} />)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section soft">
          <div className="wrap">
            <h2>How it works</h2>
            <p className="sub">Four steps, and then it runs without you.</p>
            <div className="grid c4">
              {[
                ['Make a free account', 'One account opens every tool and the community. No card.'],
                ['Connect what you have', 'A Telegram channel, WordPress blog, Facebook Page or webhook — with your own tokens.'],
                ['Add your free Gemini key', 'From Google AI Studio, in about a minute. It stays yours and stays encrypted.'],
                ['Set it and leave it', 'Pick a topic and a time. PostAlpha writes, makes and posts while you do something else.'],
              ].map(([h, p], i) => (
                <div className="card" key={h}><div className="step-num">{i + 1}</div><h3>{h}</h3><p className="muted small" style={{ marginTop: 8 }}>{p}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>Free now, Plus when you grow</h2>
            <p className="sub">Free gives 3 accounts on each platform and 4 blogs. Basic and Pro raise the limits and remove ads when they launch.</p>
            <PlanComparison />
          </div>
        </section>

        <section className="section">
          <div className="wrap" style={{ maxWidth: 820 }}>
            <h2>Questions people ask</h2>
            <p className="sub">Short answers about PostAlpha.</p>
            <div className="faq">
              {[
                ['Is PostAlpha free?', 'Yes. Every tool is free, with no card and no trial. The AI features run on your own free Google Gemini key, which you get from Google AI Studio in a minute.'],
                ['Which platforms can I post to today?', 'Telegram channels, WordPress blogs, Facebook Pages and any webhook connect right now with your own tokens and post for real. Instagram, TikTok, YouTube, X, Pinterest, Threads, Bluesky, Dailymotion and Blogger need each platform\u2019s OAuth app approval before any tool can post for you — those cards in Accounts explain the exact steps, and nothing is fake-connected.'],
                ['Why do I need a Gemini key?', 'The AI writing, scripts and ideas run on Google Gemini. Google gives the key free, and using your own key is what lets PostAlpha stay free for everyone. Your key is encrypted with AES-256 before it is saved.'],
                ['Do I need one account for everything?', 'Yes, one free account. The same login opens the tools, the composer, automations and the community.'],
                ['Is my data safe?', 'Passwords are hashed, keys and tokens are encrypted before saving, and PostAlpha only posts what you write or set up. You can delete your account and data any time from Settings.'],
              ].map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
            <div className="card" style={{ marginTop: 36, textAlign: 'center', padding: 40 }}>
              <h2>Start with one free account</h2>
              <p className="muted" style={{ margin: '10px 0 22px' }}>Every tool and the community, with no card and no trial.</p>
              <Link href="/signup" className="btn accent">Start free <ArrowRight size={17} /></Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
