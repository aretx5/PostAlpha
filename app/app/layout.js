'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Send, Link2, Users, Sparkles, FileText, Bot, CalendarClock, Video, Layers, ScanSearch, Settings, ShieldCheck, LogOut, Wrench, AlertTriangle } from 'lucide-react';
import { api } from '@/components/ui';
import { Logo } from '@/components/chrome';

const NAV = [
  ['Main', [
    ['/app', 'Dashboard', LayoutDashboard],
    ['/app/composer', 'Composer', Send],
    ['/app/queue', 'Queue & Schedule', CalendarClock],
    ['/app/automations', 'Automations', Bot],
    ['/app/accounts', 'Accounts', Link2],
  ]],
  ['Create', [
    ['/app/ai-studio', 'AI Studio', Sparkles],
    ['/app/articles', 'Articles', FileText],
    ['/app/reel-maker', 'Reel Maker', Video],
    ['/app/carousel', 'Carousel Maker', Layers],
    ['/app/seo', 'AEO / SEO Checker', ScanSearch],
  ]],
  ['Community', [
    ['/app/community', 'Community', Users],
    ['/tools', 'All 28 tools', Wrench],
  ]],
];
const BOTTOM = [
  ['/app', 'Home', LayoutDashboard],
  ['/app/composer', 'Post', Send],
  ['/app/ai-studio', 'AI', Sparkles],
  ['/app/community', 'Community', Users],
  ['/app/settings', 'Settings', Settings],
];

export default function AppLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState(undefined);
  useEffect(() => {
    api('/api/auth/me').then(d => {
      setMe(d);
      if (!d.user && pathname !== '/app/community') router.replace('/login');
    }).catch(() => router.replace('/login'));
  }, [pathname, router]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/');
    router.refresh();
  }
  const isActive = href => href === '/app' ? pathname === '/app' : pathname.startsWith(href);

  if (me === undefined) {
    return <div style={{ padding: 40 }}><div className="skeleton" style={{ maxWidth: 720 }} /></div>;
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div style={{ padding: '2px 12px 14px' }}><Logo /></div>
        {NAV.map(([label, items]) => (
          <div key={label}>
            <div className="side-label">{label}</div>
            {items.map(([href, name, C]) => (
              <Link key={href} href={href} className={`side-link ${isActive(href) ? 'active' : ''}`}><C size={19} />{name}</Link>
            ))}
          </div>
        ))}
        <div className="side-label">Account</div>
        <Link href="/app/settings" className={`side-link ${isActive('/app/settings') ? 'active' : ''}`}><Settings size={19} />Settings</Link>
        {me.user?.role === 'admin' && (
          <Link href="/app/admin" className={`side-link ${isActive('/app/admin') ? 'active' : ''}`}><ShieldCheck size={19} />Admin</Link>
        )}
        <div style={{ marginTop: 'auto', paddingTop: 20 }}>
          {me.user && (
            <div style={{ padding: '0 12px 10px' }}>
              <div style={{ fontWeight: 650, fontSize: 14.5 }}>{me.user.name}</div>
              <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.user.email}</div>
              <span className="badge" style={{ marginTop: 8 }}>{me.user.role === 'admin' ? 'Admin · Free plan' : 'Free plan'}</span>
            </div>
          )}
          {me.user
            ? <button className="side-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }} onClick={logout}><LogOut size={19} />Log out</button>
            : <Link href="/login" className="side-link"><LogOut size={19} />Log in</Link>}
        </div>
      </aside>
      <main className="app-main">
        {me.user && !me.neon && (
          <div className="banner">
            <AlertTriangle size={19} />
            <div><strong>Demo storage is on.</strong> Connect Neon by setting <code>DATABASE_URL</code> in Vercel env variables for permanent accounts and data. Until then, data lives in server memory and can reset.</div>
          </div>
        )}
        {children}
      </main>
      <nav className="bottom-nav">
        {BOTTOM.map(([href, name, C]) => (
          <Link key={href} href={href} className={isActive(href) ? 'active' : ''}><C size={21} />{name}</Link>
        ))}
      </nav>
    </div>
  );
}
