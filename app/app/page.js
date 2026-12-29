'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Send, Bot, Users, Check, Circle, ArrowRight, Link2, KeyRound, TrendingUp } from 'lucide-react';
import { api, useMe, timeAgo } from '@/components/ui';
import { HOME_TOOLS, SOCIAL_PLATFORMS, toolByName } from '@/lib/tools';
import { ToolCard, PlanComparison } from '@/components/tool-cards';

const PLATFORM_KEY = { 'Facebook Page': 'facebook', Instagram: 'instagram', X: 'x', Threads: 'threads', Pinterest: 'pinterest', Telegram: 'telegram', TikTok: 'tiktok', YouTube: 'youtube', Dailymotion: 'dailymotion', Bluesky: 'bluesky' };

export default function Dashboard() {
  const me = useMe();
  const [stats, setStats] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [community, setCommunity] = useState([]);
  useEffect(() => {
    api('/api/stats').then(setStats).catch(() => {});
    api('/api/accounts').then(d => setAccounts(d.accounts)).catch(() => {});
    api('/api/community?page=1').then(d => setCommunity(d.posts.slice(0, 5))).catch(() => {});
  }, []);
  const m = stats?.mine;
  const checklist = [
    { done: !!m?.hasGemini, label: 'Add your free Gemini key', hint: 'Powers every AI tool. Free from Google AI Studio.', href: '/app/gemini', icon: KeyRound },
    { done: (m?.accounts || 0) > 0, label: 'Connect an account', hint: 'Telegram, WordPress, Facebook Page or webhook.', href: '/app/accounts', icon: Link2 },
    { done: (m?.sent || 0) > 0, label: 'Send your first post', hint: 'Write once in New post, post everywhere.', href: '/app/composer', icon: Send },
    { done: (m?.activeAutomations || 0) > 0, label: 'Turn on Auto post', hint: 'Let AI write and post for you every day.', href: '/app/automations', icon: Bot },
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
            <div className="stat"><b>{m?.accounts ?? 0}</b><span>Accounts added</span></div>
            <div className="stat"><b>{m?.waiting ?? 0}</b><span>Posts waiting</span></div>
            <div className="stat"><b>{m?.sent30 ?? 0}</b><span>Sent last 30 days</span></div>
            <div className="stat"><b>{m?.failed30 ?? 0}</b><span>Failed last 30 days</span></div>
          </div>

          <h2 style={{ margin: '34px 0 6px', fontSize: 24 }}>All tools</h2>
          <p className="muted small" style={{ marginBottom: 18 }}>Every tool from the official toolbox, on your one free account. Each card opens and works.</p>
          <div className="grid c4">
            {HOME_TOOLS.map(name => {
              const tool = toolByName(name);
              return tool ? <ToolCard key={name} tool={tool} /> : null;
            })}
          </div>

          <div className="grid c2" style={{ marginTop: 34, alignItems: 'start' }}>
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
            <div className="grid" style={{ gap: 18 }}>
              <div className="card">
                <h3 style={{ marginBottom: 12 }}>Your social accounts</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SOCIAL_PLATFORMS.map(name => {
                    const connected = accounts.some(a => a.platform === PLATFORM_KEY[name]);
                    return (
                      <Link key={name} href="/app/accounts" className="platform-chip" title={connected ? 'Connected' : 'Not connected yet'}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? 'var(--accent)' : '#d1d5db', display: 'inline-block' }} />
                        {name}{connected ? ' · connected' : ''}
                      </Link>
                    );
                  })}
                </div>
                <p className="small muted" style={{ marginTop: 12 }}>Telegram, WordPress, Facebook Pages and webhooks connect today with your own tokens. The rest open as each platform approves OAuth apps — nothing is fake-connected.</p>
              </div>
              <Link href="/app/trending" className="card" style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 18 }}>
                <span className="tool-ico"><TrendingUp size={20} /></span>
                <div style={{ flex: 1 }}><div style={{ fontWeight: 650 }}>Trending now</div><div className="small muted">See what to post about today in your country and niche.</div></div>
                <ArrowRight size={18} color="var(--muted)" />
              </Link>
              <div className="card">
                <h3 style={{ marginBottom: 10 }}>From the community</h3>
                {community.length === 0 ? <p className="small muted">No posts yet.</p> : community.map(p => (
                  <Link key={p.id} href="/app/community" style={{ display: 'block', padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>{p.title}</div>
                    <div className="small muted">{p.author_name} · {p.category} · {timeAgo(p.created_at)} · {p.commentCount} replies</div>
                  </Link>
                ))}
                <Link href="/app/community" className="btn ghost small" style={{ marginTop: 14 }}>Open community <ArrowRight size={15} /></Link>
              </div>
            </div>
          </div>

          <h2 style={{ margin: '38px 0 6px', fontSize: 24 }}>Your plan</h2>
          <p className="muted small" style={{ marginBottom: 18 }}>Free: 3 accounts on each platform and 4 blogs. Basic and Pro raise limits and remove ads when they launch.</p>
          <PlanComparison />
        </>
      )}
    </>
  );
}
