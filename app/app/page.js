'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Send, Sparkles, Bot, Users, Check, Circle, ArrowRight, CalendarClock, FileText, Link2, KeyRound } from 'lucide-react';
import { api, useMe } from '@/components/ui';

export default function Dashboard() {
  const me = useMe();
  const [stats, setStats] = useState(null);
  useEffect(() => { api('/api/stats').then(setStats).catch(() => {}); }, []);
  const m = stats?.mine;
  const checklist = [
    { done: !!m?.hasGemini, label: 'Add your free Gemini key', hint: 'Powers every AI tool. Free from Google AI Studio.', href: '/app/settings', icon: KeyRound },
    { done: (m?.accounts || 0) > 0, label: 'Connect an account', hint: 'Telegram, WordPress, Facebook Page or webhook.', href: '/app/accounts', icon: Link2 },
    { done: (m?.sent || 0) > 0, label: 'Send your first post', hint: 'Write once in the Composer, post everywhere.', href: '/app/composer', icon: Send },
    { done: (m?.activeAutomations || 0) > 0, label: 'Turn on an automation', hint: 'Let AI write and post for you every day.', href: '/app/automations', icon: Bot },
    { done: (m?.communityPosts || 0) > 0, label: 'Say hello in the community', hint: 'Introduce what you publish and ask anything.', href: '/app/community', icon: Users },
  ];
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Assalam-o-Alaikum{me?.user ? `, ${me.user.name.split(' ')[0]}` : ''}</h1>
          <p>One account. Every tool. And people who answer.</p>
        </div>
        <Link href="/app/composer" className="btn accent"><Send size={17} /> New post</Link>
      </div>
      {!stats ? <div className="skeleton" /> : (
        <>
          <div className="grid c4">
            <div className="stat"><b>{m?.sent ?? 0}</b><span>posts sent by you</span></div>
            <div className="stat"><b>{m?.scheduled ?? 0}</b><span>posts scheduled</span></div>
            <div className="stat"><b>{m?.articles ?? 0}</b><span>articles saved</span></div>
            <div className="stat"><b>{m?.accounts ?? 0}</b><span>accounts connected</span></div>
          </div>
          <div className="grid c2" style={{ marginTop: 18, alignItems: 'start' }}>
            <div className="card">
              <h3 style={{ marginBottom: 6 }}>Setup checklist</h3>
              <p className="muted small">Real status from your account — finish these and PostAlpha runs itself.</p>
              <div style={{ marginTop: 10 }}>
                {checklist.map(c => (
                  <div className="check-item" key={c.label}>
                    <span className={`check-ico ${c.done ? 'done' : ''}`}>{c.done ? <Check size={16} /> : <Circle size={15} />}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{c.label}</div>
                      <div className="small muted">{c.hint}</div>
                    </div>
                    {!c.done && <Link href={c.href} className="btn ghost small">Do it <ArrowRight size={15} /></Link>}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid" style={{ gap: 14 }}>
              {[
                ['/app/ai-studio', Sparkles, 'AI Studio', 'Posts, articles, scripts, keywords — with your Gemini key.'],
                ['/app/automations', Bot, 'Automations', `${m?.activeAutomations ?? 0} active. AI writes and posts on schedule.`],
                ['/app/queue', CalendarClock, 'Queue & Schedule', 'Drafts, scheduled, sent and failed posts in one list.'],
                ['/app/articles', FileText, 'Article Library', 'Publish saved articles to WordPress in one click.'],
                ['/app/community', Users, 'Community', `${stats.total.communityPosts} posts from creators like you.`],
              ].map(([href, C, h, p]) => (
                <Link key={href} href={href} className="card" style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 18 }}>
                  <span className="tool-ico"><C size={20} /></span>
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 650 }}>{h}</div><div className="small muted">{p}</div></div>
                  <ArrowRight size={18} color="var(--muted)" />
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
